'use client';

import React from 'react';
import ClientShell from '@/components/ClientShell';
import { useCart } from '@/components/CartContext';
import { MapPinIcon, CompassIcon, PhoneIcon, ClockIcon, WhatsAppIcon } from '@/components/Icons';
import { toTelHref } from '@/lib/phone';

export default function ContactPage() {
  const { settings, locations } = useCart();
  const hours = settings.opening_hours || 'Lundi au Dimanche : de 07h00 à 23h00';

  return (
    <ClientShell>
      <div className="space-y-4 sm:space-y-6">
        {/* En-tête de la page Contact */}
        <div className="bg-white/95 rounded-2xl border-2 border-[#e6d5c3] shadow-lg p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <img
              src="/images/logo_gratitude.jpg"
              alt="Logo Restaurant La Gratitude"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[#d99b26] shadow shrink-0"
            />
            <div>
              <h2 className="text-lg sm:text-2xl font-extrabold text-[#2b1810]">
                Nos 2 Restaurants — Contact &amp; Adresses
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Même carte, mêmes prix et mêmes horaires à Zagtouli et à Gounghin (Ouagadougou).
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#fdf5e8] border border-[#dec6a7] text-xs font-bold text-[#2b1810]">
            <ClockIcon className="w-4 h-4 text-[#881313] shrink-0" />
            <span>{hours}</span>
          </div>
        </div>

        {/* Deux cartes : Zagtouli (avec vraie carte Google Maps) & Gounghin (demande de position WhatsApp) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch">
          {locations.map(loc => {
            const askLocationText = `Bonjour La Gratitude (${loc.name}), pouvez-vous m'envoyer la position Google Maps du restaurant ?`;
            const mapEmbedUrl =
              loc.hasMap && loc.lat !== null && loc.lng !== null
                ? `https://maps.google.com/maps?q=${loc.lat},${loc.lng}&hl=fr&z=17&output=embed`
                : null;
            const externalMapUrl =
              loc.hasMap && loc.lat !== null && loc.lng !== null
                ? `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`
                : null;

            return (
              <section
                key={loc.id}
                className="bg-white/95 rounded-2xl border-2 border-[#881313] shadow-lg overflow-hidden flex flex-col"
              >
                <div className="bg-gradient-to-r from-[#7a1212] to-[#991b1b] text-white px-4 sm:px-5 py-3.5 border-b-2 border-[#eab308] flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-base sm:text-lg leading-tight">
                      {loc.label}
                    </h3>
                    <span className="text-xs text-amber-100">
                      {loc.shortAddress}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#eab308] text-[#2b1810] font-extrabold text-[11px] whitespace-nowrap shrink-0">
                    {loc.name}
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-[#fdf5e8] border border-[#dec6a7] text-xs sm:text-sm space-y-1">
                      <strong className="flex items-center gap-1.5 text-[#881313]">
                        <MapPinIcon className="w-4 h-4 shrink-0" />
                        <span>Adresse :</span>
                      </strong>
                      <p className="font-bold text-[#2b1810]">{loc.address}</p>
                      {loc.dms && (
                        <p className="text-[11px] font-mono text-stone-500">
                          GPS : {loc.dms}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={toTelHref(loc.phone)}
                        className="py-2.5 px-3 rounded-xl bg-[#881313] hover:bg-[#680e0e] text-white font-extrabold text-xs sm:text-sm shadow inline-flex items-center justify-center gap-2 whitespace-nowrap transition"
                      >
                        <PhoneIcon className="w-4 h-4 shrink-0" />
                        <span>{loc.phone}</span>
                      </a>
                      <a
                        href={`https://wa.me/${loc.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-xs sm:text-sm shadow inline-flex items-center justify-center gap-2 whitespace-nowrap transition"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>WhatsApp {loc.name}</span>
                      </a>
                    </div>
                  </div>

                  {/* Carte Google Maps si les coordonnées exactes sont connues, sinon bloc propre WhatsApp */}
                  {mapEmbedUrl && externalMapUrl ? (
                    <div className="space-y-2 pt-2">
                      <div className="w-full h-64 sm:h-72 rounded-xl overflow-hidden border border-[#dec6a7] bg-stone-100">
                        <iframe
                          title={`Carte Google Maps — ${loc.label}`}
                          src={mapEmbedUrl}
                          className="w-full h-full border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                      <a
                        href={externalMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-3 rounded-xl bg-[#eab308] hover:brightness-105 text-[#2b1810] font-extrabold text-xs shadow inline-flex items-center justify-center gap-2 transition"
                      >
                        <CompassIcon className="w-4 h-4 shrink-0" />
                        <span>Ouvrir dans Google Maps</span>
                      </a>
                    </div>
                  ) : (
                    <div className="mt-2 p-5 sm:p-6 rounded-xl bg-[#fdf5e8] border-2 border-dashed border-[#dec6a7] text-center space-y-3 flex flex-col items-center justify-center min-h-[260px]">
                      <span className="w-12 h-12 rounded-full bg-amber-100 border border-amber-300 text-[#881313] flex items-center justify-center">
                        <MapPinIcon className="w-6 h-6" />
                      </span>
                      <div className="space-y-1 max-w-xs">
                        <p className="font-extrabold text-sm text-[#2b1810]">
                          Localisation exacte bientôt ajoutée
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          En attendant l’épingle sur la carte, écrivez-nous sur WhatsApp ou appelez-nous pour recevoir la position exacte du restaurant de {loc.name}.
                        </p>
                      </div>
                      <a
                        href={`https://wa.me/${loc.whatsapp}?text=${encodeURIComponent(askLocationText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-xs shadow inline-flex items-center justify-center gap-2 transition"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>Demander la position sur WhatsApp</span>
                      </a>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </ClientShell>
  );
}
