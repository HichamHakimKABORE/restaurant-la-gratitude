import type { RestaurantSettings } from '@/lib/db';
import { cleanPhoneDisplay } from '@/lib/phone';

export type LocationKey = 'zagtouli' | 'gounghin';

export interface RestaurantLocation {
  id: LocationKey;
  name: string;
  label: string;
  shortAddress: string;
  address: string;
  phone: string;
  whatsapp: string;
  lat: number | null;
  lng: number | null;
  dms: string | null;
  hasMap: boolean;
}

export const ZAGTOULI_DEFAULTS = {
  phone: '+226 77 00 78 49',
  whatsapp: '22677007849',
  shortAddress: 'Zagtouli, route de Bobo',
  address: 'Zagtouli, Route Nationale N°1 (Route de Bobo-Dioulasso), Ouagadougou - Burkina Faso',
  lat: 12.332672,
  lng: -1.631211,
  dms: `12°19'57.62"N  1°37'52.36"O`
} as const;

export const GOUNGHIN_DEFAULTS = {
  phone: '+226 56 20 52 90',
  whatsapp: '22656205290',
  shortAddress: 'Gounghin, Ouagadougou',
  address: 'Gounghin, Ouagadougou - Burkina Faso'
} as const;

export function normalizeBurkinaWhatsAppDigits(raw: string | null | undefined, fallback: string): string {
  let digits = (raw || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('00226')) {
    digits = digits.slice(2);
  } else if (digits.length === 8) {
    digits = `226${digits}`;
  }
  return digits || fallback;
}

/**
 * Construit les deux points de vente à partir des paramètres enregistrés en base :
 * - Zagtouli utilise `settings.phone` (et `settings.whatsapp`)
 * - Gounghin utilise `settings.phone_2` (si renseigné, sinon repli sur Gounghin par défaut)
 */
export function resolveLocationsFromSettings(settings?: Partial<RestaurantSettings> | null): RestaurantLocation[] {
  const zagPhone = cleanPhoneDisplay(settings?.phone) || ZAGTOULI_DEFAULTS.phone;
  const zagWa = normalizeBurkinaWhatsAppDigits(
    settings?.whatsapp || zagPhone,
    ZAGTOULI_DEFAULTS.whatsapp
  );
  const gouPhone = cleanPhoneDisplay(settings?.phone_2) || GOUNGHIN_DEFAULTS.phone;
  const gouWa = normalizeBurkinaWhatsAppDigits(gouPhone, GOUNGHIN_DEFAULTS.whatsapp);
  const zagAddress = cleanPhoneDisplay(settings?.address) || ZAGTOULI_DEFAULTS.address;

  return [
    {
      id: 'zagtouli',
      name: 'Zagtouli',
      label: 'La Gratitude — Zagtouli',
      shortAddress: ZAGTOULI_DEFAULTS.shortAddress,
      address: zagAddress,
      phone: zagPhone,
      whatsapp: zagWa,
      lat: ZAGTOULI_DEFAULTS.lat,
      lng: ZAGTOULI_DEFAULTS.lng,
      dms: ZAGTOULI_DEFAULTS.dms,
      hasMap: true
    },
    {
      id: 'gounghin',
      name: 'Gounghin',
      label: 'La Gratitude — Gounghin',
      shortAddress: GOUNGHIN_DEFAULTS.shortAddress,
      address: GOUNGHIN_DEFAULTS.address,
      phone: gouPhone,
      whatsapp: gouWa,
      lat: null,
      lng: null,
      dms: null,
      hasMap: false
    }
  ];
}

export function getLocationById(
  locations: RestaurantLocation[],
  id: LocationKey
): RestaurantLocation {
  return locations.find(loc => loc.id === id) || locations[0];
}
