import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { applyAction } from '../lib/petStats';
import type { Action, PetStats } from '../lib/petStats';
import type { Pet } from '../lib/types';
import { StatBar } from './StatBar';
import './Home.css';

const STAGE_LABEL: Record<string, string> = {
  incubacao: 'ainda está incubando — a espécie só se revela na eclosão',
  infancia: 'está na infância',
  adolescencia: 'está na adolescência',
  adulto: 'está adulto',
  idoso: 'está idoso',
};

const ACTIONS: { action: Action; label: string }[] = [
  { action: 'alimentar', label: '🍎 Alimentar' },
  { action: 'brincar', label: '🎾 Brincar' },
  { action: 'limpar', label: '🧼 Limpar' },
  { action: 'descansar', label: '💤 Descansar' },
];

export function Home({ pet }: { pet: Pet }) {
  const [stats, setStats] = useState<PetStats | null>(null);
  const [pending, setPending] = useState<Action | null>(null);

  useEffect(() => {
    supabase
      .from('pet_stats')
      .select('pet_id, fome, humor, energia, higiene')
      .eq('pet_id', pet.id)
      .single()
      .then(({ data }) => setStats(data));
  }, [pet.id]);

  async function handleAction(action: Action) {
    if (!stats || pending) return;
    setPending(action);
    const next = applyAction(stats, action);

    const { data, error } = await supabase
      .from('pet_stats')
      .update({
        fome: next.fome,
        humor: next.humor,
        energia: next.energia,
        higiene: next.higiene,
      })
      .eq('pet_id', pet.id)
      .select('pet_id, fome, humor, energia, higiene')
      .single();

    if (!error && data) setStats(data);
    setPending(null);
  }

  return (
    <div className="home">
      <h1 className="home-title">{pet.name}</h1>
      <p className="home-subtitle">{STAGE_LABEL[pet.stage] ?? pet.stage}</p>

      {stats && (
        <div className="home-stats">
          <StatBar label="Fome" value={stats.fome} colorVar="--color-stat-fome" />
          <StatBar label="Humor" value={stats.humor} colorVar="--color-stat-humor" />
          <StatBar label="Energia" value={stats.energia} colorVar="--color-stat-energia" />
          <StatBar label="Higiene" value={stats.higiene} colorVar="--color-stat-higiene" />
        </div>
      )}

      <div className="home-actions">
        {ACTIONS.map(({ action, label }) => (
          <button
            key={action}
            type="button"
            className="home-action"
            disabled={!stats || pending !== null}
            onClick={() => handleAction(action)}
          >
            {label}
          </button>
        ))}
      </div>

      <button className="home-logout" onClick={() => supabase.auth.signOut()}>
        Sair
      </button>
    </div>
  );
}
