import { ClipboardList, MapPin } from 'lucide-react';
import { STORE_CONFIG } from '@/data/storeConfig';
import type { StoreSettings } from '@/types/domain';
import { WhatsAppIcon } from '@/components/icons/BrandIcons';
import { buildWhatsAppDirectLink } from '@/utils/format';

interface ServicesSectionProps {
  settings: StoreSettings;
  onOpenQuickOrder: () => void;
}

export function ServicesSection({
  settings,
  onOpenQuickOrder,
}: ServicesSectionProps) {
  const address = settings.address || STORE_CONFIG.address;
  const cityShort = settings.cityShort || STORE_CONFIG.cityShort;
  const whatsappNumber = settings.whatsappNumber || STORE_CONFIG.whatsappNumber;

  return (
    <section
      aria-labelledby="services-heading"
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-10 space-y-5"
    >
      <div className="space-y-1">
        <span className="text-[11px] font-display font-bold uppercase tracking-wider text-agro block">
          Atención en mostrador
        </span>
        <h2
          id="services-heading"
          className="font-display font-extrabold text-xl sm:text-2xl text-charcoal"
        >
          Nuestros servicios en {cityShort}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Card 1: Retiro en el Local */}
        <div className="relative rounded-3xl overflow-hidden min-h-[260px] flex flex-col justify-end border border-border shadow-card group">
          <img
            src="/imagenes/local-stock-deposito.jpeg"
            alt={`Stock de bolsas en ${settings.storeName || STORE_CONFIG.storeName} listo para retirar`}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#092916]/95 via-[#092916]/75 to-[#092916]/35"
          />
          <div className="relative z-10 p-6 sm:p-8 space-y-3 text-white">
            <div className="w-11 h-11 rounded-2xl bg-limeleaf text-agro-900 flex items-center justify-center shadow-sm">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
              Retiro rápido en mostrador
            </h3>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-md">
              Armá tu pedido online, envialo por WhatsApp para que lo preparemos y pasá a retirar directo por nuestro local ({address}).
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenQuickOrder}
                className="btn-touch px-5 py-2.5 rounded-full bg-limeleaf hover:bg-limeleaf-400 text-agro-900 font-display font-extrabold text-xs sm:text-sm gap-2 shadow-sm"
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>Armar pedido por lista</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Asesoramiento y Mostrador */}
        <div className="relative rounded-3xl overflow-hidden min-h-[260px] flex flex-col justify-end border border-border shadow-card group">
          <img
            src="/imagenes/local-pollitos-bebederos.jpeg"
            alt="Pollitos, bebederos y asesoramiento en mostrador de Forrajería Los Hermanos"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1D241E]/95 via-[#1D241E]/75 to-[#1D241E]/35"
          />
          <div className="relative z-10 p-6 sm:p-8 space-y-3 text-white">
            <div className="w-11 h-11 rounded-2xl bg-[#25D366] text-[#072C16] flex items-center justify-center shadow-sm">
              <WhatsAppIcon className="w-5 h-5" />
            </div>
            <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
              Asesoramiento y cotización directa
            </h3>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-md">
              ¿Buscás un alimento específico, sanidad veterinaria, pollitos o precios mayoristas por bulto? Consultanos directo y te respondemos en el momento.
            </p>
            <div className="pt-1">
              <a
                href={buildWhatsAppDirectLink(whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch px-5 py-2.5 rounded-full bg-limeleaf hover:bg-limeleaf-400 text-agro-900 font-display font-extrabold text-xs sm:text-sm gap-2 shadow-sm"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>Escribir al WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
