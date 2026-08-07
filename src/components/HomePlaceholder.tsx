import { supabase } from '../lib/supabaseClient';
import type { Pet } from '../lib/types';
import './HomePlaceholder.css';

const STAGE_LABEL: Record<string, string> = {
  incubacao: 'ainda está incubando — a espécie só se revela na eclosão',
  infancia: 'está na infância',
  adolescencia: 'está na adolescência',
  adulto: 'está adulto',
  idoso: 'está idoso',
};

export function HomePlaceholder({ pet }: { pet: Pet }) {
  return (
    <div className="home-placeholder">
      <h1 className="home-title">{pet.name}</h1>
      <p className="home-subtitle">{STAGE_LABEL[pet.stage] ?? pet.stage}</p>
      <button className="home-logout" onClick={() => supabase.auth.signOut()}>
        Sair
      </button>
    </div>
  );
}
