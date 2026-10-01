export const MUSIC_TRACKS = [
  { id: 'orbita', title: 'Órbita feliz', src: '/audio/orbita.mp3' },
  { id: 'estrelas', title: 'Corrida das estrelas', src: '/audio/estrelas.mp3' },
  { id: 'cometa', title: 'Festa do cometa', src: '/audio/cometa.mp3' },
] as const;

// One visit to every track per cycle; cycle boundaries never repeat a song.
export function shuffledTracks(previous?: number, random = Math.random): number[] {
  const order = MUSIC_TRACKS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order[0] === previous) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export function musicVolume(value: unknown): number {
  const n = typeof value === 'string' && value !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : .22;
}
