import type { Stage } from './types';

// Placeholder pro tom de voz por estágio (GDD 5.4/06) até a Spec 04 ligar
// a IA de verdade — resposta com template, não geração real.
const FLAVOR_LINES: Record<Stage, string[]> = {
  incubacao: [],
  infancia: ['cadê você?', 'quero colo', 'tô com fominha'],
  adolescencia: ['tanto faz', 'hoje eu não tô a fim de conversa', 'deixa eu resolver sozinho'],
  adulto: ['bom te ver', 'como foi seu dia?', 'tô bem, obrigado por perguntar'],
  idoso: ['que bom que voltou…', 'fica mais um pouco comigo', 'tô com um pouco de saudade'],
};

export function pickFlavorLine(stage: Stage): string | null {
  const lines = FLAVOR_LINES[stage];
  if (lines.length === 0) return null;
  return lines[Math.floor(Math.random() * lines.length)];
}
