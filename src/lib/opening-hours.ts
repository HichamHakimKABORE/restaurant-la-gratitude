const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTimeHHMM(value: unknown): value is string {
  return typeof value === 'string' && TIME_HHMM_REGEX.test(value.trim());
}

function toMinutes(time: string, fallback: number): number {
  if (!isValidTimeHHMM(time)) return fallback;
  const [h, m] = time.trim().split(':').map(Number);
  return h * 60 + m;
}

/**
 * Détermine si le restaurant est ouvert à l'instant donné.
 * Ouagadougou est à UTC+0 toute l'année : on utilise l'heure UTC.
 * Gère aussi les plages passant minuit (ex. 18:00 -> 02:00).
 */
export function isRestaurantOpenNow(
  openTime?: string | null,
  closeTime?: string | null,
  now: Date = new Date()
): boolean {
  const openMin = toMinutes(openTime || '07:00', 7 * 60);
  const closeMin = toMinutes(closeTime || '23:00', 23 * 60);
  const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();

  if (openMin === closeMin) return true; // Ouvert 24h/24
  if (openMin < closeMin) {
    return nowMin >= openMin && nowMin < closeMin;
  }
  // Plage nocturne traversant minuit (ex. 18:00 -> 02:00)
  return nowMin >= openMin || nowMin < closeMin;
}

export function formatHourFr(time?: string | null, fallback = '07:00'): string {
  const clean = isValidTimeHHMM(time) ? time.trim() : fallback;
  return clean.replace(':', 'h');
}
