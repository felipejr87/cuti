import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { applyAction } from '../lib/petStats';
import type { Action, PetStats } from '../lib/petStats';
import type { Pet } from '../lib/types';
import { CreatureStage } from './CreatureStage';
import { CareSheet } from './CareSheet';
import { ChatScreen } from './ChatScreen';
import { EncounterScreen } from './EncounterScreen';
import './Home.css';

export function Home({ pet }: { pet: Pet }) {
  const [stats, setStats] = useState<PetStats | null>(null);
  const [statsError, setStatsError] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [view, setView] = useState<'home' | 'chat' | 'encounter'>('home');
  const [actionTrigger, setActionTrigger] = useState<{ action: Action; at: number } | null>(null);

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
    setActionTrigger({ action, at: performance.now() / 1000 });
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

  return (
    <div className="home">
      <div className="home-topbar">
        <span className="home-name">{pet.name}</span>
        <div className="home-nav">
          {statsError && (
            <button type="button" className="home-icon-button" onClick={loadStats} aria-label="Tentar carregar status de novo">
              ⚠️
            </button>
          )}
          {pet.stage !== 'incubacao' && (
            <>
              <button type="button" className="home-icon-button" onClick={() => setView('chat')} aria-label="Conversar">
                💬
              </button>
              <button type="button" className="home-icon-button" onClick={() => setView('encounter')} aria-label="Encontro">
                🔗
              </button>
            </>
          )}
          <button type="button" className="home-icon-button" onClick={() => supabase.auth.signOut()} aria-label="Sair">
            🚪
          </button>
        </div>
      </div>

      <CreatureStage pet={pet} stats={stats} actionTrigger={actionTrigger} />

      {pet.stage !== 'incubacao' && <CareSheet disabled={!stats} pending={pending} onAction={handleAction} />}
    </div>
  );
}
