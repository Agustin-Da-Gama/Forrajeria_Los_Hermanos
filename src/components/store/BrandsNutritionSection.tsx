import { useState } from 'react';
import { ChevronDown, Award } from 'lucide-react';
import type { Product, StoreSettings } from '@/types/domain';
import { ProductCarouselSection } from '@/components/store/ProductCarouselSection';

interface BrandsNutritionSectionProps {
  granjaProducts: Product[];
  settings: StoreSettings;
  onOpenDetail: (product: Product) => void;
  onExploreGranja: () => void;
}

const BRAND_ACCORDION_ITEMS = [
  {
    id: 'enercop',
    title: 'Unión Agrícola de Avellaneda – Marca Enercop',
    summary:
      'Trabajamos la línea completa Enercop en bolsas de 25 kg para granja y producción: pollos parrilleros (Iniciador, Crecimiento y Terminador), pollas en recría y ponedoras caseras o en jaula. En porcinos contamos con alimentos para cada fase (Lactancia, Lechigador, Crecimiento, Terminador y Concentrado para cerdos), además de alimento peleteado para conejos y soja desactivada.',
  },
  {
    id: 'mascotas',
    title: 'Línea Mascotas: Perros y Gatos (Bultos y Fraccionado)',
    summary:
      'Amplio surtido en marcas líderes y opciones rendidoras para todas las etapas: Dr. Perrot, Pedigree, Whiskas, Gran Campeón, Vagoneta, Tiernitos, Compinches, Maussy, CanClub, Patriota, Jauría y Pachá. Ofrecemos promociones llevando 2 bolsas y venta suelta por kilo en mostrador.',
  },
  {
    id: 'sanidad-plagas',
    title: 'Sanidad Veterinaria, Control de Plagas y Rural',
    summary:
      'Soluciones de confianza para el campo, criadero y hogar: curabicheras Zoetis Mata Bicheiras, antiparasitarios y antibióticos Fiel (Piperazina, Oxitesol), Holliday y Laboratorios Nort, junto con hormiguicidas Myrmec, gel cucarachicida GelTek Saniter, raticidas Ultra Plus y calzado de trabajo La Misionerita.',
  },
];

export function BrandsNutritionSection({
  granjaProducts,
  settings,
  onOpenDetail,
  onExploreGranja,
}: BrandsNutritionSectionProps) {
  const [openId, setOpenId] = useState<string>('enercop');

  return (
    <section
      id="marcas"
      aria-labelledby="brands-nutrition-heading"
      className="bg-surface border-y border-border py-10 sm:py-14"
    >
      <div className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left Institutional Intro */}
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-agro-50 border border-agro/20 text-[11px] font-display font-bold uppercase tracking-wider text-agro">
              <Award className="w-3.5 h-3.5" />
              <span>Respaldo en cada etapa</span>
            </div>
            <h2
              id="brands-nutrition-heading"
              className="font-display font-extrabold text-2xl sm:text-3xl text-charcoal leading-tight"
            >
              Nuestras marcas en nutrición animal y agro
            </h2>
            <p className="text-sm text-slate-body leading-relaxed">
              Soluciones completas y confiables para cada especie, etapa productiva y mascota. Consultá disponibilidad por unidad, promos por cantidad o fraccionado.
            </p>
          </div>

          {/* Right Interactive Accordion (inspired by elgalpon.ar) */}
          <div className="lg:col-span-7 divide-y divide-border border border-border rounded-2xl bg-alabaster overflow-hidden">
            {BRAND_ACCORDION_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface/70 transition-colors"
                  >
                    <span className="font-display font-bold text-sm sm:text-base text-charcoal">
                      {item.title}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-agro shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0 text-xs sm:text-sm text-slate-body leading-relaxed bg-surface/60">
                      {item.summary}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Granja & Balanceados Carousel right beneath */}
      <div className="mt-4">
        <ProductCarouselSection
          id="balanceados-granja"
          eyebrow="Línea Enercop · Bolsas de 25 kg"
          title="Nuestros productos de alimento balanceado y granja"
          subtitle="Aves parrilleras, ponedoras, porcinos, conejos y soja desactivada con stock real de mostrador."
          products={granjaProducts}
          settings={settings}
          onOpenDetail={onOpenDetail}
          onViewAll={onExploreGranja}
          viewAllLabel="Ver toda la línea Granja"
        />
      </div>
    </section>
  );
}
