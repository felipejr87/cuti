import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { Pet } from '../lib/types';
import './ChatScreen.css';

type Message = {
  id: string;
  role: 'owner' | 'pet';
  content: string;
};

const RECORDING_MAX_MS = 60_000;

export function ChatScreen({ pet, onBack }: { pet: Pet; onBack: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    supabase
      .from('conversations')
      .select('id, role, content')
      .eq('pet_id', pet.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => setMessages((data ?? []) as Message[]));
  }, [pet.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendToChat(content: string) {
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: 'owner', content }]);

    const { data, error: invokeError } = await supabase.functions.invoke('chat', {
      body: { pet_id: pet.id, content },
    });

    if (invokeError || !data?.reply) {
      setError('o bichinho tá com sono, tenta de novo daqui a pouco');
      return null;
    }

    const reply: string = data.reply;
    setMessages((prev) => [...prev, { id: `local-${Date.now()}-reply`, role: 'pet', content: reply }]);
    return reply;
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setError(null);
    setInput('');
    await sendToChat(content);
    setSending(false);
  }

  async function playReply(text: string) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;

    const ttsRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!ttsRes.ok) return;
    const audioBlob = await ttsRes.blob();
    const url = URL.createObjectURL(audioBlob);
    new Audio(url).play().catch(() => {
      // iOS pode bloquear autoplay fora de um gesto direto — a resposta em
      // texto já apareceu, então não é um erro fatal pro usuário.
    });
  }

  async function handleVoiceMessage(blob: Blob) {
    setSending(true);
    setError(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setError('sessão expirada, entre novamente');
      setSending(false);
      return;
    }

    const sttRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stt`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': blob.type || 'audio/mp4' },
      body: blob,
    });
    const sttJson = await sttRes.json().catch(() => null);

    if (!sttRes.ok || !sttJson?.text) {
      setError('não consegui entender o áudio, tenta de novo');
      setSending(false);
      return;
    }

    const reply = await sendToChat(sttJson.text);
    if (reply) await playReply(reply);

    setSending(false);
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/mp4' });
        handleVoiceMessage(blob);
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      autoStopRef.current = setTimeout(() => stopRecording(), RECORDING_MAX_MS);
    } catch {
      setError('não consegui acessar o microfone — verifique a permissão');
    }
  }

  function stopRecording() {
    if (autoStopRef.current) clearTimeout(autoStopRef.current);
    recorderRef.current?.stop();
    setRecording(false);
  }

  return (
    <div className="chat-screen">
      <div className="chat-header">
        <button type="button" className="chat-back" onClick={onBack}>
          ← Voltar
        </button>
        <span className="chat-pet-name">{pet.name}</span>
      </div>

      <div className="chat-messages">
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble chat-bubble--${m.role}`}>
            {m.content}
          </div>
        ))}
        {error && <p className="chat-error">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <button
          type="button"
          className={`chat-mic${recording ? ' chat-mic--recording' : ''}`}
          disabled={sending && !recording}
          onClick={recording ? stopRecording : startRecording}
        >
          {recording ? '⏹' : '🎤'}
        </button>
        <input
          type="text"
          className="chat-input"
          placeholder="Escreva uma mensagem…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending || recording}
        />
        <button type="submit" className="chat-send" disabled={sending || recording || !input.trim()}>
          Enviar
        </button>
      </form>
    </div>
  );
}
