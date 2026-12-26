import { ArrowRight, PackageCheck, Scale } from 'lucide-react';

interface BulkAndLooseWaveBannerProps {
  onFilterBulkOffers: () => void;
  onFilterLooseSale: () => void;
}

export function BulkAndLooseWaveBanner({
  onFilterBulkOffers,
  onFilterLooseSale,
}: BulkAndLooseWaveBannerProps) {
  return (
    <section
      aria-labelledby="bulk-loose-wave-heading"
      className="relative bg-agro text-white overflow-hidden my-4"
    >
      {/* Top SVG Wave Divider */}
      <div aria-hidden="true" className="w-full overflow-hidden leading-none pointer-events-none">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="w-full h-8 sm:h-12 fill-alabaster block"
        >
          <path d="M0,0 L1440,0 L1440,38 C1160,72 900,12 640,42 C380,72 160,24 0,48 Z" />
        </svg>
      </div>

      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-block text-[11px] sm:text-xs font-display font-bold uppercase tracking-[0.14em] text-limeleaf-100">
            Flexibilidad real de mostrador
          </span>
          <h2
            id="bulk-loose-wave-heading"
            className="font-display font-extrabold text-2xl sm:text-4xl text-white leading-tight"
          >
            Llevá por bolsa cerrada con promo o fraccionado exacto por kilo
          </h2>
          <p className="text-sm sm:text-base text-agro-100 leading-relaxed max-w-2xl">
            Ya sea que necesites una bolsa de 15 kg, 20 kg o 25 kg con descuento llevando 2 unidades, o prefieras fraccionar desde 500 g o por kilo en mostrador, mantenemos calidad, frescura y precios transparentes todos los días.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onFilterBulkOffers}
              className="btn-touch px-5 py-3 rounded-full bg-limeleaf hover:bg-limeleaf-400 text-agro-900 font-display font-extrabold text-xs sm:text-sm gap-2 shadow-md"
            >
              <PackageCheck className="w-4 h-4 shrink-0" />
              <span>Ver ofertas por bulto</span>
            </button>
            <button
              type="button"
              onClick={onFilterLooseSale}
              className="btn-touch px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white font-display font-bold text-xs sm:text-sm gap-2"
            >
              <Scale className="w-4 h-4 text-limeleaf-100 shrink-0" />
              <span>Explorar venta suelta</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-agro-800/80 border border-white/15 p-4 sm:p-5 space-y-1.5">
            <span className="font-mono-tabular font-extrabold text-2xl sm:text-3xl text-limeleaf block">
              25 kg
            </span>
            <span className="font-display font-bold text-sm text-white block">
              Bultos cerrados
            </span>
            <p className="text-xs text-agro-100 leading-snug">
              Promociones llevando 2 bolsas y precios mayoristas por cantidad.
            </p>
          </div>
          <div className="rounded-2xl bg-agro-800/80 border border-white/15 p-4 sm:p-5 space-y-1.5">
            <span className="font-mono-tabular font-extrabold text-2xl sm:text-3xl text-limeleaf block">
              Desde 0,5 kg
            </span>
            <span className="font-display font-bold text-sm text-white block">
              Pesado al instante
            </span>
            <p className="text-xs text-agro-100 leading-snug">
              Calculá tu precio por kilo o gramos directo en cada ficha de producto.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom SVG Wave Divider */}
      <div aria-hidden="true" className="w-full overflow-hidden leading-none pointer-events-none">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="w-full h-8 sm:h-12 fill-alabaster block"
        >
          <path d="M0,26 C260,72 560,4 860,40 C1120,70 1300,18 1440,34 L1440,72 L0,72 Z" />
        </svg>
      </div>
    </section>
  );
}
