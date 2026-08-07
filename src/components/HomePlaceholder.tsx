import { supabase } from '../lib/supabaseClient';
import './HomePlaceholder.css';

export function HomePlaceholder({ email }: { email: string | undefined }) {
  return (
    <div className="home-placeholder">
      <p className="home-greeting">Oi, {email}</p>
      <h1 className="home-title">Seu bichinho chega em breve 🐾</h1>
      <p className="home-subtitle">
        A conta foi criada — o nascimento do Cuti é a próxima spec.
      </p>
      <button className="home-logout" onClick={() => supabase.auth.signOut()}>
        Sair
      </button>
    </div>
  );
}
