/**
 * Illustrated door portraits, generated with the free FLUX.1-schnell Space
 * (Apache-2.0) in the ARCADANZ 3D-cartoon style. Fictional people only: no
 * real person or collective member. Missing ones fall back to the coded badge.
 */
const AVAILABLE = new Set(['seed-sin-sello', 'seed-crew-sello', 'seed-hater', 'seed-expulsado', 'seed-purpurina'])

export function portraitFor(seedId: string | undefined): string | null {
  return seedId && AVAILABLE.has(seedId) ? `/arcade/nomenoconeso/people/${seedId}.webp` : null
}
