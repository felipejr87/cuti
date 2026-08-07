export type Genome = {
  sociabilidade: number;
  teimosia: number;
  carinho: number;
  energia: number;
};

const JITTER = 8;

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function jitter(base: number) {
  return clamp(base + (Math.random() * 2 - 1) * JITTER);
}

export function rollGenome(baseTraits: Genome): Genome {
  return {
    sociabilidade: jitter(baseTraits.sociabilidade),
    teimosia: jitter(baseTraits.teimosia),
    carinho: jitter(baseTraits.carinho),
    energia: jitter(baseTraits.energia),
  };
}
