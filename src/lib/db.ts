import { neon } from '@neondatabase/serverless';

export type StockStatus = 'available' | 'low' | 'soldout';

export type DailySection =
  | 'riz'
  | 'soupes'
  | 'traditionnels'
  | 'grillades'
  | 'boissons'
  | 'autres';

export const DAILY_SECTION_OPTIONS: Array<{
  value: DailySection;
  label: string;
  rank: number;
}> = [
  { value: 'riz', label: '1. Plats de Riz', rank: 10 },
  { value: 'soupes', label: '2. Soupes', rank: 20 },
  { value: 'traditionnels', label: '3. Tô & Plats Traditionnels', rank: 30 },
  { value: 'grillades', label: '4. Grillades & Accompagnements', rank: 40 },
  { value: 'boissons', label: '5. Boissons & Jus Naturels', rank: 50 },
  { value: 'autres', label: '6. Autres Plats du Jour', rank: 60 }
];

const DAILY_SECTION_META = new Map(DAILY_SECTION_OPTIONS.map(opt => [opt.value, opt]));

export interface Dish {
  id: number;
  slug: string;
  name: string;
  category:
    | 'Riz & Tô'
    | 'Soupes'
    | 'Poulets'
    | 'Grillades'
    | 'Accompagnements'
    | 'Pizzas'
    | 'Fast-food'
    | 'Salades'
    | 'Boissons'
    | 'Plats';
  price: number;
  availability_mode: 'daily' | 'always' | 'order';
  daily_section?: DailySection | null;
  is_available_today: boolean;
  stock_status: StockStatus; // 'available' (Disponible) | 'low' (Presque fini) | 'soldout' (Rupture)
  options_json: string[];    // Ex: ['Flambé', 'Rabilé', 'Sauté', 'Pané', 'À l’ail']
  image_url: string;
  image_quadrant: 'quad-tl' | 'quad-tr' | 'quad-bl' | 'quad-br' | 'quad-full' | 'full';
  description: string;
  display_order: number;
}

export interface RestaurantSettings {
  id: number;
  restaurant_name: string;
  slogan: string;
  sub_slogan: string;
  phone: string;
  phone_2?: string;
  whatsapp: string;
  address: string;
  opening_hours: string;
  open_time?: string;
  close_time?: string;
}

export interface GalleryImage {
  id: number;
  title: string;
  image_url: string;
  display_order: number;
  created_at?: string;
}

export interface DailyMenuDishItem {
  id: number;
  name: string;
  category: string;
  daily_section?: DailySection | null;
  price: number;
  stock_status: StockStatus;
  is_available_today: boolean;
}

export interface DailyMenuRecord {
  id: number;
  menu_date: string; // YYYY-MM-DD
  dishes_json: DailyMenuDishItem[];
  total_dishes: number;
  notes?: string;
  created_at?: string;
  orders_count?: number;
  revenue_cfa?: number;
}

export const INITIAL_MENU_HISTORY: DailyMenuRecord[] = [];

/**
 * Retourne la date logique du service du restaurant (format YYYY-MM-DD).
 * Le basculement d'une journée à l'autre se fait à 04h00 UTC (04h00 heure de Ouagadougou),
 * ce qui permet à l'équipe de préparer le Menu du Jour la veille tard le soir sans qu'il
 * soit effacé à minuit pile, et au service du soir (jusqu'à 23h00-02h00) de rester actif.
 */
