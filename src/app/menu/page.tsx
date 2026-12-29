'use client';

import React, { useEffect, useState } from 'react';
import ClientShell from '@/components/ClientShell';
import { useCart, formatCFA } from '@/components/CartContext';
import { PhoneIcon, CloseIcon } from '@/components/Icons';
import { matchesDishSearch } from '@/lib/db';
import { safeCssImageUrl } from '@/lib/validation';
import { formatPhoneList, toTelHref } from '@/lib/phone';

const CATEGORY_TABS = [
  { key: 'Tous', label: 'Tout', img: '/images/plats/riz-gras.jpg', quad: 'quad-full' },
  { key: 'Riz & Tô', label: 'Riz & Tô', img: '/images/plats/riz-gras.jpg', quad: 'quad-full' },
  { key: 'Soupes', label: 'Soupes', img: '/images/plats/soupe-poulet.jpg', quad: 'quad-full' },
  { key: 'Poulets', label: 'Poulets', img: '/images/plats/poulet-flambe.jpg', quad: 'quad-full' },
  { key: 'Grillades', label: 'Grillades', img: '/images/plats/brochettes-kaya.jpg', quad: 'quad-full' },
  { key: 'Accompagnements', label: 'Accomp.', img: '/images/plats/alloco.jpg', quad: 'quad-full' },
  { key: 'Pizzas', label: 'Pizzas', img: '/images/plats/pizza-gratitude.jpg', quad: 'quad-full' },
  { key: 'Fast-food', label: 'Fast-food', img: '/images/plats/sandwich-1000.jpg', quad: 'quad-full' },
  { key: 'Salades', label: 'Salades', img: '/images/plats/salade-gratitude.jpg', quad: 'quad-full' },
  { key: 'Boissons', label: 'Boissons', img: '/images/plats/jus-bissap.jpg', quad: 'quad-full' }
];

const VALID_MENU_CATS = new Set(CATEGORY_TABS.map(t => t.key));

