'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { INITIAL_DISHES, INITIAL_SETTINGS, type Dish, type RestaurantSettings } from '@/lib/db';
import { CheckIcon, CloseIcon, PhoneIcon, WhatsAppIcon } from './Icons';
import { safeCssImageUrl } from '@/lib/validation';
import { toTelHref } from '@/lib/phone';
import {
  getLocationById,
  resolveLocationsFromSettings,
  type LocationKey,
  type RestaurantLocation
} from '@/data/locations';
import { hasSelectableDishOptions } from '@/lib/dish-options';
import { useBodyScrollLock } from '@/lib/use-body-scroll-lock';

export interface CartItem extends Dish {
  cartKey: string;
  selectedOption?: string;
  qty: number;
}

interface CartContextType {
  dishes: Dish[];
  setDishes: React.Dispatch<React.SetStateAction<Dish[]>>;
  loadingDishes: boolean;
  refreshDishes: () => Promise<void>;
  settings: RestaurantSettings;
  setSettings: React.Dispatch<React.SetStateAction<RestaurantSettings>>;
  locations: RestaurantLocation[];
  preferredSite: LocationKey;
  setPreferredSite: (site: LocationKey) => void;
  openDishSelector: (dish: Dish) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const defaultLocations = resolveLocationsFromSettings(INITIAL_SETTINGS);

const CartContext = createContext<CartContextType>({
  dishes: INITIAL_DISHES,
  setDishes: () => {},
  loadingDishes: true,
  refreshDishes: async () => {},
  settings: INITIAL_SETTINGS,
  setSettings: () => {},
  locations: defaultLocations,
  preferredSite: 'zagtouli',
  setPreferredSite: () => {},
  openDishSelector: () => {},
  toast: null,
  showToast: () => {}
});

export function formatCFA(price: number) {
  if (price === undefined || price === null || isNaN(price)) return '0\u00A0F';
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + '\u00A0F';
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [dishes, setDishesState] = useState<Dish[]>(INITIAL_DISHES);
  const [loadingDishes, setLoadingDishes] = useState<boolean>(true);
  const [settings, setSettings] = useState<RestaurantSettings>(INITIAL_SETTINGS);
  const [preferredSite, setPreferredSiteState] = useState<LocationKey>('zagtouli');
  const [toast, setToast] = useState<string | null>(null);
  const [modalDish, setModalDish] = useState<Dish | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<string>('');
  const [modalQty, setModalQty] = useState<number>(1);
  const [selectionList, setSelectionList] = useState<CartItem[]>([]);
  const [selectionExpanded, setSelectionExpanded] = useState<boolean>(false);
  const lastLocalWriteRef = useRef<number>(0);
  const lastFetchAtRef = useRef<number>(0);
  const dishesCacheHydratedRef = useRef<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const locations = resolveLocationsFromSettings(settings);
  const activeLocation = getLocationById(locations, preferredSite);

  const setPreferredSite = (site: LocationKey) => {
    setPreferredSiteState(site);
    try {
      localStorage.setItem('gratitude_site_v1', site);
    } catch {}
  };

  const persistDishesCache = (list: Dish[]) => {
    try {
      const lightCache = list.map(d => ({
        ...d,
        image_url: d.image_url?.startsWith('data:') ? '/images/dishes_grid_1.jpg' : d.image_url,
        image_quadrant: d.image_url?.startsWith('data:') ? 'quad-tl' : d.image_quadrant
      }));
      sessionStorage.setItem('gratitude_dishes_cache_v3', JSON.stringify(lightCache));
    } catch {}
  };

  // Toute modification locale (Admin) marque l'heure d'écriture pour qu'un ancien
  // rafraîchissement automatique en cours n'écrase pas les cases cochées à l'instant.
  const setDishes: React.Dispatch<React.SetStateAction<Dish[]>> = value => {
    lastLocalWriteRef.current = Date.now();
    dishesCacheHydratedRef.current = true;
    setDishesState(value);
  };

  // Sauvegarde le cache uniquement après le premier chargement réel (cache lu ou API reçue),
  // afin de ne JAMAIS écraser les vraies données mémorisées par INITIAL_DISHES au moment du F5.
  useEffect(() => {
    if (!dishesCacheHydratedRef.current) return;
    persistDishesCache(dishes);
  }, [dishes]);

  const refreshSettings = async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      if (!res.ok) return;
      const d = await res.json();
      if (d?.settings) {
        setSettings(d.settings);
        try {
          sessionStorage.setItem('gratitude_settings_cache_v2', JSON.stringify(d.settings));
        } catch {}
      }
    } catch {}
  };

  const refreshDishes = async () => {
    const startedAt = Date.now();
    lastFetchAtRef.current = startedAt;
    try {
      const res = await fetch('/api/dishes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      // Ignore une réponse partie avant (ou juste autour) d'une modification Admin locale
      if (lastLocalWriteRef.current >= startedAt - 3000) return;
      if (Array.isArray(data.dishes) && data.dishes.length > 0) {
        dishesCacheHydratedRef.current = true;
        setDishesState(data.dishes);
        persistDishesCache(data.dishes);
      }
    } catch {} finally {
      setLoadingDishes(false);
    }
  };

  useEffect(() => {
    // Isolation stricte : nettoyage de toute donnée personnelle ou ancien cache stocké localement
    try {
      localStorage.removeItem('gratitude_cart_v2');
      localStorage.removeItem('gratitude_my_orders');
      localStorage.removeItem('gratitude_my_orders_v2');
      sessionStorage.removeItem('gratitude_dishes_cache');
      const cachedDishes = sessionStorage.getItem('gratitude_dishes_cache_v3');
      if (cachedDishes) {
        const parsed = JSON.parse(cachedDishes);
        if (Array.isArray(parsed) && parsed.length > 0) {
          dishesCacheHydratedRef.current = true;
          setDishesState(parsed);
          setLoadingDishes(false);
        }
      }
      sessionStorage.removeItem('gratitude_settings_cache_v1');
      const cachedSettings = sessionStorage.getItem('gratitude_settings_cache_v2');
      if (cachedSettings) {
        const parsedSettings = JSON.parse(cachedSettings);
        if (parsedSettings && typeof parsedSettings === 'object') {
          setSettings(parsedSettings);
        }
      }
      const savedSite = localStorage.getItem('gratitude_site_v1');
      if (savedSite === 'zagtouli' || savedSite === 'gounghin') {
        setPreferredSiteState(savedSite);
      }
    } catch {}

    refreshDishes();
    refreshSettings();

    // Rafraîchissement automatique silencieux quand le client revient sur l'onglet
    // (avec un délai minimum de 15 s pour éviter des appels répétés) ou toutes les 60 secondes.
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchAtRef.current >= 15_000) {
        refreshDishes();
        refreshSettings();
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    const pollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshDishes();
        refreshSettings();
      }
    }, 60000);

    return () => {
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      clearInterval(pollTimer);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useBodyScrollLock(Boolean(modalDish));

  useEffect(() => {
    if (!modalDish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalDish(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalDish]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  };

  const openDishSelector = (dish: Dish) => {
    const opts = Array.isArray(dish.options_json) ? dish.options_json : [];
    const useButtons = hasSelectableDishOptions(dish);
    setModalDish(dish);
    setSelectedOpt(useButtons && opts.length > 0 ? opts[0] : '');
    setModalQty(1);
  };

  const activeWhatsApp = activeLocation.whatsapp;

  const addCurrentDishToSelection = (dish: Dish, opt: string, qty: number) => {
    const key = `${dish.id}::${opt || ''}`;
    setSelectionList(prev => {
      const existing = prev.find(item => item.cartKey === key);
      if (existing) {
        return prev.map(item =>
          item.cartKey === key ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [...prev, { ...dish, cartKey: key, selectedOption: opt, qty }];
    });
    setModalDish(null);
    showToast(`${qty}x ${dish.name} ajouté à votre sélection d’appel !`);
  };

  const updateSelectionQty = (cartKey: string, delta: number) => {
    setSelectionList(prev => {
      const next = prev
        .map(item => (item.cartKey === cartKey ? { ...item, qty: item.qty + delta } : item))
        .filter(item => item.qty > 0);
      if (next.length === 0) setSelectionExpanded(false);
      return next;
    });
  };

  const removeSelectionItem = (cartKey: string) => {
    setSelectionList(prev => {
      const next = prev.filter(item => item.cartKey !== cartKey);
      if (next.length === 0) setSelectionExpanded(false);
      return next;
    });
  };

  const clearSelectionList = () => {
    setSelectionList([]);
    setSelectionExpanded(false);
  };

  const getWhatsAppDirectUrl = (dish: Dish, opt: string, qty: number) => {
    const modeLabel =
      dish.availability_mode === 'daily'
        ? 'Menu du Jour'
        : 'Plat sur Commande';
    const itemsToSend: Array<{ name: string; opt?: string; qty: number; price: number; mode: string }> = [
      ...selectionList.map(it => ({
        name: it.name,
        opt: it.selectedOption,
        qty: it.qty,
        price: it.price,
        mode: it.availability_mode === 'daily' ? 'Menu du Jour' : 'Plat sur Commande'
      })),
      {
        name: dish.name,
        opt,
        qty,
        price: dish.price,
        mode: modeLabel
      }
    ];
    const grandTotal = itemsToSend.reduce((acc, it) => acc + it.price * it.qty, 0);
    const lines = [
      `Bonjour *${activeLocation.label}*,`,
      `Je souhaite commander :`,
      ...itemsToSend.map(
        it =>
          `- *${it.qty}x ${it.name}*${it.opt ? ` (${it.opt})` : ''} — ${formatCFA(it.price * it.qty)} [${it.mode}]`
      ),
      `*Total estimé : ${formatCFA(grandTotal)}*`,
      `Merci de me confirmer la disponibilité.`
    ];
    return `https://wa.me/${activeWhatsApp}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const getSelectionOnlyWhatsAppUrl = () => {
    const grandTotal = selectionList.reduce((acc, it) => acc + it.price * it.qty, 0);
    const lines = [
      `Bonjour *${activeLocation.label}*,`,
      `Je souhaite commander :`,
      ...selectionList.map(
        it =>
          `- *${it.qty}x ${it.name}*${it.selectedOption ? ` (${it.selectedOption})` : ''} — ${formatCFA(it.price * it.qty)} [${
            it.availability_mode === 'daily' ? 'Menu du Jour' : 'Plat sur Commande'
          }]`
      ),
      `*Total estimé : ${formatCFA(grandTotal)}*`,
      `Merci de me confirmer la disponibilité.`
    ];
    return `https://wa.me/${activeWhatsApp}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const selectionTotalItems = selectionList.reduce((acc, it) => acc + it.qty, 0);
  const selectionTotalPrice = selectionList.reduce((acc, it) => acc + it.price * it.qty, 0);

  return (
    <CartContext.Provider
      value={{
        dishes,
        setDishes,
        loadingDishes,
        refreshDishes,
        settings,
        setSettings,
        locations,
        preferredSite,
        setPreferredSite,
        openDishSelector,
        toast,
        showToast
      }}
    >
      {children}

      {/* TOAST NOTIFICATION (en haut pour ne jamais masquer la barre multi-plats ni la barre de navigation) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[66px] sm:top-[82px] left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm z-[100000] bg-[#16a34a] text-white px-4 py-2.5 rounded-xl shadow-2xl font-bold text-xs border border-white/20 text-center sm:text-left pointer-events-none"
        >
          {toast}
        </div>
      )}

      {/* BARRE FLOTTANTE DE SÉLECTION MULTI-PLATS (Visible quand le client a retenu des plats et fermé la fenêtre) */}
      {!modalDish && selectionList.length > 0 && (
        <div className="fixed bottom-[58px] sm:bottom-[64px] left-2 right-2 z-[90] max-w-xl mx-auto bg-gradient-to-r from-[#2b1810] via-[#431407] to-[#2b1810] text-white border-2 border-[#eab308] rounded-2xl p-2.5 sm:p-3 shadow-2xl space-y-2 print:hidden">
          {selectionExpanded && (
            <div className="bg-black/35 rounded-xl p-2 space-y-1.5 max-h-44 overflow-y-auto border border-amber-400/30">
              {selectionList.map(item => (
                <div key={item.cartKey} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-white truncate block">
                      {item.name}
                      {item.selectedOption ? ` (${item.selectedOption})` : ''}
                    </span>
                    <span className="text-[10px] text-amber-200">
                      {formatCFA(item.price * item.qty)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Diminuer ${item.name}`}
                      onClick={() => updateSelectionQty(item.cartKey, -1)}
                      className="touch-manipulation w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 font-extrabold text-white flex items-center justify-center"
                      title="Diminuer la quantité"
                    >
                      −
                    </button>
                    <span className="font-extrabold w-5 text-center text-xs">{item.qty}</span>
                    <button
                      type="button"
                      aria-label={`Augmenter ${item.name}`}
                      onClick={() => updateSelectionQty(item.cartKey, 1)}
                      className="touch-manipulation w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 font-extrabold text-white flex items-center justify-center"
                      title="Augmenter la quantité"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      aria-label={`Retirer ${item.name}`}
                      onClick={() => removeSelectionItem(item.cartKey)}
                      className="touch-manipulation w-6 h-6 rounded-lg bg-rose-600/80 hover:bg-rose-600 active:scale-95 text-white flex items-center justify-center ml-0.5"
                      title="Retirer ce plat"
                    >
                      <CloseIcon className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-[#eab308] text-[#2b1810] font-extrabold text-[11px] whitespace-nowrap">
                  {selectionTotalItems} {selectionTotalItems > 1 ? 'plats choisis' : 'plat choisi'}
                </span>
                <span className="font-extrabold text-xs sm:text-sm text-[#facc15] whitespace-nowrap">
                  {formatCFA(selectionTotalPrice)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectionExpanded(v => !v)}
                  className="touch-manipulation text-[10px] text-amber-200 hover:text-white underline font-bold"
                >
                  {selectionExpanded ? 'Masquer' : 'Modifier'}
                </button>
                <button
                  type="button"
                  onClick={clearSelectionList}
                  className="touch-manipulation text-[10px] text-rose-300 hover:text-rose-200 underline"
                >
                  Vider
                </button>
              </div>
              {!selectionExpanded && (
                <p className="text-[11px] text-amber-100 truncate mt-0.5">
                  {selectionList.map(it => `${it.qty}x ${it.name}`).join(' + ')}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setPreferredSite(preferredSite === 'zagtouli' ? 'gounghin' : 'zagtouli')
                }
                className="touch-manipulation px-2 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-400/40 font-extrabold text-[10px] sm:text-xs whitespace-nowrap transition"
                title="Changer de restaurant"
              >
                {activeLocation.name} ⇄
              </button>
              <a
                href={getSelectionOnlyWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-manipulation px-3 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] active:scale-95 text-white font-extrabold text-xs shadow inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp</span>
              </a>
              <a
                href={toTelHref(activeLocation.phone)}
                className="touch-manipulation px-3 py-2 rounded-xl bg-[#881313] hover:bg-[#a81c1c] active:scale-95 text-white font-extrabold text-xs shadow inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <PhoneIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Appeler</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* FENÊTRE DE COMMANDE PAR TÉLÉPHONE DU PLAT CHOISI (Compacte pour tout afficher sans déborder sur téléphone) */}
      {modalDish && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-2.5 sm:p-4 overscroll-none"
          onClick={() => setModalDish(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Commander ${modalDish.name}`}
        >
          <div
            className="bg-[#fffcf7] text-[#2b1810] border-2 border-[#881313] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* En-tête Desktop : photo bandeau compacte */}
            <div className="hidden sm:block relative h-36 bg-stone-900">
              <div
                className={`w-full h-full dish-photo ${modalDish.image_quadrant}`}
                style={{ backgroundImage: `url('${safeCssImageUrl(modalDish.image_url)}')` }}
              />
              <button
                type="button"
                aria-label="Fermer la fenêtre du plat"
                onClick={() => setModalDish(null)}
                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white font-bold flex items-center justify-center"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
              <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#eab308] text-[#2b1810] font-extrabold text-[11px] shadow">
                {modalDish.availability_mode === 'daily'
                  ? 'Menu du Jour'
                  : 'Sur Commande'}
              </div>
              <div className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-black/80 text-[#facc15] font-extrabold text-sm whitespace-nowrap">
                {formatCFA(modalDish.price)}
              </div>
            </div>

            <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
              {/* En-tête Mobile : miniature à gauche + infos compactes à droite (gain ~100 px) */}
              <div className="flex sm:hidden items-start gap-2.5">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#d99b26] shrink-0 bg-stone-900">
                  <div
                    className={`w-full h-full dish-photo ${modalDish.image_quadrant}`}
                    style={{ backgroundImage: `url('${safeCssImageUrl(modalDish.image_url)}')` }}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase text-[#881313]">
                        {modalDish.category}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-[#eab308] text-[#2b1810] font-extrabold text-[9px] whitespace-nowrap">
                        {modalDish.availability_mode === 'daily' ? 'Menu du Jour' : 'Sur Commande'}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Fermer la fenêtre du plat"
                      onClick={() => setModalDish(null)}
                      className="w-7 h-7 -mt-0.5 -mr-0.5 rounded-full bg-stone-200 text-stone-800 flex items-center justify-center shrink-0"
                    >
                      <CloseIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#2b1810] leading-snug line-clamp-2">
                    {modalDish.name}
                  </h3>
                  <span className="inline-block font-extrabold text-sm text-[#991b1b] whitespace-nowrap">
                    {formatCFA(modalDish.price)}
                  </span>
                </div>
              </div>

              {/* Titre Desktop */}
              <div className="hidden sm:block">
                <span className="text-[11px] font-extrabold uppercase text-[#881313]">
                  {modalDish.category}
                </span>
                <h3 className="text-lg font-extrabold text-[#2b1810] leading-tight">
                  {modalDish.name}
                </h3>
              </div>

              {modalDish.description && (
                <p className="text-[11px] sm:text-xs text-stone-600 line-clamp-2 leading-snug">
                  {modalDish.description}
                </p>
              )}

              {/* Options (mode hybride 2b) : boutons cliquables uniquement sur les plats regroupés, simple texte pour les autres */}
              {Array.isArray(modalDish.options_json) &&
                modalDish.options_json.length > 0 &&
                (hasSelectableDishOptions(modalDish) ? (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] sm:text-xs font-extrabold text-[#2b1810]">
                      Choisissez votre variante :
                    </label>
                    <div
                      className={`grid gap-1.5 max-h-32 overflow-y-auto ${
                        modalDish.options_json.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {modalDish.options_json.map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedOpt(opt)}
                          className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border-2 cursor-pointer text-[11px] font-bold transition text-left leading-tight ${
                            selectedOpt === opt
                              ? 'bg-amber-50 border-[#881313] text-[#881313]'
                              : 'bg-white border-stone-200 text-stone-700'
                          }`}
                        >
                          <span className="line-clamp-2">{opt}</span>
                          <span
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                              selectedOpt === opt
                                ? 'border-[#881313] bg-[#881313] text-white'
                                : 'border-stone-400'
                            }`}
                          >
                            {selectedOpt === opt ? <CheckIcon className="w-2 h-2" /> : null}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-stone-600 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1.5 leading-snug">
                    <span className="font-extrabold text-[#2b1810]">Préférences possibles :</span>{' '}
                    {modalDish.options_json.join(' • ')}
                    <span className="block text-[10px] text-stone-500 mt-0.5">
                      À préciser sur WhatsApp ou à l’appel.
                    </span>
                  </p>
                ))}

              {/* Quantité + action discrète "+ Liste" (remplace l'ancien gros bouton du bas) */}
              <div className="flex items-center justify-between gap-2 bg-[#fdf5e8] px-2.5 py-1.5 rounded-xl border border-[#dec6a7] text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => setModalQty(q => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-lg bg-white border border-[#dec6a7] font-extrabold text-sm text-stone-700 flex items-center justify-center active:scale-95"
                  >
                    −
                  </button>
                  <span className="font-extrabold text-sm w-4 text-center">{modalQty}</span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setModalQty(q => q + 1)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#dec6a7] font-extrabold text-sm text-[#881313] flex items-center justify-center active:scale-95"
                  >
                    +
                  </button>
                  <span className="font-extrabold text-xs sm:text-sm text-[#881313] whitespace-nowrap">
                    {formatCFA(modalDish.price * modalQty)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => addCurrentDishToSelection(modalDish, selectedOpt, modalQty)}
                  className="touch-manipulation px-2.5 py-1.5 rounded-lg bg-amber-200/90 hover:bg-amber-300 active:scale-95 text-[#2b1810] border border-amber-400 font-extrabold text-[11px] whitespace-nowrap shrink-0 transition"
                  title="Retenir ce plat et continuer à en choisir d'autres"
                >
                  + Liste
                </button>
              </div>

              {/* Liste des autres plats déjà retenus par le client (si multi-plats) */}
              {selectionList.length > 0 && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-2 space-y-1 text-[11px] max-h-24 overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#881313]">
                      Déjà retenus ({selectionList.length}) :
                    </span>
                    <button
                      type="button"
                      onClick={clearSelectionList}
                      className="text-[10px] font-bold text-rose-700 underline"
                    >
                      Vider
                    </button>
                  </div>
                  {selectionList.map(item => (
                    <div key={item.cartKey} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-semibold">
                        {item.qty}x {item.name} {item.selectedOption ? `(${item.selectedOption})` : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold text-[#881313]">{formatCFA(item.price * item.qty)}</span>
                        <button
                          type="button"
                          aria-label={`Retirer ${item.name}`}
                          onClick={() => removeSelectionItem(item.cartKey)}
                          className="text-rose-600 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Choix de la localité + commande directe (WhatsApp et appel pour le site choisi) */}
              <div className="space-y-2 pt-1.5 border-t border-stone-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-[#2b1810] shrink-0">
                    Restaurant :
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 flex-1">
                    {locations.map(loc => {
                      const active = loc.id === activeLocation.id;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => setPreferredSite(loc.id)}
                          className={`touch-manipulation py-1.5 px-2 rounded-xl border-2 text-[11px] font-extrabold transition truncate ${
                            active
                              ? 'bg-[#881313] text-white border-[#881313] shadow-sm'
                              : 'bg-white text-stone-700 border-stone-200 hover:border-[#881313]/50'
                          }`}
                        >
                          {loc.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <a
                  href={getWhatsAppDirectUrl(modalDish, selectedOpt, modalQty)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-manipulation w-full py-2.5 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm shadow flex items-center justify-center gap-2 whitespace-nowrap transition"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>WhatsApp — {activeLocation.name}</span>
                </a>
                <a
                  href={toTelHref(activeLocation.phone)}
                  className="touch-manipulation w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#881313] to-[#680e0e] hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-xs shadow flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                >
                  <PhoneIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Appeler {activeLocation.name} : {activeLocation.phone.replace('+226 ', '')}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
