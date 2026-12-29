/**
 * Règle d'affichage hybride des options (choix 2b) :
 * - Boutons cliquables uniquement pour les plats regroupés / à accompagnement obligatoire
 *   afin que le bon choix parte automatiquement dans le message WhatsApp.
 * - Tous les autres plats affichent simplement leurs préférences en texte compact.
 */
export const SELECTABLE_OPTION_SLUGS = new Set<string>([
  'omelette-garnie',
  'sandwich-1000',
  'sandwich-500',
  'mouton-au-four'
]);

export function hasSelectableDishOptions(dish: {
  slug?: string;
  options_json?: string[];
}): boolean {
  if (!Array.isArray(dish.options_json) || dish.options_json.length === 0) {
    return false;
  }
  return Boolean(dish.slug && SELECTABLE_OPTION_SLUGS.has(dish.slug));
}
