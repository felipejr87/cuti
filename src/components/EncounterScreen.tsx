import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabaseClient';
import type { Pet } from '../lib/types';
import './EncounterScreen.css';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem O/0/I/1 (confundem)

function generateCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

type Mode = 'menu' | 'create' | 'join';

async function notifyEncounter(petId: string, otherPetName: string) {
  await supabase.functions.invoke('encounter-memory', {
    body: { pet_id: petId, other_pet_name: otherPetName },
  });
}

export function EncounterScreen({ pet, onBack }: { pet: Pet; onBack: () => void }) {
  const [mode, setMode] = useState<Mode>('menu');

  return (
    <div className="encounter-screen">
      <div className="encounter-header">
        <button type="button" className="encounter-back" onClick={mode === 'menu' ? onBack : () => setMode('menu')}>
          ← Voltar
        </button>
        <span className="encounter-title">Encontro</span>
      </div>

      {mode === 'menu' && (
        <div className="encounter-menu">
          <button type="button" className="encounter-option" onClick={() => setMode('create')}>
            Criar sala
          </button>
          <button type="button" className="encounter-option" onClick={() => setMode('join')}>
            Entrar em sala
          </button>
        </div>
      )}

      {mode === 'create' && <CreateRoom pet={pet} />}
      {mode === 'join' && <JoinRoom pet={pet} />}
    </div>
  );
}

function CreateRoom({ pet }: { pet: Pet }) {
  const [code, setCode] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'creating' | 'waiting' | 'done' | 'error' | 'expired'>('creating');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function createRoom() {
      const { data: userData } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!userData?.user) {
        setStatus('error');
        setErrorMsg('sessão expirada, entre novamente');
        return;
      }

      const newCode = generateCode();
      const { data, error } = await supabase
        .from('encounter_rooms')
        .insert({
          code: newCode,
          created_by_account_id: userData.user.id,
          pet_id_a: pet.id,
          pet_a_name: pet.name,
        })
        .select('id, code, expires_at')
        .single();

      if (cancelled) return;

      if (error || !data) {
        setStatus('error');
        setErrorMsg('não consegui criar a sala, tenta de novo');
        return;
      }

      setRoomId(data.id);
      setCode(data.code);
      setQrDataUrl(await QRCode.toDataURL(data.code));
      setStatus('waiting');
    }

    createRoom();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status !== 'waiting' || !roomId) return;

    pollRef.current = setInterval(async () => {
      const { data } = await supabase
        .from('encounter_rooms')
        .select('status, pet_b_name, expires_at')
        .eq('id', roomId)
        .single();

      if (!data) return;

      if (new Date(data.expires_at) < new Date() && data.status === 'aberta') {
        setStatus('expired');
        if (pollRef.current) clearInterval(pollRef.current);
        return;
      }

      if (data.status === 'concluida' && data.pet_b_name) {
        if (pollRef.current) clearInterval(pollRef.current);
        await notifyEncounter(pet.id, data.pet_b_name);
        setStatus('done');
      }
    }, 3000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [status, roomId, pet.id]);

  if (status === 'creating') return <p className="encounter-status">Criando sala…</p>;
  if (status === 'error') return <p className="encounter-error">{errorMsg}</p>;
  if (status === 'expired') return <p className="encounter-error">A sala expirou sem ninguém entrar.</p>;

  if (status === 'done') {
    return (
      <div className="encounter-result">
        <p className="encounter-result-title">🎉 Encontro realizado!</p>
        <p className="encounter-status">Os dois bichinhos agora se lembram um do outro.</p>
      </div>
    );
  }

  return (
    <div className="encounter-waiting">
      {qrDataUrl && <img src={qrDataUrl} alt="QR code da sala" className="encounter-qr" />}
      <p className="encounter-code">{code}</p>
      <p className="encounter-status">Esperando o segundo dono entrar…</p>
    </div>
  );
}

function JoinRoom({ pet }: { pet: Pet }) {
  const [codeInput, setCodeInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'joining' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    const code = codeInput.trim().toUpperCase();
    if (!code || status === 'joining') return;

    setStatus('joining');
    setErrorMsg(null);

    const { data: room, error: findError } = await supabase
      .from('encounter_rooms')
      .select('id, status, expires_at, pet_id_a, pet_a_name')
      .eq('code', code)
      .maybeSingle();

    if (findError || !room) {
      setStatus('error');
      setErrorMsg('sala não encontrada — confira o código');
      return;
    }
    if (room.status !== 'aberta') {
      setStatus('error');
      setErrorMsg('essa sala já foi usada');
      return;
    }
    if (new Date(room.expires_at) < new Date()) {
      setStatus('error');
      setErrorMsg('essa sala expirou');
      return;
    }
    if (room.pet_id_a === pet.id) {
      setStatus('error');
      setErrorMsg('seu bichinho não pode se encontrar com ele mesmo');
      return;
    }

    const { error: updateError } = await supabase
      .from('encounter_rooms')
      .update({ pet_id_b: pet.id, pet_b_name: pet.name, status: 'concluida' })
      .eq('id', room.id);

    if (updateError) {
      setStatus('error');
      setErrorMsg('não consegui entrar na sala, tenta de novo');
      return;
    }

    await notifyEncounter(pet.id, room.pet_a_name ?? 'outro bichinho');
    setStatus('done');
  }

  if (status === 'done') {
    return (
      <div className="encounter-result">
        <p className="encounter-result-title">🎉 Encontro realizado!</p>
        <p className="encounter-status">Os dois bichinhos agora se lembram um do outro.</p>
      </div>
    );
  }

  return (
    <form className="encounter-join-form" onSubmit={handleJoin}>
      <label className="encounter-field">
        <span>Código da sala</span>
        <input
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          maxLength={6}
          disabled={status === 'joining'}
          autoCapitalize="characters"
        />
      </label>
      {errorMsg && <p className="encounter-error">{errorMsg}</p>}
      <button type="submit" className="encounter-submit" disabled={status === 'joining' || !codeInput.trim()}>
        {status === 'joining' ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