export function getLogicalMenuDate(): string {
  const shifted = new Date(Date.now() - 4 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

export const INITIAL_GALLERY_IMAGES: GalleryImage[] = [
  { id: 1, title: 'Ambiance chaleureuse à Zagtouli', image_url: '/images/dishes_grid_1.jpg', display_order: 1 },
  { id: 2, title: 'Nos grillades & pizzas au four', image_url: '/images/dishes_grid_2.jpg', display_order: 2 },
  { id: 3, title: 'Fraîcheur des ingrédients', image_url: '/images/dishes_grid_3.jpg', display_order: 3 },
  { id: 4, title: 'Boissons fraîches & accueil convivial', image_url: '/images/dishes_grid_4.jpg', display_order: 4 },
  { id: 5, title: 'Monument des Martyrs & Fierté', image_url: '/images/monument_exact.jpg', display_order: 5 }
];

export const INITIAL_SETTINGS: RestaurantSettings = {
  id: 1,
  restaurant_name: 'Restaurant La Gratitude',
  slogan: 'Une cuisine savoureuse, un service de qualité !',
  sub_slogan: 'Bon goût, bonne humeur !',
  phone: '+226 77 00 78 49',
  phone_2: '+226 56 20 52 90',
  whatsapp: '22677007849',
  address: 'Zagtouli, route de Bobo, Ouagadougou - Burkina Faso',
  opening_hours: 'Lundi - Dimanche de 07h00 à 23h00',
  open_time: '07:00',
  close_time: '23:00'
};

export const INITIAL_DISHES: Dish[] = [
  // MENUS DU JOUR (DISPONIBLES PAR DÉFAUT — L'ADMIN NE RETIRE QUE CE QUI MANQUE OU EST PRESQUE FINI)
  { id: 1, slug: 'riz-gras', name: 'Riz gras', category: 'Riz & Tô', price: 1000, availability_mode: 'daily', daily_section: 'riz', is_available_today: true, stock_status: 'available', options_json: ['Simple', 'Avec piment', 'Sans piment'], image_url: '/images/plats/riz-gras.jpg', image_quadrant: 'quad-full', description: 'Riz gras traditionnel parfumé aux épices douces, légumes et viande.', display_order: 1 },
  { id: 2, slug: 'riz-sauce-arachide', name: 'Riz sauce d’arachide', category: 'Riz & Tô', price: 1000, availability_mode: 'daily', daily_section: 'riz', is_available_today: true, stock_status: 'available', options_json: ['Bœuf', 'Poulet', 'Simple'], image_url: '/images/plats/riz-sauce-arachide.jpg', image_quadrant: 'quad-full', description: 'Riz blanc servi avec une sauce d’arachide onctueuse mijotée.', display_order: 2 },
  { id: 3, slug: 'riz-sauce-tomate', name: 'Riz sauce tomate', category: 'Riz & Tô', price: 1000, availability_mode: 'daily', daily_section: 'riz', is_available_today: true, stock_status: 'available', options_json: ['Bœuf', 'Poisson', 'Simple'], image_url: '/images/plats/riz-sauce-tomate.jpg', image_quadrant: 'quad-full', description: 'Riz accompagné d’une sauce tomate maison bien relevée.', display_order: 3 },
  { id: 4, slug: 'to-sauce-boulvanka', name: 'Tô sauce boulvanka', category: 'Riz & Tô', price: 1000, availability_mode: 'daily', daily_section: 'traditionnels', is_available_today: true, stock_status: 'available', options_json: ['Sauce Boulvanka', 'Avec viande', 'Avec poisson'], image_url: '/images/plats/to-sauce-boulvanka.jpg', image_quadrant: 'quad-full', description: 'Tô traditionnel servi chaud avec sa sauce boulvanka authentique.', display_order: 4 },
  { id: 55, slug: 'donkounou', name: 'Donkounou', category: 'Riz & Tô', price: 1000, availability_mode: 'daily', daily_section: 'traditionnels', is_available_today: true, stock_status: 'available', options_json: ['Avec piment', 'Sans piment'], image_url: '/images/plats/donkounou.jpg', image_quadrant: 'quad-full', description: 'Donkounou traditionnel accompagné de poisson frit, tomate, oignons et piment.', display_order: 4 },
  { id: 5, slug: 'soupe-poulet', name: 'Soupe de poulet', category: 'Soupes', price: 1500, availability_mode: 'daily', daily_section: 'soupes', is_available_today: true, stock_status: 'available', options_json: ['Avec pain', 'Sans piment', 'Bien pimenté'], image_url: '/images/plats/soupe-poulet.jpg', image_quadrant: 'quad-full', description: 'Bouillon chaud et parfumé de poulet local aux herbes fraîches.', display_order: 5 },
  { id: 6, slug: 'soupe-poisson', name: 'Soupe de poisson', category: 'Soupes', price: 1500, availability_mode: 'daily', daily_section: 'soupes', is_available_today: true, stock_status: 'available', options_json: ['Avec pain', 'Citron & piment', 'Sans piment'], image_url: '/images/plats/soupe-poisson.jpg', image_quadrant: 'quad-full', description: 'Soupe de poisson frais au citron vert et aromates.', display_order: 6 },
  { id: 7, slug: 'soupe-jarret', name: 'Soupe de jarret', category: 'Soupes', price: 1500, availability_mode: 'daily', daily_section: 'soupes', is_available_today: true, stock_status: 'available', options_json: ['Avec pain', 'Nature'], image_url: '/images/plats/soupe-jarret.jpg', image_quadrant: 'quad-full', description: 'Soupe traditionnelle au jarret tendre longuement mijotée.', display_order: 7 },
  { id: 8, slug: 'soupe-boyaux', name: 'Soupe de boyaux', category: 'Soupes', price: 1500, availability_mode: 'daily', daily_section: 'soupes', is_available_today: true, stock_status: 'available', options_json: ['Avec pain', 'Bien relevée'], image_url: '/images/plats/soupe-boyaux.jpg', image_quadrant: 'quad-full', description: 'Soupe traditionnelle aux tripes bien assaisonnée.', display_order: 8 },
  { id: 9, slug: 'brochettes-kaya', name: 'Brochettes Kaya (x5)', category: 'Grillades', price: 1000, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['Avec oignons & kankankan', 'Sans piment'], image_url: '/images/plats/brochettes-kaya.jpg', image_quadrant: 'quad-full', description: 'Portion de 5 brochettes Kaya grillées au feu de bois.', display_order: 9 },
  { id: 10, slug: 'brochette-filet', name: 'Brochette Filet (x1)', category: 'Grillades', price: 500, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['Bien cuit', 'Saignant'], image_url: '/images/plats/brochette-filet.jpg', image_quadrant: 'quad-full', description: 'Brochette de filet de bœuf tendre marinée et grillée.', display_order: 10 },
  { id: 11, slug: 'brochettes-merguez', name: 'Brochettes Merguez (x4)', category: 'Grillades', price: 2000, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['Avec moutarde', 'Avec piment'], image_url: '/images/plats/brochettes-merguez.jpg', image_quadrant: 'quad-full', description: 'Portion de 4 merguez grillées bien dorées.', display_order: 11 },
  { id: 12, slug: 'alloco', name: 'Alloco doré', category: 'Accompagnements', price: 1000, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['Avec sauce piment', 'Sans piment'], image_url: '/images/plats/alloco.jpg', image_quadrant: 'quad-full', description: 'Bananes plantains mûres frites accompagnées de piment.', display_order: 12 },
  { id: 13, slug: 'pommes-sautees', name: 'Pommes sautées', category: 'Accompagnements', price: 1000, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['À l’ail & persil', 'Nature'], image_url: '/images/plats/pommes-sautees.jpg', image_quadrant: 'quad-full', description: 'Pommes de terre sautées à l’ail et fines herbes.', display_order: 13 },
  { id: 14, slug: 'frites', name: 'Assiette de Frites', category: 'Accompagnements', price: 1000, availability_mode: 'daily', daily_section: 'grillades', is_available_today: true, stock_status: 'available', options_json: ['Ketchup / Mayonnaise', 'Nature'], image_url: '/images/plats/frites.jpg', image_quadrant: 'quad-full', description: 'Frites croustillantes dorées maison.', display_order: 14 },
  { id: 15, slug: 'omelette-garnie', name: 'Omelette garnie (au choix)', category: 'Fast-food', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Omelette Gratitude', 'Omelette jambon fromage', 'Omelette espagnole chorizo'], image_url: '/images/plats/omelette-garnie.jpg', image_quadrant: 'quad-full', description: 'Omelette généreuse préparée au choix : Gratitude, jambon fromage ou espagnole chorizo.', display_order: 15 },
  { id: 18, slug: 'omelette-nature', name: 'Omelette nature', category: 'Fast-food', price: 1000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Oignons & tomates', 'Nature simple'], image_url: '/images/plats/omelette-nature.jpg', image_quadrant: 'quad-full', description: 'Omelette classique aux œufs frais.', display_order: 18 },
  { id: 19, slug: 'sandwich-1000', name: 'Sandwich spécial (au choix)', category: 'Fast-food', price: 1000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Sandwich Gratitude', 'Sandwich Composé', 'Sandwich Fromage'], image_url: '/images/plats/sandwich-1000.jpg', image_quadrant: 'quad-full', description: 'Baguette garnie au choix : Gratitude, Composé ou Fromage.', display_order: 19 },
  { id: 20, slug: 'sandwich-500', name: 'Sandwich classique (au choix)', category: 'Fast-food', price: 500, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Sandwich Poisson', 'Sandwich Viande'], image_url: '/images/plats/sandwich-500.jpg', image_quadrant: 'quad-full', description: 'Baguette chaude garnie au choix : Poisson ou Viande.', display_order: 20 },
  { id: 25, slug: 'jus-bissap', name: 'Jus de Bissap', category: 'Boissons', price: 500, availability_mode: 'daily', daily_section: 'boissons', is_available_today: true, stock_status: 'available', options_json: ['Glacé', 'À température'], image_url: '/images/plats/jus-bissap.jpg', image_quadrant: 'quad-full', description: 'Jus de bissap rouge maison bien frais.', display_order: 24 },
  { id: 42, slug: 'jus-gingembre', name: 'Jus de Gingembre', category: 'Boissons', price: 500, availability_mode: 'daily', daily_section: 'boissons', is_available_today: true, stock_status: 'available', options_json: ['Bien relevé', 'Doux'], image_url: '/images/plats/jus-gingembre.jpg', image_quadrant: 'quad-full', description: 'Gnamakoudji maison au gingembre frais.', display_order: 25 },
  { id: 43, slug: 'jus-pain-de-singe', name: 'Jus de Pain de singe (Tedo)', category: 'Boissons', price: 500, availability_mode: 'daily', daily_section: 'boissons', is_available_today: true, stock_status: 'available', options_json: ['Glacé', 'À température'], image_url: '/images/plats/jus-pain-de-singe.jpg', image_quadrant: 'quad-full', description: 'Jus onctueux de fruit de baobab (Tedo) préparé maison.', display_order: 26 },
  { id: 53, slug: 'gapal', name: 'Gapal', category: 'Boissons', price: 500, availability_mode: 'daily', daily_section: 'boissons', is_available_today: true, stock_status: 'available', options_json: ['Glacé', 'À température'], image_url: '/images/plats/gapal.jpg', image_quadrant: 'quad-full', description: 'Gapal traditionnel frais au petit mil et lait caillé.', display_order: 27 },
  { id: 22, slug: 'cafe-espresso', name: 'Café Espresso', category: 'Boissons', price: 750, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Court', 'Allongé'], image_url: '/images/plats/cafe-espresso.jpg', image_quadrant: 'quad-full', description: 'Café espresso intense fraîchement extrait.', display_order: 28 },
  { id: 23, slug: 'cappuccino', name: 'Cappuccino', category: 'Boissons', price: 500, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec sucre', 'Sans sucre'], image_url: '/images/plats/cappuccino.jpg', image_quadrant: 'quad-full', description: 'Café espresso coiffé d’une mousse de lait onctueuse.', display_order: 29 },
  { id: 24, slug: 'the-lipton', name: 'Thé Lipton', category: 'Boissons', price: 300, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Citron', 'Menthe', 'Nature'], image_url: '/images/plats/the-lipton.jpg', image_quadrant: 'quad-full', description: 'Thé chaud Lipton servi au choix citron, menthe ou nature.', display_order: 30 },
  { id: 41, slug: 'nescafe', name: 'Nescafé', category: 'Boissons', price: 300, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Nescafé Simple', 'Nescafé au Lait'], image_url: '/images/plats/nescafe.jpg', image_quadrant: 'quad-full', description: 'Nescafé chaud préparé à la demande, simple ou au lait.', display_order: 31 },

  // MENUS DISPONIBLES (TOUJOURS DISPONIBLES PAR DÉFAUT)
  { id: 26, slug: 'pizza-gratitude', name: 'Pizza Gratitude', category: 'Pizzas', price: 6000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Supplément fromage', 'Avec huile piquante', 'Classique'], image_url: '/images/plats/pizza-gratitude.jpg', image_quadrant: 'quad-full', description: 'La pizza royale signature du Chef, richement garnie et cuite au four.', display_order: 31 },
  { id: 27, slug: 'pizza-napolitaine', name: 'Pizza Napolitaine', category: 'Pizzas', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Classique', 'Avec huile piquante'], image_url: '/images/plats/pizza-napolitaine.jpg', image_quadrant: 'quad-full', description: 'Pizza artisanale Napolitaine cuite au four.', display_order: 32 },
  { id: 28, slug: 'pizza-fermiere', name: 'Pizza Fermière', category: 'Pizzas', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Classique', 'Avec huile piquante'], image_url: '/images/plats/pizza-fermiere.jpg', image_quadrant: 'quad-full', description: 'Pizza Fermière généreuse au poulet/viande et fromage.', display_order: 33 },
  { id: 29, slug: 'pizza-piquante', name: 'Pizza Piquante', category: 'Pizzas', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Moyennement piquante', 'Très piquante'], image_url: '/images/plats/pizza-piquante.jpg', image_quadrant: 'quad-full', description: 'Pizza relevée aux épices, poivrons et viande.', display_order: 34 },
  { id: 30, slug: 'pizza-4-saisons', name: 'Pizza 4 Saisons', category: 'Pizzas', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Classique', 'Avec huile piquante'], image_url: '/images/plats/pizza-4-saisons.jpg', image_quadrant: 'quad-full', description: 'Pizza 4 Saisons aux ingrédients variés et mozzarella.', display_order: 35 },
  { id: 31, slug: 'pizza-margherita', name: 'Pizza Margherita', category: 'Pizzas', price: 4000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Classique', 'Avec huile piquante'], image_url: '/images/plats/pizza-margherita.jpg', image_quadrant: 'quad-full', description: 'Classique Pizza Margherita sauce tomate, mozzarella et origan.', display_order: 36 },
  { id: 44, slug: 'pizza-jambon-fromage', name: 'Pizza Jambon Fromage', category: 'Pizzas', price: 4000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Classique', 'Avec huile piquante'], image_url: '/images/plats/pizza-jambon-fromage.jpg', image_quadrant: 'quad-full', description: 'Pizza Jambon-Fromage dorée au four avec mozzarella fondante.', display_order: 37 },
  { id: 32, slug: 'poulet-flambe', name: 'Poulet Flambé', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec piment à part', 'Bien grillé'], image_url: '/images/plats/poulet-flambe.jpg', image_quadrant: 'quad-full', description: 'Poulet entier flambé aux épices maison, servi chaud et doré.', display_order: 38 },
  { id: 45, slug: 'poulet-rabile', name: 'Poulet Rabilé', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec piment à part', 'Bien grillé'], image_url: '/images/plats/poulet-rabile.jpg', image_quadrant: 'quad-full', description: 'Poulet entier mariné et braisé façon rabilé authentique.', display_order: 39 },
  { id: 46, slug: 'poulet-saute', name: 'Poulet Sauté', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Aux oignons & poivrons', 'Bien relevé'], image_url: '/images/plats/poulet-saute.jpg', image_quadrant: 'quad-full', description: 'Poulet entier sauté à la poêle avec légumes et épices.', display_order: 40 },
  { id: 47, slug: 'poulet-pane', name: 'Poulet Pané', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Croustillant', 'Avec sauce'], image_url: '/images/plats/poulet-pane.jpg', image_quadrant: 'quad-full', description: 'Poulet entier pané bien croustillant et doré.', display_order: 41 },
  { id: 48, slug: 'poulet-ail', name: 'Poulet à l’Ail', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Bien parfumé', 'Avec piment à part'], image_url: '/images/plats/poulet-ail.jpg', image_quadrant: 'quad-full', description: 'Poulet entier rôti et parfumé à l’ail frais et fines herbes.', display_order: 42 },
  { id: 33, slug: 'poulet-couscous', name: 'Poulet au couscous', category: 'Poulets', price: 5000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Couscous fin & légumes', 'Avec piment à part'], image_url: '/images/plats/poulet-couscous.jpg', image_quadrant: 'quad-full', description: 'Poulet entier servi avec semoule de couscous parfumée.', display_order: 43 },
  { id: 34, slug: 'mouton-au-four', name: 'Mouton au four', category: 'Grillades', price: 5000, availability_mode: 'order', is_available_today: true, stock_status: 'available', options_json: ['Avec Alloco', 'Avec Frites', 'Avec Pommes sautées', 'Viande seule'], image_url: '/images/plats/mouton-au-four.jpg', image_quadrant: 'quad-full', description: 'Viande de mouton tendre rôtie au four aux herbes.', display_order: 44 },
  { id: 54, slug: 'poisson-braise', name: 'Poisson braisé', category: 'Grillades', price: 5000, availability_mode: 'order', is_available_today: true, stock_status: 'available', options_json: ['Avec crudités'], image_url: '/images/plats/poisson-braise.jpg', image_quadrant: 'quad-full', description: 'Poisson entier frais mariné aux épices maison et braisé au charbon, servi avec crudités.', display_order: 44 },
  { id: 35, slug: 'salade-gratitude', name: 'Salade Gratitude', category: 'Salades', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Vinaigrette maison', 'Sans oignons'], image_url: '/images/plats/salade-gratitude.jpg', image_quadrant: 'quad-full', description: 'Assiette fraîcheur signature La Gratitude richement garnie.', display_order: 45 },
  { id: 49, slug: 'salade-composee-speciale', name: 'Salade Composée', category: 'Salades', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Vinaigrette maison', 'Sans mayonnaise'], image_url: '/images/plats/salade-composee-speciale.jpg', image_quadrant: 'quad-full', description: 'Salade composée fraîche aux crudités, œufs et assaisonnement.', display_order: 46 },
  { id: 50, slug: 'salade-nicoise', name: 'Salade Niçoise', category: 'Salades', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Vinaigrette maison', 'Citron & huile d’olive'], image_url: '/images/plats/salade-nicoise.jpg', image_quadrant: 'quad-full', description: 'Salade Niçoise traditionnelle aux légumes croquants, thon et olives.', display_order: 47 },
  { id: 51, slug: 'salade-tomate-thon', name: 'Salade Tomate au Thon', category: 'Salades', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Vinaigrette maison', 'Citron & huile d’olive'], image_url: '/images/plats/salade-tomate-thon.jpg', image_quadrant: 'quad-full', description: 'Tomates fraîches garnies au thon et fines herbes.', display_order: 48 },
  { id: 36, slug: 'salade-verte', name: 'Salade verte', category: 'Salades', price: 1500, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Vinaigrette maison', 'Citron & huile d’olive'], image_url: '/images/plats/salade-verte.jpg', image_quadrant: 'quad-full', description: 'Salade verte croquante et vinaigrette maison.', display_order: 49 },
  { id: 37, slug: 'hamburger', name: 'Hamburger', category: 'Fast-food', price: 1500, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Complet Fromage', 'Sans oignons'], image_url: '/images/plats/hamburger.jpg', image_quadrant: 'quad-full', description: 'Hamburger maison au steak grillé, fromage fondant et crudités.', display_order: 50 },
  { id: 38, slug: 'chawarma', name: 'Chawarma', category: 'Fast-food', price: 1000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec piment', 'Sans piment'], image_url: '/images/plats/chawarma.jpg', image_quadrant: 'quad-full', description: 'Chawarma savoureux garni minute avec viande marinée et crudités.', display_order: 51 },
  { id: 52, slug: 'pain-anglais', name: 'Pain Anglais', category: 'Fast-food', price: 1000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec piment', 'Sans piment'], image_url: '/images/plats/pain-anglais.jpg', image_quadrant: 'quad-full', description: 'Pain anglais chaud généreusement garni minute.', display_order: 52 },
  { id: 56, slug: 'nems', name: 'Nems (x10)', category: 'Fast-food', price: 2000, availability_mode: 'always', is_available_today: true, stock_status: 'available', options_json: ['Avec sauce pimentée', 'Sans piment'], image_url: '/images/plats/nems.jpg', image_quadrant: 'quad-full', description: 'Assiette de 10 nems dorés et croustillants servis avec crudités et sauce.', display_order: 53 },
  { id: 58, slug: 'pastels', name: 'Pastels (x10)', category: 'Fast-food', price: 2000, availability_mode: 'order', is_available_today: true, stock_status: 'available', options_json: ['Avec sauce pimentée', 'Sans piment'], image_url: '/images/plats/pastels.jpg', image_quadrant: 'quad-full', description: 'Assiette de 10 pastels dorés et croustillants servis avec sauce tomate pimentée maison.', display_order: 53 },
  { id: 57, slug: 'riz-soumbala-poulet', name: 'Riz au soumbala poulet', category: 'Riz & Tô', price: 6000, availability_mode: 'order', is_available_today: true, stock_status: 'available', options_json: ['Avec piment à part', 'Sans piment'], image_url: '/images/plats/soumbala-poulet.jpg', image_quadrant: 'quad-full', description: 'Riz parfumé au soumbala traditionnel servi avec poulet doré et sauce pimentée.', display_order: 54 }
];

function isTraditionalDishName(name: string): boolean {
  const n = (name || '').toLowerCase();
  const norm = stripAccents(name || '');
  return (
    n.includes('tô') ||
    norm.startsWith('to ') ||
    norm === 'to' ||
    norm.includes('boulvanka') ||
    norm.includes('attieke') ||
    norm.includes('athieke') ||
    norm.includes('atthieke')
  );
}

/**
 * Devine la section du Menu du Jour à partir du nom / catégorie du plat
 * (utilisé comme repli si `daily_section` n'est pas encore renseigné).
 */
export function inferDailySectionFromDish(dish: { name: string; category?: string }): DailySection {
  const n = (dish.name || '').toLowerCase();
  const c = (dish.category || '').toLowerCase();
  if (n.includes('riz')) return 'riz';
  if (c === 'soupes' || n.includes('soupe')) return 'soupes';
  if (isTraditionalDishName(dish.name)) return 'traditionnels';
  if (c === 'grillades' || c === 'accompagnements' || n.includes('brochette') || n.includes('alloco') || n.includes('frite') || n.includes('pomme')) {
    return 'grillades';
  }
  if (c === 'boissons' || n.includes('jus') || n.includes('gapal')) {
    return 'boissons';
  }
  return 'autres';
}

export function getDailyMenuGroupLabel(dish: { name: string; category?: string; daily_section?: DailySection | null }): string {
  const explicit = dish.daily_section ? DAILY_SECTION_META.get(dish.daily_section) : undefined;
  if (explicit) return explicit.label;
  return DAILY_SECTION_META.get(inferDailySectionFromDish(dish))?.label || '6. Autres Plats du Jour';
}

export function getDailyMenuSortRank(dish: { name: string; category?: string; daily_section?: DailySection | null; display_order?: number; id?: number }): number {
  const explicit = dish.daily_section ? DAILY_SECTION_META.get(dish.daily_section) : undefined;
  if (explicit) return explicit.rank;
  return DAILY_SECTION_META.get(inferDailySectionFromDish(dish))?.rank || 60;
}

export function sortDailyMenuDishes<T extends { name: string; category?: string; daily_section?: DailySection | null; display_order?: number; id?: number }>(
  list: T[]
): T[] {
  return [...list].sort((a, b) => {
    const rankDiff = getDailyMenuSortRank(a) - getDailyMenuSortRank(b);
    if (rankDiff !== 0) return rankDiff;
    const orderDiff = (a.display_order ?? 999) - (b.display_order ?? 999);
    if (orderDiff !== 0) return orderDiff;
    return (a.id ?? 0) - (b.id ?? 0);
  });
}

function stripAccents(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const GROUPED_SEARCH_OPTION_SLUGS = new Set<string>([
  'omelette-garnie',
  'sandwich-1000',
  'sandwich-500'
]);

function getDishSearchRank(
  dish: { slug?: string; name: string; category?: string; options_json?: string[] },
  normQuery: string
): number {
  const name = stripAccents(dish.name || '');
  const category = stripAccents(dish.category || '');
  if (name === normQuery) return 0;
  if (name.startsWith(normQuery)) return 1;
  // Correspondance en début d'un mot du nom (ex: "poulet" dans "Soupe de poulet", "to" dans "Tô")
  const nameWords = name.split(/[^a-z0-9]+/).filter(Boolean);
  if (nameWords.some(w => w.startsWith(normQuery))) return 2;
  if (category.startsWith(normQuery)) return 3;
  // Variantes regroupées uniquement (Omelette garnie, Sandwich spécial/classique)
  // afin de ne pas mélanger les descriptions/accompagnements (ex: "poulet" ne remonte plus "Pizza Fermière").
  if (dish.slug && GROUPED_SEARCH_OPTION_SLUGS.has(dish.slug) && Array.isArray(dish.options_json)) {
    const optsNorm = stripAccents(dish.options_json.join(' '));
    const optWords = optsNorm.split(/[^a-z0-9]+/).filter(Boolean);
    if (optWords.some(w => w.startsWith(normQuery))) return 4;
  }
  return -1;
}

/**
 * Recherche précise et insensible aux accents (ex: "to" trouve "Tô", "rabile" trouve "Rabilé") :
 * cherche uniquement dans le nom, la catégorie et les variantes des 3 plats regroupés
 * (pas dans les descriptions ni les préférences simples).
 */
export function matchesDishSearch(
  dish: { slug?: string; name: string; category?: string; description?: string; options_json?: string[] },
  query: string
): boolean {
  const q = stripAccents(query.trim());
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every(tok => getDishSearchRank(dish, tok) >= 0);
}

/**
 * Filtre et trie les résultats de recherche par pertinence (nom d'abord, puis catégorie, puis variantes regroupées).
 */
export function filterAndSortDishesBySearch<
  T extends { slug?: string; name: string; category?: string; description?: string; options_json?: string[]; display_order?: number; id?: number }
>(list: T[], query: string): T[] {
  const q = stripAccents(query.trim());
  if (!q) return list;
  const tokens = q.split(/\s+/).filter(Boolean);
  return list
    .map(dish => {
      const ranks = tokens.map(tok => getDishSearchRank(dish, tok));
      if (ranks.some(r => r < 0)) return null;
      return { dish, score: Math.max(...ranks) };
    })
    .filter((entry): entry is { dish: T; score: number } => entry !== null)
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      const orderDiff = (a.dish.display_order ?? 999) - (b.dish.display_order ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return (a.dish.id ?? 0) - (b.dish.id ?? 0);
    })
    .map(entry => entry.dish);
}

declare global {
  // eslint-disable-next-line no-var
  var _gratitudeDishes: Dish[] | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeMemoryMenuDate: string | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeSettings: RestaurantSettings | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeGallery: GalleryImage[] | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeMenuHistory: DailyMenuRecord[] | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeSchemaReady: boolean | undefined;
  // eslint-disable-next-line no-var
  var _gratitudeSchemaPromise: Promise<ReturnType<typeof getNeonClient>> | undefined;
  // eslint-disable-next-line no-var
  var _dishesCache: { data: Dish[]; ts: number; date?: string } | undefined;
  // eslint-disable-next-line no-var
  var _settingsCache: { data: RestaurantSettings; ts: number } | undefined;
  // eslint-disable-next-line no-var
  var _galleryCache: { data: GalleryImage[]; ts: number } | undefined;
  // eslint-disable-next-line no-var
  var _menuHistoryCache: { data: DailyMenuRecord[]; ts: number } | undefined;
}

export function getMemoryDishes(): Dish[] {
  if (!global._gratitudeDishes) {
    global._gratitudeDishes = INITIAL_DISHES.map(d => ({ ...d }));
    global._gratitudeMemoryMenuDate = getLogicalMenuDate();
  }
  return global._gratitudeDishes;
}

export function getMemorySettings(): RestaurantSettings {
  if (!global._gratitudeSettings) {
    global._gratitudeSettings = { ...INITIAL_SETTINGS };
  }
  return global._gratitudeSettings;
}

export function getMemoryGallery(): GalleryImage[] {
  if (!global._gratitudeGallery) {
    global._gratitudeGallery = INITIAL_GALLERY_IMAGES.map(g => ({ ...g }));
  }
  return global._gratitudeGallery;
}

export function getMemoryMenuHistory(): DailyMenuRecord[] {
  if (!global._gratitudeMenuHistory) {
    global._gratitudeMenuHistory = INITIAL_MENU_HISTORY.map(m => ({
      ...m,
      dishes_json: [...m.dishes_json]
    }));
  }
  return global._gratitudeMenuHistory;
}

export function getNeonClient() {
  const url = process.env.DATABASE_URL;
  if (!url || url.trim() === '') return null;
  const cleanUrl = url.replace('&channel_binding=require', '');
  return neon(cleanUrl);
}

export function isMemoryFallbackAllowed(): boolean {
  return process.env.NODE_ENV !== 'production';
}

export const DB_UNAVAILABLE_ERROR =
  'Base de données indisponible. Vos modifications n’ont pas été enregistrées. Réessayez dans quelques instants.';

export function invalidateDishesCache() {
  global._dishesCache = undefined;
}

export function invalidateSettingsCache() {
  global._settingsCache = undefined;
}

export function invalidateGalleryCache() {
  global._galleryCache = undefined;
}

export function invalidateMenuHistoryCache() {
  global._menuHistoryCache = undefined;
}

const CURRENT_SCHEMA_VERSION = 20;

export async function ensureNeonSchema() {
  const sql = getNeonClient();
  if (!sql) return null;
  if (global._gratitudeSchemaReady) return sql;
  if (global._gratitudeSchemaPromise) return global._gratitudeSchemaPromise;

  global._gratitudeSchemaPromise = (async () => {
    try {
      // Vérification ultra-rapide : si le schéma est déjà à jour, on évite les 25 requêtes DDL
      // et les verrous AccessExclusiveLock à chaque démarrage de fonction serverless.
      try {
        const verRows = await sql`
          SELECT schema_version
          FROM restaurant_settings
          WHERE id = 1
          LIMIT 1
        `;
        if (Number(verRows[0]?.schema_version || 0) >= CURRENT_SCHEMA_VERSION) {
          global._gratitudeSchemaReady = true;
          return sql;
        }
      } catch {
        // Table ou colonne absente : on poursuit avec l'initialisation complète
      }

      await sql`
        CREATE TABLE IF NOT EXISTS dishes (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(120) UNIQUE NOT NULL,
          name VARCHAR(180) NOT NULL,
          category VARCHAR(80) NOT NULL,
          price INTEGER NOT NULL,
          availability_mode VARCHAR(30) NOT NULL DEFAULT 'daily',
          daily_section VARCHAR(40) DEFAULT NULL,
          is_available_today BOOLEAN NOT NULL DEFAULT true,
          stock_status VARCHAR(30) NOT NULL DEFAULT 'available',
          options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          image_url TEXT NOT NULL,
          image_quadrant VARCHAR(20) NOT NULL DEFAULT 'quad-tl',
          description TEXT,
          display_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `;

      // Migrations idempotentes sur dishes
      await sql`ALTER TABLE dishes ADD COLUMN IF NOT EXISTS stock_status VARCHAR(30) NOT NULL DEFAULT 'available'`;
      await sql`ALTER TABLE dishes ADD COLUMN IF NOT EXISTS options_json JSONB NOT NULL DEFAULT '[]'::jsonb`;
      await sql`ALTER TABLE dishes ADD COLUMN IF NOT EXISTS daily_section VARCHAR(40) DEFAULT NULL`;
      await sql`ALTER TABLE dishes ALTER COLUMN image_url TYPE TEXT`;

      await sql`
        CREATE TABLE IF NOT EXISTS restaurant_settings (
          id INTEGER PRIMARY KEY DEFAULT 1,
          restaurant_name VARCHAR(150) NOT NULL DEFAULT 'Restaurant La Gratitude',
          slogan VARCHAR(255) NOT NULL DEFAULT 'Une cuisine savoureuse, un service de qualité !',
          sub_slogan VARCHAR(255) NOT NULL DEFAULT 'Bon goût, bonne humeur !',
          phone VARCHAR(60) NOT NULL DEFAULT '+226 77 00 78 49',
          whatsapp VARCHAR(60) NOT NULL DEFAULT '22677007849',
          address VARCHAR(255) NOT NULL DEFAULT 'Zagtouli, route de Bobo, Ouagadougou - Burkina Faso',
          opening_hours VARCHAR(150) NOT NULL DEFAULT 'Lundi - Dimanche de 07h00 à 23h00',
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS restaurant_gallery (
          id SERIAL PRIMARY KEY,
          title VARCHAR(180) NOT NULL DEFAULT 'Photo du Restaurant',
          image_url TEXT NOT NULL,
          display_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS daily_menu_history (
          id SERIAL PRIMARY KEY,
          menu_date DATE UNIQUE NOT NULL,
          dishes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          total_dishes INTEGER NOT NULL DEFAULT 0,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `;

      // Seed daily menu history if empty
      const historyCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM daily_menu_history`;
      const histCount = historyCountRows[0]?.cnt ?? 0;
      if (histCount === 0) {
        for (const h of INITIAL_MENU_HISTORY) {
          await sql`
            INSERT INTO daily_menu_history (menu_date, dishes_json, total_dishes, notes, created_at)
            VALUES (${h.menu_date}, ${JSON.stringify(h.dishes_json)}::jsonb, ${h.total_dishes}, ${h.notes || ''}, ${h.created_at || 'NOW()'})
            ON CONFLICT (menu_date) DO NOTHING
          `;
        }
      }

      const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM dishes`;
      const count = countRows[0]?.cnt ?? 0;

      if (count === 0) {
        for (const d of INITIAL_DISHES) {
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, daily_section, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${d.slug}, ${d.name}, ${d.category}, ${d.price}, ${d.availability_mode}, ${d.daily_section ?? null}, ${d.is_available_today}, ${d.stock_status}, ${JSON.stringify(d.options_json)}::jsonb, ${d.image_url}, ${d.image_quadrant}, ${d.description}, ${d.display_order})
            ON CONFLICT (slug) DO NOTHING
          `;
        }
      }

      // Toujours garantir que la ligne id = 1 existe dans restaurant_settings
      await sql`
        INSERT INTO restaurant_settings (id, restaurant_name, slogan, sub_slogan, phone, whatsapp, address, opening_hours)
        VALUES (
          1,
          ${INITIAL_SETTINGS.restaurant_name},
          ${INITIAL_SETTINGS.slogan},
          ${INITIAL_SETTINGS.sub_slogan},
          ${INITIAL_SETTINGS.phone},
          ${INITIAL_SETTINGS.whatsapp},
          ${INITIAL_SETTINGS.address},
          ${INITIAL_SETTINGS.opening_hours}
        )
        ON CONFLICT (id) DO NOTHING
      `;

      // Ajout des colonnes de suivi dans restaurant_settings
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS daily_menu_date VARCHAR(20) DEFAULT ''`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS admin_custom_email VARCHAR(150) DEFAULT ''`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS admin_custom_password_hash VARCHAR(255) DEFAULT ''`;
      await sql`ALTER TABLE restaurant_settings ALTER COLUMN admin_custom_password_hash TYPE TEXT`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS gallery_initialized BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS session_valid_after BIGINT DEFAULT 0`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS phone_2 VARCHAR(60) DEFAULT ''`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS daily_menu_cleanup_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS menu_split_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS daily_menu_cleanup_v2 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS daily_section_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_a_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_b_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_c_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_d_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_e_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS menu_group_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS categories_reorg_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_f1_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS real_images_lot_f2_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS poisson_braise_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS daily_always_ready_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS phones_update_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS new_dishes_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS pastels_v1 BOOLEAN DEFAULT FALSE`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS open_time VARCHAR(5) DEFAULT '07:00'`;
      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS close_time VARCHAR(5) DEFAULT '23:00'`;

      // Journal des échecs de connexion Admin (limitation des essais partagée entre serveurs)
      await sql`
        CREATE TABLE IF NOT EXISTS admin_login_failures (
          id SERIAL PRIMARY KEY,
          ip VARCHAR(80) NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS admin_login_failures_created_idx ON admin_login_failures(created_at)`;

      // Journal d'audit des actions administrateur (créations, modifications, suppressions)
      await sql`
        CREATE TABLE IF NOT EXISTS admin_audit_logs (
          id SERIAL PRIMARY KEY,
          action VARCHAR(40) NOT NULL,
          target_id VARCHAR(60),
          details TEXT,
          ip VARCHAR(80),
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS admin_audit_logs_action_idx ON admin_audit_logs(action, created_at DESC)`;

      // Initialisation unique de la galerie photos (ne réinsère jamais les photos si l'admin les supprime ensuite)
      const settingsInitRows = await sql`SELECT daily_menu_date, gallery_initialized, daily_menu_cleanup_v1, menu_split_v1, daily_menu_cleanup_v2, daily_section_v1, real_images_lot_a_v1, real_images_lot_b_v1, real_images_lot_c_v1, real_images_lot_d_v1, real_images_lot_e_v1, menu_group_v1, categories_reorg_v1, real_images_lot_f1_v1, real_images_lot_f2_v1, poisson_braise_v1, daily_always_ready_v1, phones_update_v1, new_dishes_v1, pastels_v1 FROM restaurant_settings WHERE id = 1`;
      const isGalleryInit = Boolean(settingsInitRows[0]?.gallery_initialized);
      const isDailyCleanupDone = Boolean(settingsInitRows[0]?.daily_menu_cleanup_v1);
      const isMenuSplitDone = Boolean(settingsInitRows[0]?.menu_split_v1);
      const isDailyCleanupV2Done = Boolean(settingsInitRows[0]?.daily_menu_cleanup_v2);
      const isDailySectionV1Done = Boolean(settingsInitRows[0]?.daily_section_v1);
      const isRealImagesLotADone = Boolean(settingsInitRows[0]?.real_images_lot_a_v1);
      const isRealImagesLotBDone = Boolean(settingsInitRows[0]?.real_images_lot_b_v1);
      const isRealImagesLotCDone = Boolean(settingsInitRows[0]?.real_images_lot_c_v1);
      const isRealImagesLotDDone = Boolean(settingsInitRows[0]?.real_images_lot_d_v1);
      const isRealImagesLotEDone = Boolean(settingsInitRows[0]?.real_images_lot_e_v1);
      const isMenuGroupV1Done = Boolean(settingsInitRows[0]?.menu_group_v1);
      const isCategoriesReorgV1Done = Boolean(settingsInitRows[0]?.categories_reorg_v1);
      const isRealImagesLotF1Done = Boolean(settingsInitRows[0]?.real_images_lot_f1_v1);
      const isRealImagesLotF2Done = Boolean(settingsInitRows[0]?.real_images_lot_f2_v1);
      const isPoissonBraiseV1Done = Boolean(settingsInitRows[0]?.poisson_braise_v1);
      const isDailyAlwaysReadyDone = Boolean(settingsInitRows[0]?.daily_always_ready_v1);
      const isPhonesUpdateV1Done = Boolean(settingsInitRows[0]?.phones_update_v1);
      const isNewDishesV1Done = Boolean(settingsInitRows[0]?.new_dishes_v1);
      const isPastelsV1Done = Boolean(settingsInitRows[0]?.pastels_v1);
      if (!isDailyCleanupDone) {
        await sql`
          UPDATE dishes
          SET availability_mode = 'always',
              is_available_today = true,
              stock_status = 'available'
          WHERE slug IN (
            'omelette-gratitude',
            'omelette-jambon-fromage',
            'omelette-espagnole',
            'omelette-nature',
            'cafe-espresso',
            'cappuccino',
            'lipton-nescafe'
          )
          OR LOWER(name) LIKE '%omelette%'
          OR LOWER(name) LIKE '%café%'
          OR LOWER(name) LIKE '%cafe%'
          OR LOWER(name) LIKE '%cappuccino%'
          OR LOWER(name) LIKE '%lipton%'
        `;
        await sql`UPDATE restaurant_settings SET daily_menu_cleanup_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isMenuSplitDone) {
        await sql`
          DELETE FROM dishes
          WHERE slug IN (
            'poulet-roti-flambe',
            'pizza-margherita-jambon',
            'salade-composee',
            'sandwich-poisson-viande',
            'sandwich-fromage-compose',
            'chawarma-pain-anglais',
            'lipton-nescafe',
            'jus-naturel'
          )
        `;
        for (const d of INITIAL_DISHES) {
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${d.slug}, ${d.name}, ${d.category}, ${d.price}, ${d.availability_mode}, ${d.is_available_today}, ${d.stock_status}, ${JSON.stringify(d.options_json)}::jsonb, ${d.image_url}, ${d.image_quadrant}, ${d.description}, ${d.display_order})
            ON CONFLICT (slug) DO NOTHING
          `;
        }
        await sql`UPDATE restaurant_settings SET menu_split_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isDailyCleanupV2Done) {
        await sql`
          UPDATE dishes
          SET availability_mode = 'always',
              is_available_today = true,
              stock_status = 'available'
          WHERE LOWER(name) LIKE '%omelette%'
             OR LOWER(name) LIKE '%sandwich%'
             OR LOWER(name) LIKE '%café%'
             OR LOWER(name) LIKE '%cafe%'
             OR LOWER(name) LIKE '%cappuccino%'
             OR LOWER(name) LIKE '%lipton%'
             OR LOWER(name) LIKE '%nescaf%'
             OR LOWER(name) LIKE 'thé%'
        `;
        const gapalDish = INITIAL_DISHES.find(d => d.slug === 'gapal');
        if (gapalDish) {
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${gapalDish.slug}, ${gapalDish.name}, ${gapalDish.category}, ${gapalDish.price}, ${gapalDish.availability_mode}, ${gapalDish.is_available_today}, ${gapalDish.stock_status}, ${JSON.stringify(gapalDish.options_json)}::jsonb, ${gapalDish.image_url}, ${gapalDish.image_quadrant}, ${gapalDish.description}, ${gapalDish.display_order})
            ON CONFLICT (slug) DO NOTHING
          `;
        }
        await sql`UPDATE restaurant_settings SET daily_menu_cleanup_v2 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isDailySectionV1Done) {
        const existingDishes = (await sql`
          SELECT id, name, category, daily_section
          FROM dishes
          WHERE daily_section IS NULL
        `) as Array<{ id: number; name: string; category: string; daily_section: string | null }>;
        if (existingDishes.length > 0) {
          const updates = existingDishes.map(d => ({
            id: d.id,
            sec: inferDailySectionFromDish({ name: d.name, category: d.category })
          }));
          await sql`
            UPDATE dishes AS g
            SET daily_section = v.sec
            FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb) AS v(id int, sec text)
            WHERE g.id = v.id AND g.daily_section IS NULL
          `;
        }
        await sql`UPDATE restaurant_settings SET daily_section_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotADone) {
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/riz-gras.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'riz-gras'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/riz-sauce-arachide.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'riz-sauce-arachide'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/riz-sauce-tomate.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'riz-sauce-tomate'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/to-sauce-boulvanka.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'to-sauce-boulvanka'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/attieke.jpg',
              image_quadrant = 'quad-full'
          WHERE LOWER(name) LIKE '%attiéké%'
             OR LOWER(name) LIKE '%attieke%'
             OR LOWER(name) LIKE '%athieke%'
             OR LOWER(name) LIKE '%atthieke%'
             OR LOWER(slug) LIKE '%attieke%'
             OR LOWER(slug) LIKE '%athieke%'
             OR LOWER(slug) LIKE '%atthieke%'
        `;
        await sql`UPDATE restaurant_settings SET real_images_lot_a_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotBDone) {
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/soupe-poulet.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'soupe-poulet'
             OR LOWER(name) LIKE '%soupe de poulet%'
             OR LOWER(name) LIKE '%soupe poulet%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/soupe-poisson.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'soupe-poisson'
             OR LOWER(name) LIKE '%soupe de poisson%'
             OR LOWER(name) LIKE '%soupe poisson%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/soupe-jarret.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'soupe-jarret'
             OR LOWER(name) LIKE '%soupe de jarret%'
             OR LOWER(name) LIKE '%soupe jarret%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/soupe-boyaux.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'soupe-boyaux'
             OR LOWER(name) LIKE '%soupe de boyaux%'
             OR LOWER(name) LIKE '%soupe boyaux%'
        `;
        await sql`UPDATE restaurant_settings SET real_images_lot_b_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotCDone) {
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-flambe.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-flambe'
             OR LOWER(name) LIKE '%poulet flamb%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-rabile.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-rabile'
             OR LOWER(name) LIKE '%poulet rabil%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-saute.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-saute'
             OR LOWER(name) LIKE '%poulet saut%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-pane.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-pane'
             OR LOWER(name) LIKE '%poulet pan%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-ail.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-ail'
             OR (LOWER(name) LIKE '%poulet%' AND LOWER(name) LIKE '%ail%')
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/poulet-couscous.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'poulet-couscous'
             OR (LOWER(name) LIKE '%poulet%' AND LOWER(name) LIKE '%couscous%')
        `;
        await sql`UPDATE restaurant_settings SET real_images_lot_c_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotDDone) {
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/brochettes-kaya.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'brochettes-kaya'
             OR LOWER(name) LIKE '%brochette%kaya%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/brochette-filet.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'brochette-filet'
             OR LOWER(name) LIKE '%brochette%filet%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/brochettes-merguez.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'brochettes-merguez'
             OR LOWER(name) LIKE '%merguez%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/alloco.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'alloco'
             OR LOWER(name) LIKE '%alloco%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/pommes-sautees.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'pommes-sautees'
             OR LOWER(name) LIKE '%pommes saut%'
             OR LOWER(name) LIKE '%pomme%saut%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/frites.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'frites'
             OR LOWER(name) LIKE '%frite%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/mouton-au-four.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'mouton-au-four'
             OR LOWER(name) LIKE '%mouton au four%'
        `;
        await sql`UPDATE restaurant_settings SET real_images_lot_d_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotEDone) {
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/jus-bissap.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'jus-bissap'
             OR LOWER(name) LIKE '%bissap%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/jus-gingembre.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'jus-gingembre'
             OR LOWER(name) LIKE '%gingembre%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/jus-pain-de-singe.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'jus-pain-de-singe'
             OR LOWER(name) LIKE '%pain de singe%'
             OR LOWER(name) LIKE '%tedo%'
             OR LOWER(name) LIKE '%toédo%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/gapal.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'gapal'
             OR LOWER(name) LIKE '%gapal%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/cafe-espresso.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'cafe-espresso'
             OR LOWER(name) LIKE '%espresso%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/cappuccino.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'cappuccino'
             OR LOWER(name) LIKE '%cappuccino%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/the-lipton.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'the-lipton'
             OR LOWER(name) LIKE '%lipton%'
        `;
        await sql`
          UPDATE dishes
          SET image_url = '/images/plats/nescafe.jpg',
              image_quadrant = 'quad-full'
          WHERE slug = 'nescafe'
             OR LOWER(name) LIKE '%nescaf%'
        `;
        await sql`UPDATE restaurant_settings SET real_images_lot_e_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isMenuGroupV1Done) {
        await sql`
          DELETE FROM dishes
          WHERE slug IN (
            'omelette-gratitude',
            'omelette-jambon-fromage',
            'omelette-espagnole',
            'sandwich-gratitude',
            'sandwich-compose',
            'sandwich-fromage',
            'sandwich-poisson',
            'sandwich-viande'
          )
        `;
        const groupedSlugs = new Set(['omelette-garnie', 'sandwich-1000', 'sandwich-500']);
        for (const d of INITIAL_DISHES) {
          if (!groupedSlugs.has(d.slug)) continue;
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, daily_section, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${d.slug}, ${d.name}, ${d.category}, ${d.price}, ${d.availability_mode}, ${d.daily_section ?? null}, ${d.is_available_today}, ${d.stock_status}, ${JSON.stringify(d.options_json)}::jsonb, ${d.image_url}, ${d.image_quadrant}, ${d.description}, ${d.display_order})
            ON CONFLICT (slug) DO NOTHING
          `;
        }
        await sql`UPDATE restaurant_settings SET menu_group_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isCategoriesReorgV1Done) {
        await sql`
          UPDATE dishes
          SET category = 'Riz & Tô'
          WHERE slug IN ('riz-gras', 'riz-sauce-arachide', 'riz-sauce-tomate', 'to-sauce-boulvanka')
             OR LOWER(name) LIKE '%riz%'
             OR LOWER(name) LIKE '%tô%'
             OR LOWER(name) LIKE '%boulvanka%'
             OR LOWER(name) LIKE '%attiéké%'
             OR LOWER(name) LIKE '%attieke%'
             OR LOWER(name) LIKE '%athieke%'
             OR LOWER(name) LIKE '%atthieke%'
        `;
        await sql`
          UPDATE dishes
          SET category = 'Accompagnements',
              daily_section = COALESCE(daily_section, 'grillades')
          WHERE slug IN ('alloco', 'pommes-sautees', 'frites')
             OR LOWER(name) LIKE '%alloco%'
             OR LOWER(name) LIKE '%pommes saut%'
             OR LOWER(name) LIKE '%pomme%saut%'
             OR LOWER(name) LIKE '%frite%'
        `;
        await sql`
          UPDATE dishes
          SET category = 'Fast-food'
          WHERE slug IN ('omelette-garnie', 'omelette-nature', 'sandwich-1000', 'sandwich-500', 'hamburger', 'chawarma', 'pain-anglais')
             OR LOWER(name) LIKE '%omelette%'
             OR LOWER(name) LIKE '%sandwich%'
             OR LOWER(name) LIKE '%hamburger%'
             OR LOWER(name) LIKE '%chawarma%'
             OR LOWER(name) LIKE '%pain anglais%'
        `;
        await sql`UPDATE dishes SET display_order = 24 WHERE slug = 'jus-bissap'`;
        await sql`UPDATE dishes SET display_order = 25 WHERE slug = 'jus-gingembre'`;
        await sql`UPDATE dishes SET display_order = 26 WHERE slug = 'jus-pain-de-singe'`;
        await sql`UPDATE dishes SET display_order = 27 WHERE slug = 'gapal'`;
        await sql`UPDATE dishes SET display_order = 28 WHERE slug = 'cafe-espresso'`;
        await sql`UPDATE dishes SET display_order = 29 WHERE slug = 'cappuccino'`;
        await sql`UPDATE dishes SET display_order = 30 WHERE slug = 'the-lipton'`;
        await sql`UPDATE dishes SET display_order = 31 WHERE slug = 'nescafe'`;
        await sql`UPDATE restaurant_settings SET categories_reorg_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotF1Done) {
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-gratitude.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-gratitude' OR LOWER(name) LIKE '%pizza gratitude%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-napolitaine.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-napolitaine' OR LOWER(name) LIKE '%napolitaine%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-fermiere.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-fermiere' OR LOWER(name) LIKE '%fermi%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-piquante.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-piquante' OR LOWER(name) LIKE '%piquante%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-4-saisons.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-4-saisons' OR LOWER(name) LIKE '%4 saisons%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-margherita.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-margherita' OR LOWER(name) LIKE '%margherita%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pizza-jambon-fromage.jpg', image_quadrant = 'quad-full' WHERE slug = 'pizza-jambon-fromage' OR (LOWER(name) LIKE '%pizza%' AND LOWER(name) LIKE '%jambon%')`;
        await sql`UPDATE dishes SET image_url = '/images/plats/salade-gratitude.jpg', image_quadrant = 'quad-full' WHERE slug = 'salade-gratitude' OR LOWER(name) LIKE '%salade gratitude%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/salade-composee-speciale.jpg', image_quadrant = 'quad-full' WHERE slug = 'salade-composee-speciale' OR LOWER(name) LIKE '%salade compos%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/salade-nicoise.jpg', image_quadrant = 'quad-full' WHERE slug = 'salade-nicoise' OR LOWER(name) LIKE '%niçoise%' OR LOWER(name) LIKE '%nicoise%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/salade-tomate-thon.jpg', image_quadrant = 'quad-full' WHERE slug = 'salade-tomate-thon' OR (LOWER(name) LIKE '%salade%' AND LOWER(name) LIKE '%thon%')`;
        await sql`UPDATE dishes SET image_url = '/images/plats/salade-verte.jpg', image_quadrant = 'quad-full' WHERE slug = 'salade-verte' OR LOWER(name) LIKE '%salade verte%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/omelette-garnie.jpg', image_quadrant = 'quad-full' WHERE slug = 'omelette-garnie' OR LOWER(name) LIKE '%omelette garnie%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/omelette-nature.jpg', image_quadrant = 'quad-full' WHERE slug = 'omelette-nature' OR LOWER(name) LIKE '%omelette nature%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/sandwich-1000.jpg', image_quadrant = 'quad-full' WHERE slug = 'sandwich-1000' OR LOWER(name) LIKE '%sandwich sp%'`;
        await sql`UPDATE restaurant_settings SET real_images_lot_f1_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isRealImagesLotF2Done) {
        await sql`UPDATE dishes SET image_url = '/images/plats/sandwich-500.jpg', image_quadrant = 'quad-full' WHERE slug = 'sandwich-500' OR LOWER(name) LIKE '%sandwich classique%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/hamburger.jpg', image_quadrant = 'quad-full' WHERE slug = 'hamburger' OR LOWER(name) LIKE '%hamburger%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/chawarma.jpg', image_quadrant = 'quad-full' WHERE slug = 'chawarma' OR LOWER(name) LIKE '%chawarma%'`;
        await sql`UPDATE dishes SET image_url = '/images/plats/pain-anglais.jpg', image_quadrant = 'quad-full' WHERE slug = 'pain-anglais' OR LOWER(name) LIKE '%pain anglais%'`;
        await sql`UPDATE restaurant_settings SET real_images_lot_f2_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isPoissonBraiseV1Done) {
        const poissonDish = INITIAL_DISHES.find(d => d.slug === 'poisson-braise');
        if (poissonDish) {
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, daily_section, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${poissonDish.slug}, ${poissonDish.name}, ${poissonDish.category}, ${poissonDish.price}, ${poissonDish.availability_mode}, ${poissonDish.daily_section ?? null}, ${poissonDish.is_available_today}, ${poissonDish.stock_status}, ${JSON.stringify(poissonDish.options_json)}::jsonb, ${poissonDish.image_url}, ${poissonDish.image_quadrant}, ${poissonDish.description}, ${poissonDish.display_order})
            ON CONFLICT (slug) DO UPDATE
            SET category = 'Grillades',
                price = 5000,
                availability_mode = 'order',
                image_url = '/images/plats/poisson-braise.jpg',
                image_quadrant = 'quad-full'
          `;
        }
        await sql`UPDATE restaurant_settings SET poisson_braise_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isDailyAlwaysReadyDone) {
        await sql`
          UPDATE dishes
          SET is_available_today = true,
              stock_status = 'available'
          WHERE availability_mode = 'daily'
        `;
        await sql`UPDATE restaurant_settings SET daily_always_ready_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isPhonesUpdateV1Done) {
        await sql`
          UPDATE restaurant_settings
          SET phone = '+226 77 00 78 49',
              phone_2 = '+226 56 20 52 90',
              whatsapp = '22677007849',
              phones_update_v1 = TRUE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `;
        global._settingsCache = undefined;
      }
      if (!isNewDishesV1Done) {
        const newSlugs = new Set(['donkounou', 'nems', 'riz-soumbala-poulet']);
        for (const d of INITIAL_DISHES) {
          if (!newSlugs.has(d.slug)) continue;
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, daily_section, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${d.slug}, ${d.name}, ${d.category}, ${d.price}, ${d.availability_mode}, ${d.daily_section ?? null}, ${d.is_available_today}, ${d.stock_status}, ${JSON.stringify(d.options_json)}::jsonb, ${d.image_url}, ${d.image_quadrant}, ${d.description}, ${d.display_order})
            ON CONFLICT (slug) DO UPDATE
            SET name = EXCLUDED.name,
                category = EXCLUDED.category,
                price = EXCLUDED.price,
                availability_mode = EXCLUDED.availability_mode,
                daily_section = EXCLUDED.daily_section,
                options_json = EXCLUDED.options_json,
                image_url = EXCLUDED.image_url,
                image_quadrant = EXCLUDED.image_quadrant,
                description = EXCLUDED.description,
                display_order = EXCLUDED.display_order
          `;
        }
        await sql`
          UPDATE dishes
          SET options_json = '["Avec crudités"]'::jsonb,
              description = 'Poisson entier frais mariné aux épices maison et braisé au charbon, servi avec crudités.'
          WHERE slug = 'poisson-braise'
        `;
        await sql`UPDATE restaurant_settings SET new_dishes_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isPastelsV1Done) {
        const pastelsDish = INITIAL_DISHES.find(d => d.slug === 'pastels');
        if (pastelsDish) {
          await sql`
            INSERT INTO dishes (slug, name, category, price, availability_mode, daily_section, is_available_today, stock_status, options_json, image_url, image_quadrant, description, display_order)
            VALUES (${pastelsDish.slug}, ${pastelsDish.name}, ${pastelsDish.category}, ${pastelsDish.price}, ${pastelsDish.availability_mode}, ${pastelsDish.daily_section ?? null}, ${pastelsDish.is_available_today}, ${pastelsDish.stock_status}, ${JSON.stringify(pastelsDish.options_json)}::jsonb, ${pastelsDish.image_url}, ${pastelsDish.image_quadrant}, ${pastelsDish.description}, ${pastelsDish.display_order})
            ON CONFLICT (slug) DO UPDATE
            SET name = EXCLUDED.name,
                category = EXCLUDED.category,
                price = EXCLUDED.price,
                availability_mode = EXCLUDED.availability_mode,
                daily_section = EXCLUDED.daily_section,
                options_json = EXCLUDED.options_json,
                image_url = EXCLUDED.image_url,
                image_quadrant = EXCLUDED.image_quadrant,
                description = EXCLUDED.description,
                display_order = EXCLUDED.display_order
          `;
        }
        await sql`UPDATE restaurant_settings SET pastels_v1 = TRUE WHERE id = 1`;
        global._dishesCache = undefined;
      }
      if (!isGalleryInit) {
        const galCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM restaurant_gallery`;
        const galCount = galCountRows[0]?.cnt ?? 0;
        if (galCount === 0) {
          for (const g of INITIAL_GALLERY_IMAGES) {
            await sql`
              INSERT INTO restaurant_gallery (title, image_url, display_order)
              VALUES (${g.title}, ${g.image_url}, ${g.display_order})
            `;
          }
        }
        await sql`UPDATE restaurant_settings SET gallery_initialized = TRUE WHERE id = 1`;
      }

      // Plus de remise à zéro automatique à 04h00 : les plats du Menu du Jour restent disponibles par défaut
      // et l'admin ne retire que les exceptions (Non / Presque fini).

      await sql`ALTER TABLE restaurant_settings ADD COLUMN IF NOT EXISTS schema_version INTEGER DEFAULT 0`;
      await sql`UPDATE restaurant_settings SET schema_version = ${CURRENT_SCHEMA_VERSION} WHERE id = 1`;

      global._gratitudeSchemaReady = true;
      return sql;
    } catch (err) {
      global._gratitudeSchemaReady = false;
      console.error('Auto-init Neon schema error:', err);
      return null;
    } finally {
      global._gratitudeSchemaPromise = undefined;
    }
  })();

  return global._gratitudeSchemaPromise;
}

export async function recordAdminAuditLog(
  action: string,
  targetId?: string | number | null,
  details?: string | null,
  ip?: string | null
): Promise<void> {
  try {
    const sql = await ensureNeonSchema();
    if (sql) {
      await sql`
        INSERT INTO admin_audit_logs (action, target_id, details, ip)
        VALUES (${action}, ${targetId ? String(targetId) : null}, ${details || null}, ${ip || null})
      `;
    }
  } catch (err) {
    console.warn('[AUDIT] Impossible d’enregistrer le log :', err);
  }
}
