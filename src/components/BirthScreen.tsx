import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import { rollGenome } from '../lib/genome';
import { playPlaceholderTone } from '../lib/placeholderSound';
import { slugify } from '../lib/slug';
import type { Pet, Species } from '../lib/types';
import './BirthScreen.css';

function EggImage({ species, className }: { species: Species; className: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <div className={className} />;
  return (
    <img
      className={className}
      src={`/species/${slugify(species.name)}-egg.png`}
      alt={`ovo de ${species.name}`}
      onError={() => setBroken(true)}
    />
  );
}

const CANDIDATE_TONES = [329.63, 392.0, 466.16]; // E4, G4, A#4 — arbitrary, no rarity signal

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type Step = 'loading' | 'choosing' | 'confirming' | 'incubating' | 'error';

// Nota (catálogo de espécies): raridade 'lendaria' (classe alienígena) fica
// de fora do sorteio de nascimento — essas espécies só existem catalogadas
// por enquanto, sem mecânica de desbloqueio implementada ainda.
export function BirthScreen({
  ownerAccountId,
  onBorn,
}: {
  ownerAccountId: string;
  onBorn: (pet: Pet) => void;
}) {
  const [step, setStep] = useState<Step>('loading');
  const [candidates, setCandidates] = useState<Species[]>([]);
  const [chosen, setChosen] = useState<Species | null>(null);
  const [petName, setPetName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newborn, setNewborn] = useState<Pet | null>(null);

  useEffect(() => {
    supabase
      .from('species')
      .select('id, name, rarity, base_traits')
      .neq('rarity', 'lendaria')
      .then(({ data, error }) => {
        if (error || !data || data.length === 0) {
          setError(error?.message ?? 'Nenhuma espécie encontrada.');
          setStep('error');
          return;
        }
        setCandidates(shuffle(data as Species[]));
        setStep('choosing');
      });
  }, []);

  function handleChoose(species: Species) {
    setChosen(species);
    setStep('confirming');
  }

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (!chosen) return;
    setSaving(true);
    setError(null);

    const genome = rollGenome(chosen.base_traits);

    const { data: pet, error: petError } = await supabase
      .from('pets')
      .insert({
        owner_account_id: ownerAccountId,
        species_id: chosen.id,
        name: petName.trim(),
        stage: 'incubacao',
        genome,
      })
      .select('id, name, stage, created_at, bond_score')
      .single();

    if (petError || !pet) {
      setError(petError?.message ?? 'Não foi possível criar o Cuti.');
      setSaving(false);
      return;
    }

    const { error: statsError } = await supabase.from('pet_stats').insert({ pet_id: pet.id });

    if (statsError) {
      setError(statsError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setNewborn({ ...pet, species: null } as Pet);
    setStep('incubating');
  }

  if (step === 'loading') return null;

  if (step === 'error') {
    return (
      <div className="birth-screen">
        <p className="birth-error">{error}</p>
      </div>
    );
  }

  if (step === 'choosing') {
    return (
      <div className="birth-screen">
        <h1 className="birth-title">Um novo companheiro está chegando</h1>
        <p className="birth-subtitle">Três presenças esperam por você. Escolha com o coração — não dá pra voltar atrás.</p>
        <div className="candidate-grid">
          {candidates.map((species, i) => (
            <div className="candidate-card" key={species.id}>
              <EggImage species={species} className="candidate-silhouette" />
              <button
                type="button"
                className="candidate-sound"
                onClick={() => playPlaceholderTone(CANDIDATE_TONES[i % CANDIDATE_TONES.length])}
              >
                🔊 Ouvir
              </button>
              <button type="button" className="candidate-choose" onClick={() => handleChoose(species)}>
                Escolher
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step === 'confirming' && chosen) {
    return (
      <div className="birth-screen">
        <div className="confirm-card">
          <EggImage species={chosen} className="candidate-silhouette candidate-silhouette--large" />
          <p className="confirm-warning">Essa escolha é definitiva — sem re-roll.</p>
          <form className="confirm-form" onSubmit={handleConfirm}>
            <label className="confirm-field">
              <span>Nome do seu Cuti</span>
              <input
                type="text"
                required
                maxLength={30}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                autoFocus
              />
            </label>
            {error && <p className="birth-error">{error}</p>}
            <div className="confirm-actions">
              <button type="button" className="confirm-back" onClick={() => setStep('choosing')} disabled={saving}>
                Voltar
              </button>
              <button type="submit" className="confirm-submit" disabled={saving}>
                {saving ? 'Nascendo…' : 'Confirmar escolha'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (step === 'incubating' && newborn && chosen) {
    return (
      <div className="birth-screen">
        <div className="reveal-card">
          <EggImage species={chosen} className="candidate-silhouette candidate-silhouette--large" />
          <h1 className="reveal-name">{newborn.name}</h1>
          <p className="reveal-pet-name">está incubando… a espécie só se revela na eclosão.</p>
          <button type="button" className="reveal-continue" onClick={() => onBorn(newborn)}>
            Continuar
          </button>
        </div>
      </div>
    );
  }

  return null;
}
