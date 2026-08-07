import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabaseClient';
import { AuthScreen } from './components/AuthScreen';
import { HomePlaceholder } from './components/HomePlaceholder';
import { BirthScreen } from './components/BirthScreen';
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
    supabase
      .from('pets')
      .select('id, name, stage')
      .eq('owner_account_id', session.user.id)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setPet(data));
  }, [session]);

  if (sessionLoading) return null;
  if (!session) return <AuthScreen />;
  if (pet === undefined) return null;
  if (pet === null) {
    return <BirthScreen ownerAccountId={session.user.id} onBorn={(newPet) => setPet(newPet)} />;
  }

  return <HomePlaceholder pet={pet} />;
}

export default App;
