import type { Category, CategorySlug, StoreSettings } from '@/types/domain';
import { LOGO_PATH } from '@/data/seedData';
import { STORE_CONFIG } from '@/data/storeConfig';
import type { LegalDocType } from '@/components/store/LegalModal';

interface FooterProps {
  settings: StoreSettings;
  categories: Category[];
  onSelectCategory: (cat: CategorySlug) => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export function Footer({
  settings,
  categories,
  onSelectCategory,
  onOpenLegal,
}: FooterProps) {
  return (
    <footer className="bg-[#181B18] text-[#E3E7E3] mt-12 pb-24 sm:pb-10 border-t-4 border-limeleaf">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Columna 1: Identidad Institucional */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={settings.logoUrl || LOGO_PATH}
              alt={settings.storeName}
              className="w-14 h-14 rounded-full object-cover border-2 border-limeleaf bg-white shrink-0"
            />
            <div>
              <span className="font-display font-extrabold text-white text-base block">
                {settings.storeName}
              </span>
              <span className="text-xs text-limeleaf">
                {settings.cityShort || STORE_CONFIG.cityShort}
              </span>
            </div>
          </div>
          <p className="text-xs text-[#B9C2BA] leading-relaxed">
            Venta minorista y mayorista de alimentos balanceados, granos, sanidad veterinaria e insumos rurales.
          </p>
        </div>

        {/* Columna 2: Rubros del Catálogo */}
        <div className="space-y-2.5 text-xs">
          <h3 className="font-display font-bold text-limeleaf text-sm uppercase tracking-wider">
            Rubros del catálogo
          </h3>
          <ul className="space-y-2">
            {categories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className="text-[#E3E7E3] hover:text-limeleaf transition-colors text-left font-medium"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Columna 3: Horarios y Ubicación (estilo elgalpon.ar) */}
        <div className="space-y-2.5 text-xs">
          <h3 className="font-display font-bold text-limeleaf text-sm uppercase tracking-wider">
            Horarios y ubicación
          </h3>
          <p className="text-white font-semibold">{settings.address}</p>
          <div className="space-y-0.5 text-[#B9C2BA]">
            <p>{settings.businessHoursWeekdays || STORE_CONFIG.businessHoursWeekdays}</p>
            <p>{settings.businessHoursSaturday || STORE_CONFIG.businessHoursSaturday}</p>
            <p className="text-[#8E988F]">
              {settings.businessHoursClosed || STORE_CONFIG.businessHoursClosed}
            </p>
          </div>
          <p className="text-[#B9C2BA]">Retiro directo en mostrador.</p>
          <a
            href={settings.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-limeleaf hover:text-limeleaf-100 font-semibold underline underline-offset-2 pt-1 transition-colors"
          >
            Ver ubicación en Google Maps
          </a>
        </div>

        {/* Columna 4: Información Legal */}
        <div className="space-y-2.5 text-xs">
          <h3 className="font-display font-bold text-limeleaf text-sm uppercase tracking-wider">
            Información legal
          </h3>
          <ul className="space-y-2 text-[#E3E7E3]">
            <li>
              <button
                type="button"
                onClick={() => onOpenLegal('legal')}
                className="hover:text-limeleaf transition-colors text-left font-medium"
              >
                Avisos Legales
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-limeleaf transition-colors text-left font-medium"
              >
                Política de Privacidad
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenLegal('cookies')}
                className="hover:text-limeleaf transition-colors text-left font-medium"
              >
                Política de Cookies
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Sub-footer Copyright y Autoría */}
      <div className="border-t border-[#2C332D] bg-[#121512]">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span className="text-[#B9C2BA] text-center sm:text-left">
            Copyright © {STORE_CONFIG.copyrightYear} {settings.storeName}. Todos los derechos reservados.
          </span>
          <span className="text-[#E3E7E3] text-center sm:text-right">
            Desarrollado por{' '}
            <strong className="text-limeleaf font-semibold">
              {STORE_CONFIG.developerCredit}
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
