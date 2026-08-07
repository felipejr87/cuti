import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabaseClient';
import { AuthScreen } from './components/AuthScreen';
import { Home } from './components/Home';
import { BirthScreen } from './components/BirthScreen';
import { LoadingScreen } from './components/LoadingScreen';
import type { Pet } from './lib/types';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [pet, setPet] = useState<Pet | null | undefined>(undefined); // undefined = not checked yet

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setPet(undefined);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    // Nota: a espécie vem no mesmo payload mesmo durante a incubação —
    // o "mistério" da Spec 01 é só de UI (Home só mostra se stage !==
    // 'incubacao'). Esconder de verdade exigiria uma view/RPC própria,
    // sem valor real pro teste fechado do MVP.
    supabase
      .from('pets')
      .select('id, name, stage, created_at, bond_score, species(name, rarity)')
      .eq('owner_account_id', session.user.id)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setPet(data as Pet | null));
  }, [session]);

  if (sessionLoading) return <LoadingScreen />;
  if (!session) return <AuthScreen />;
  if (pet === undefined) return <LoadingScreen />;
  if (pet === null) {
    return <BirthScreen ownerAccountId={session.user.id} onBorn={(newPet) => setPet(newPet)} />;
  }

  return <Home pet={pet} />;
}

export default App;
