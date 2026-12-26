import { STORE_CONFIG } from '@/data/storeConfig';
import type { StoreSettings } from '@/types/domain';

interface AboutSectionProps {
  settings: StoreSettings;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const storeName = settings.storeName || STORE_CONFIG.storeName;
  const cityShort = settings.cityShort || STORE_CONFIG.cityShort;
  const address = settings.address || STORE_CONFIG.address;

  return (
    <section
      id="nosotros"
      aria-labelledby="about-heading"
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 pb-6"
    >
      <div className="relative rounded-3xl overflow-hidden border border-border shadow-card">
        <img
          src="/imagenes/local-pollitos-granja.jpeg"
          alt={`Interior de ${storeName} en ${cityShort}`}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#071D10]/80 via-[#0A2213]/75 to-[#06180D]/85 backdrop-blur-[2px]"
        />

        <div className="relative z-10 px-6 py-10 sm:px-12 sm:py-14 max-w-3xl mx-auto text-center space-y-5 text-white">
          <div className="space-y-2">
            <span className="text-[11px] font-display font-bold uppercase tracking-[0.16em] text-limeleaf">
              Nuestra historia y compromiso
            </span>
            <h2
              id="about-heading"
              className="font-display font-extrabold text-2xl sm:text-3xl text-white"
            >
              Sobre nosotros
            </h2>
            <span className="block w-12 h-1 rounded-full bg-limeleaf mx-auto" />
          </div>

          <div className="space-y-4 text-xs sm:text-[15px] text-white/90 leading-relaxed">
            <p>
              En <strong className="text-white">{storeName}</strong> acompañamos todos los días a familias, criadores y productores de <strong className="text-white">{cityShort}</strong> y alrededores, acercando soluciones confiables para el cuidado de mascotas y la producción de granja.
            </p>
            <p>
              Contamos con <strong className="text-white">alimentos balanceados para perros, gatos, aves, porcinos y conejos</strong> (línea completa Enercop UAA), además de <strong className="text-white">granos, sanidad veterinaria, control de plagas y calzado rural</strong>. Trabajamos tanto por bolsa cerrada con promociones por cantidad como fraccionado exacto por kilo.
            </p>
            <p>
              Nos encontrás en <strong className="text-limeleaf-100">{address}</strong>, con stock permanente, precios transparentes de mostrador y atención cercana por WhatsApp para ayudarte a resolver cada compra rápido y sin vueltas.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
