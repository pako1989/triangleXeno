// Qualità grafica che si adatta al dispositivo: scende di un gradino
// quando i fotogrammi arrivano tardi, e non risale da sola durante la partita.

export const LEVELS = [
  { ratio: 2, shadow: 1536 },
  { ratio: 1.5, shadow: 1024 },
  { ratio: 1.2, shadow: 512 },
  { ratio: 1, shadow: 0 },
];
const SAMPLE = 50; // fotogrammi osservati prima di decidere
const SLOW = 26; // millisecondi: sotto i 38 fotogrammi al secondo circa

export class Pace {
  constructor(level = 0) {
    this.level = Math.max(0, Math.min(LEVELS.length - 1, level));
    this.reset();
  }

  reset() { this.times = []; }

  /** Registra un intervallo; restituisce true se il livello è cambiato. */
  add(ms) {
    // Una pausa lunga è un cambio di scheda o un caricamento, non lentezza.
    if (ms > 250) return false;
    this.times.push(ms);
    if (this.times.length < SAMPLE) return false;
    const mid = this.times.sort((a, b) => a - b)[SAMPLE / 2];
    this.reset();
    if (mid <= SLOW || this.level === LEVELS.length - 1) return false;
    this.level++;
    return true;
  }
}
