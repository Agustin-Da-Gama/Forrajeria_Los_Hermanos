import { useEffect, useState } from 'react';
import { X, Check, SlidersHorizontal } from 'lucide-react';
import type {
  AnimalType,
  Brand,
  Category,
  CategorySlug,
  ProductFilters,
} from '@/types/domain';
import { formatCurrency, getAnimalLabel } from '@/utils/format';

interface CatalogFiltersProps {
  filters: ProductFilters;
  categories: Category[];
  brands: Brand[];
  availableAnimals: AnimalType[];
  maxCatalogPrice: number;
  totalResults: number;
  onChange: (patch: Partial<ProductFilters>) => void;
  onReset: () => void;
}

export function CatalogFilters({
  filters,
  categories,
  brands,
  availableAnimals,
  maxCatalogPrice,
  totalResults,
  onChange,
  onReset,
}: CatalogFiltersProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const secondaryFilterCount =
    Number(filters.animalType !== 'all') +
    Number(filters.brand !== 'all') +
    Number(filters.format !== 'all') +
    Number(filters.onlyInStock) +
    Number(filters.maxPrice !== null) +
    Number(filters.sortBy !== 'featured');

  const hasActiveFilters =
    filters.category !== 'all' ||
    secondaryFilterCount > 0 ||
    filters.search.trim() !== '';

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const facetedControls = (idPrefix: string) => (
    <>
      {/* Animal / Species */}
      <div>
        <label
          htmlFor={`${idPrefix}-animal`}
          className="block text-xs font-medium text-slate-body mb-1"
        >
          Especie o uso
        </label>
        <select
          id={`${idPrefix}-animal`}
          value={filters.animalType}
          onChange={(e) => onChange({ animalType: e.target.value as AnimalType | 'all' })}
          className="w-full h-11 md:h-10 px-3 bg-alabaster border border-border rounded-lg text-[16px] md:text-sm text-charcoal focus:outline-none focus:border-terracotta"
        >
          <option value="all">Todas las especies</option>
          {availableAnimals.map((a) => (
            <option key={a} value={a}>
              {getAnimalLabel(a)}
            </option>
          ))}
        </select>
      </div>

      {/* Brand */}
      <div>
        <label
          htmlFor={`${idPrefix}-brand`}
          className="block text-xs font-medium text-slate-body mb-1"
        >
          Marca
        </label>
        <select
          id={`${idPrefix}-brand`}
          value={filters.brand}
          onChange={(e) => onChange({ brand: e.target.value })}
          className="w-full h-11 md:h-10 px-3 bg-alabaster border border-border rounded-lg text-[16px] md:text-sm text-charcoal focus:outline-none focus:border-terracotta"
        >
          <option value="all">Todas las marcas</option>
          {brands.map((b) => (
            <option key={b.id} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Presentation Format */}
      <div>
        <span className="block text-xs font-medium text-slate-body mb-1">
          Formato de venta
        </span>
        <div className="grid grid-cols-3 bg-alabaster border border-border rounded-lg p-0.5 h-11 md:h-10">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'bulk', label: 'Bolsa' },
              { id: 'loose', label: 'Suelto' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ format: opt.id })}
              className={`text-xs font-medium rounded-md transition-colors tap-feedback ${
                filters.format === opt.id
                  ? 'bg-earth text-white font-semibold'
                  : 'text-slate-body hover:text-charcoal'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Max Price */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label
            htmlFor={`${idPrefix}-price`}
            className="text-xs font-medium text-slate-body"
          >
            Precio máximo
          </label>
          <span className="text-xs font-mono-tabular font-semibold text-terracotta">
            {filters.maxPrice ? formatCurrency(filters.maxPrice) : 'Sin tope'}
          </span>
        </div>
        <input
          id={`${idPrefix}-price`}
          type="range"
          min={3000}
          max={maxCatalogPrice}
          step={1000}
          value={Math.min(maxCatalogPrice, filters.maxPrice ?? maxCatalogPrice)}
          onChange={(e) => {
            const val = Number(e.target.value);
            onChange({ maxPrice: val >= maxCatalogPrice ? null : val });
          }}
          className="w-full h-2 mt-3.5 md:mt-3 accent-terracotta cursor-pointer"
        />
      </div>

      {/* Sort & Stock Toggle */}
      <div className="flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-sort`}
            className="text-xs font-medium text-slate-body"
          >
            Ordenar por
          </label>
          <button
            type="button"
            onClick={() => onChange({ onlyInStock: !filters.onlyInStock })}
            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 md:py-0.5 rounded border transition-colors tap-feedback ${
              filters.onlyInStock
                ? 'bg-forest-50 border-forest/40 text-forest font-semibold'
                : 'bg-alabaster border-border text-slate-body'
            }`}
          >
            {filters.onlyInStock && <Check className="w-3 h-3" />}
            En stock
          </button>
        </div>
        <select
          id={`${idPrefix}-sort`}
          value={filters.sortBy}
          onChange={(e) =>
            onChange({ sortBy: e.target.value as ProductFilters['sortBy'] })
          }
          className="w-full h-11 md:h-10 px-3 bg-alabaster border border-border rounded-lg text-[16px] md:text-sm text-charcoal focus:outline-none focus:border-terracotta"
        >
          <option value="featured">Destacados</option>
          <option value="price_asc">Menor precio</option>
          <option value="price_desc">Mayor precio</option>
          <option value="name_asc">Nombre A-Z</option>
        </select>
      </div>
    </>
  );

  return (
    <>
      <div className="bg-surface border border-border rounded-xl p-3.5 sm:p-5 shadow-card space-y-3 md:space-y-4">
        {/* Category Tabs Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-3">
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 md:pb-0 md:flex-wrap"
            role="tablist"
            aria-label="Categorías"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filters.category === 'all'}
              onClick={() => onChange({ category: 'all' })}
              className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-display font-semibold transition-all active:scale-[0.98] min-h-[40px] whitespace-nowrap shrink-0 ${
                filters.category === 'all'
                  ? 'bg-earth text-white'
                  : 'bg-alabaster text-charcoal hover:border-wheat border border-border'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => {
              const active = filters.category === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() =>
                    onChange({ category: cat.slug as CategorySlug, animalType: 'all' })
                  }
                  className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-display font-semibold transition-all active:scale-[0.98] min-h-[40px] whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-earth text-white'
                      : 'bg-alabaster text-charcoal hover:border-wheat border border-border'
                  }`}
                >
                  {cat.shortName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2 text-xs text-slate-body">
            <div>
              <span className="font-mono-tabular font-bold text-earth">
                {totalResults}
              </span>{' '}
              <span>productos</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-terracotta hover:text-terracotta-700 font-semibold underline underline-offset-2 min-h-[36px] px-1"
              >
                <X className="w-3.5 h-3.5" />
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {/* Mobile Filter Drawer Trigger (< 768px) */}
        <div className="md:hidden pt-2 border-t border-border flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-touch w-full px-4 py-2.5 rounded-xl bg-alabaster hover:bg-white border border-border text-earth font-display font-bold text-xs justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-terracotta" aria-hidden="true" />
              <span>Filtrar y ordenar</span>
            </span>
            {secondaryFilterCount > 0 ? (
              <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-terracotta text-white font-mono-tabular text-[11px] font-bold">
                {secondaryFilterCount}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-body">
                Especie, marca y más
              </span>
            )}
          </button>
        </div>

        {/* Desktop Expanded Faceted Controls Row (>= 768px) */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-border">
          {facetedControls('desktop-filter')}
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet Drawer (< 768px) */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-filters-title"
          className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-black/40 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface w-full max-h-[88vh] max-h-[88dvh] flex flex-col rounded-t-2xl border-t border-border shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-earth text-white flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3
                  id="mobile-filters-title"
                  className="font-display font-bold text-base text-white"
                >
                  Filtrar y ordenar
                </h3>
                <p className="text-xs text-[#E6DFD5]">
                  {totalResults} productos encontrados
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar filtros"
                className="btn-touch rounded-lg border border-white/20 hover:bg-earth-light text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {facetedControls('mobile-filter')}
            </div>

            <div className="sticky bottom-0 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-alabaster border-t border-border flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setDrawerOpen(false);
                }}
                className="btn-touch px-4 py-2.5 rounded-xl border border-border bg-surface text-earth font-display font-semibold text-xs"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-touch flex-1 px-5 py-2.5 rounded-xl bg-terracotta hover:bg-terracotta-700 text-white font-display font-bold text-xs shadow-sm"
              >
                Ver {totalResults} productos
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
