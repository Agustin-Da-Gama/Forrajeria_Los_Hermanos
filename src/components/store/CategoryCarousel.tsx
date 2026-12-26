import {
  Bird,
  Bug,
  Cat,
  Dog,
  Footprints,
  Scale,
  ShieldPlus,
  Sprout,
} from 'lucide-react';
import type { AnimalType, CategorySlug } from '@/types/domain';
import type { SubfilterSelection } from '@/components/store/Header';

interface CategoryCarouselProps {
  onSelectFilter: (selection: SubfilterSelection) => void;
}

interface QuickCategoryItem {
  id: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  selection: SubfilterSelection;
}

const ITEMS: QuickCategoryItem[] = [
  {
    id: 'perros',
    label: 'Perros',
    subtitle: 'Bolsas y promos x2',
    icon: Dog,
    selection: { category: 'mascotas', animalType: 'perros' as AnimalType },
  },
  {
    id: 'gatos',
    label: 'Gatos',
    subtitle: 'Whiskas, Maussy y más',
    icon: Cat,
    selection: { category: 'mascotas', animalType: 'gatos' as AnimalType },
  },
  {
    id: 'aves',
    label: 'Aves y Ponedoras',
    subtitle: 'Línea Enercop 25 kg',
    icon: Bird,
    selection: { category: 'granja', animalType: 'aves' as AnimalType },
  },
  {
    id: 'porcinos-conejos',
    label: 'Cerdos y Conejos',
    subtitle: 'Crecimiento y engorde',
    icon: Sprout,
    selection: { category: 'granja', animalType: 'porcinos' as AnimalType },
  },
  {
    id: 'plagas',
    label: 'Control de Plagas',
    subtitle: 'Hormiguicidas y cebos',
    icon: Bug,
    selection: { category: 'semillas-jardin' as CategorySlug },
  },
  {
    id: 'sanidad',
    label: 'Sanidad Rural',
    subtitle: 'Curabicheras y vacunas',
    icon: ShieldPlus,
    selection: { category: 'ferreteria-rural' as CategorySlug, animalType: 'bovinos' as AnimalType },
  },
  {
    id: 'calzado',
    label: 'Calzado de Campo',
    subtitle: 'La Misionerita',
    icon: Footprints,
    selection: { category: 'ferreteria-rural' as CategorySlug, animalType: 'general' as AnimalType },
  },
  {
    id: 'suelto',
    label: 'Venta Suelta x Kg',
    subtitle: 'Fraccionado exacto',
    icon: Scale,
    selection: { category: 'all', format: 'loose' },
  },
];

export function CategoryCarousel({ onSelectFilter }: CategoryCarouselProps) {
  return (
    <section
      aria-labelledby="categories-strip-heading"
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8"
    >
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <span className="text-[11px] font-display font-bold uppercase tracking-wider text-agro block">
            Explorá por especialidad
          </span>
          <h2
            id="categories-strip-heading"
            className="font-display font-extrabold text-xl sm:text-2xl text-charcoal"
          >
            Categorías
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onSelectFilter({ category: 'all' })}
          className="text-xs font-display font-bold text-agro hover:text-agro-800 underline underline-offset-4"
        >
          Ver todo el catálogo
        </button>
      </div>

      <div className="flex sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-2 sm:pb-0 snap-x">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectFilter(item.selection)}
              className="snap-start shrink-0 w-[124px] sm:w-auto bg-surface hover:bg-limeleaf-100/40 border border-border hover:border-agro/40 rounded-2xl p-3.5 flex flex-col items-center text-center gap-2.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.98] group"
            >
              <span className="w-14 h-14 rounded-full bg-alabaster group-hover:bg-agro border border-border group-hover:border-agro flex items-center justify-center transition-colors">
                <Icon className="w-6 h-6 text-agro group-hover:text-white transition-colors" />
              </span>
              <div className="space-y-0.5">
                <span className="block font-display font-bold text-xs text-charcoal group-hover:text-agro leading-tight">
                  {item.label}
                </span>
                <span className="block text-[10px] text-slate-body leading-tight">
                  {item.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
