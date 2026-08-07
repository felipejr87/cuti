import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { applyAction } from '../lib/petStats';
import type { Action, PetStats } from '../lib/petStats';
import { pickFlavorLine } from '../lib/stageFlavor';
import { slugify } from '../lib/slug';
import type { Pet, Stage } from '../lib/types';
import { StatBar } from './StatBar';
import { ChatScreen } from './ChatScreen';
import { EncounterScreen } from './EncounterScreen';
import './Home.css';

function PetPortrait({ speciesName, opacity }: { speciesName: string; opacity: number }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <div className="home-silhouette" style={{ opacity }} />;
  return (
    <img
      className="home-silhouette"
      style={{ opacity }}
      src={`/species/${slugify(speciesName)}.png`}
      alt={speciesName}
      onError={() => setBroken(true)}
    />
  );
}

const STAGE_LABEL: Record<Stage, string> = {
  incubacao: 'ainda está incubando — a espécie só se revela na eclosão',
  infancia: 'está na infância',
  adolescencia: 'está na adolescência',
  adulto: 'está adulto',
  idoso: 'está idoso',
};

const STAGE_ORDER: Stage[] = ['incubacao', 'infancia', 'adolescencia', 'adulto', 'idoso'];

const ACTIONS: { action: Action; label: string }[] = [
  { action: 'alimentar', label: '🍎 Alimentar' },
  { action: 'brincar', label: '🎾 Brincar' },
  { action: 'limpar', label: '🧼 Limpar' },
  { action: 'descansar', label: '💤 Descansar' },
];

export function Home({ pet }: { pet: Pet }) {
  const [stats, setStats] = useState<PetStats | null>(null);
  const [statsError, setStatsError] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [view, setView] = useState<'home' | 'chat' | 'encounter'>('home');
  const flavorLine = useMemo(() => pickFlavorLine(pet.stage), [pet.stage]);
  const silhouetteOpacity = (STAGE_ORDER.indexOf(pet.stage) + 1) / STAGE_ORDER.length;

  function loadStats() {
    setStatsError(false);
    supabase
      .from('pet_stats')
      .select('pet_id, fome, humor, energia, higiene')
      .eq('pet_id', pet.id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setStatsError(true);
        else setStats(data);
      });
  }

  useEffect(loadStats, [pet.id]);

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
    await supabase.from('care_log').insert({ pet_id: pet.id, action });
    setPending(null);
  }

  if (view === 'chat') {
    return <ChatScreen pet={pet} onBack={() => setView('home')} />;
  }
  if (view === 'encounter') {
    return <EncounterScreen pet={pet} onBack={() => setView('home')} />;
  }

  const revealed = pet.stage !== 'incubacao' && pet.species;

  return (
    <div className="home">
      {revealed ? (
        <PetPortrait speciesName={pet.species!.name} opacity={silhouetteOpacity} />
      ) : (
        <div className="home-silhouette" style={{ opacity: silhouetteOpacity }} />
      )}

      <h1 className="home-title">{pet.name}</h1>
      {revealed && (
        <p className="home-species">
          {pet.species!.name} · {pet.species!.rarity}
        </p>
      )}
      <p className="home-subtitle">{STAGE_LABEL[pet.stage] ?? pet.stage}</p>
      {flavorLine && <p className="home-flavor">"{flavorLine}"</p>}

      {stats && (
        <div className="home-stats">
          <StatBar label="Fome" value={stats.fome} colorVar="--color-stat-fome" />
          <StatBar label="Humor" value={stats.humor} colorVar="--color-stat-humor" />
          <StatBar label="Energia" value={stats.energia} colorVar="--color-stat-energia" />
          <StatBar label="Higiene" value={stats.higiene} colorVar="--color-stat-higiene" />
        </div>
      )}

      {statsError && (
        <div className="home-stats-error">
          <p>não consegui carregar os status — verifique sua conexão</p>
          <button type="button" className="home-retry" onClick={loadStats}>
            Tentar de novo
          </button>
        </div>
      )}

      <p className="home-bond">💞 Vínculo: {pet.bond_score}</p>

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

      {pet.stage !== 'incubacao' && (
        <div className="home-social-actions">
          <button type="button" className="home-chat-open" onClick={() => setView('chat')}>
            💬 Conversar
          </button>
          <button type="button" className="home-chat-open" onClick={() => setView('encounter')}>
            🔗 Encontro
          </button>
        </div>
      )}

      <button className="home-logout" onClick={() => supabase.auth.signOut()}>
        Sair
      </button>
    </div>
  );
}