export default function NotreMenuPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [search, setSearch] = useState('');
  const [filtersReady, setFiltersReady] = useState<boolean>(false);
  const { dishes, settings, openDishSelector } = useCart();

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCat = params.get('cat');
      const savedCat = sessionStorage.getItem('gratitude_menu_cat_v1');
      if (urlCat && VALID_MENU_CATS.has(urlCat)) {
        setSelectedCategory(urlCat);
        sessionStorage.setItem('gratitude_menu_cat_v1', urlCat);
      } else if (savedCat && VALID_MENU_CATS.has(savedCat)) {
        setSelectedCategory(savedCat);
        if (savedCat !== 'Tous') {
          const nextUrl = new URL(window.location.href);
          nextUrl.searchParams.set('cat', savedCat);
          window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}`);
        }
      }
      const savedSearch = sessionStorage.getItem('gratitude_menu_search_v1');
      if (typeof savedSearch === 'string') {
        setSearch(savedSearch);
      }
    } catch {} finally {
      setFiltersReady(true);
    }
  }, []);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    try {
      sessionStorage.setItem('gratitude_menu_cat_v1', cat);
      const nextUrl = new URL(window.location.href);
      if (cat === 'Tous') {
        nextUrl.searchParams.delete('cat');
      } else {
        nextUrl.searchParams.set('cat', cat);
      }
      window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}`);
    } catch {}
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    try {
      sessionStorage.setItem('gratitude_menu_search_v1', value);
    } catch {}
  };

  const phoneList = formatPhoneList(settings.phone, settings.phone_2);

  // La Carte présente l'ensemble des produits proposés par le restaurant,
  // toutes catégories confondues, indépendamment du Menu du Jour.
  const baseList =
    selectedCategory === 'Tous'
      ? dishes
      : dishes.filter(d => d.category === selectedCategory);

  const visibleDishes = baseList.filter(d => matchesDishSearch(d, search));

  return (
    <ClientShell>
      <div className="bg-white/95 rounded-2xl border-2 border-[#e6d5c3] shadow-lg p-2.5 sm:p-6 space-y-2.5 sm:space-y-4 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2 sm:pb-3">
          <div>
            <h2 className="text-base sm:text-2xl font-extrabold text-[#2b1810]">
              Notre Carte — Tous nos Plats &amp; Spécialités
            </h2>
            <p className="text-[11px] sm:text-sm text-stone-600">
              Pour commander un plat, cliquez dessus ou appelez directement le{' '}
              {phoneList.map((num, idx) => (
                <React.Fragment key={num}>
                  {idx > 0 && ' / '}
                  <a href={toTelHref(num)} className="font-extrabold text-[#881313] underline whitespace-nowrap">
                    {num}
                  </a>
                </React.Fragment>
              ))}.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={e => handleSearchChange(e.target.value)}
              placeholder="Rechercher un plat, pizza, poulet..."
              className="w-full pl-3 pr-8 py-1.5 sm:py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="touch-manipulation absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-stone-200 hover:bg-stone-300 text-stone-700 flex items-center justify-center"
                title="Effacer la recherche"
              >
                <CloseIcon className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_TABS.map(tab => {
            const isActive = filtersReady && selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleSelectCategory(tab.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-b from-[#fef08a] to-[#eab308] border-[#b45309] text-[#2b1810] font-extrabold shadow-sm'
                    : 'bg-[#fdf5e8] border-[#e6d5c3] text-stone-700 hover:border-[#eab308]'
                }`}
              >
                <div className="w-5 h-5 rounded-full overflow-hidden border border-white shadow-sm shrink-0">
                  <div
                    className={`w-full h-full dish-photo ${tab.quad}`}
                    style={{ backgroundImage: `url('${tab.img}')` }}
                  />
                </div>
                <span className="text-[11px] sm:text-xs whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Grille compacte des plats (sans badge Disponible / Non disponible) */}
        {!filtersReady ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3" aria-busy="true">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 sm:h-48 rounded-xl border border-[#e6d5c3] bg-[#fdf5e8]/80 animate-pulse"
              />
            ))}
          </div>
        ) : visibleDishes.length === 0 ? (
          <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
            <p className="font-extrabold text-sm text-[#881313]">
              Aucun plat ne correspond à votre recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                handleSelectCategory('Tous');
                handleSearchChange('');
              }}
              className="px-4 py-2 rounded-xl bg-[#881313] text-white font-extrabold text-xs shadow"
            >
              Afficher toute la carte
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
            {visibleDishes.map(dish => (
              <article
                key={dish.id}
                onClick={() => openDishSelector(dish)}
                className="group min-w-0 cursor-pointer bg-[#fffcf7] rounded-xl border border-[#e6d5c3] hover:border-[#881313] overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col justify-between"
              >
                <div>
                  <div className="h-24 sm:h-28 overflow-hidden relative bg-stone-100">
                    <div
                      className={`w-full h-full dish-photo ${dish.image_quadrant}`}
                      style={{ backgroundImage: `url('${safeCssImageUrl(dish.image_url)}')` }}
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-black/70 text-amber-300 font-bold text-[9px] sm:text-[10px] whitespace-nowrap">
                      {dish.category}
                    </span>
                    {dish.availability_mode === 'daily' && (
                      <span
                        className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full font-extrabold text-[9px] shadow-sm whitespace-nowrap ${
                          dish.is_available_today
                            ? dish.stock_status === 'low'
                              ? 'bg-amber-400 text-[#2b1810]'
                              : 'bg-emerald-600 text-white'
                            : 'bg-stone-800/85 text-stone-200'
                        }`}
                      >
                        {dish.is_available_today
                          ? dish.stock_status === 'low'
                            ? 'Presque fini'
                            : 'Prêt'
                          : 'Non préparé'}
                      </span>
                    )}
                  </div>
                  <div className="p-2 sm:p-2.5 space-y-0.5">
                    <h3 className="font-extrabold text-xs sm:text-sm text-[#2b1810] line-clamp-1">
                      {dish.name}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-stone-600 line-clamp-1">
                      {dish.description}
                    </p>
                    {Array.isArray(dish.options_json) && dish.options_json.length > 0 && (
                      <p className="text-[9px] sm:text-[10px] font-bold text-[#881313] pt-0.5 truncate">
                        Choix : {dish.options_json.join(' • ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-2 sm:p-2.5 pt-1.5 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <span className="font-extrabold text-xs sm:text-sm text-[#991b1b] whitespace-nowrap">
                    {formatCFA(dish.price)}
                  </span>
                  <span className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-[#881313] group-hover:bg-[#16a34a] text-white font-extrabold text-[10px] sm:text-[11px] transition whitespace-nowrap">
                    <PhoneIcon className="w-3 h-3 shrink-0" />
                    <span>+ Commander</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </ClientShell>
  );
}
