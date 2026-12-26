import { useState, useMemo, useEffect } from 'react';
import type { Product, StoreSettings } from '@/types/domain';
import {
  buildWhatsAppProductInquiryLink,
  formatCurrency,
  getAnimalLabel,
  resolveProductImageUrl,
} from '@/utils/format';

interface ProductCardProps {
  product: Product;
  settings?: StoreSettings;
  onOpenDetail: (product: Product) => void;
}

type SelectionMode =
  | { type: 'variant'; variantId: string }
  | { type: 'loose' };

export function ProductCard({ product, settings, onOpenDetail }: ProductCardProps) {
  const defaultSelection: SelectionMode = useMemo(() => {
    if (product.variants.length > 0 && product.stockBulkUnits > 0) {
      return { type: 'variant', variantId: product.variants[0].id };
    }
    if (product.supportsLooseSale && product.stockLooseKg > 0) {
      return { type: 'loose' };
    }
    if (product.variants.length > 0) {
      return { type: 'variant', variantId: product.variants[0].id };
    }
    return { type: 'loose' };
  }, [product]);

  const [selection, setSelection] = useState<SelectionMode>(defaultSelection);

  useEffect(() => {
    setSelection((prev) => {
      if (prev.type === 'loose') {
        return product.supportsLooseSale ? prev : defaultSelection;
      }
      const exists = product.variants.some((v) => v.id === prev.variantId);
      return exists ? prev : defaultSelection;
    });
  }, [product, defaultSelection]);

  const activeVariant =
    selection.type === 'variant'
      ? product.variants.find((v) => v.id === selection.variantId) ?? product.variants[0]
      : null;

  const unitPrice =
    selection.type === 'loose'
      ? product.loosePricePerKg
      : activeVariant?.price ?? 0;

  const comparePrice =
    selection.type === 'variant' && activeVariant?.compareAtPrice
      ? activeVariant.compareAtPrice
      : undefined;

  const unitPricePerKg =
    selection.type === 'loose'
      ? product.loosePricePerKg
      : activeVariant && activeVariant.weightKg >= 1
      ? Math.round(activeVariant.price / activeVariant.weightKg)
      : null;

  const isLowStock =
    product.stockBulkUnits > 0 && product.stockBulkUnits <= product.minStockAlert;
  const isOutOfStock =
    product.stockBulkUnits <= 0 &&
    (!product.supportsLooseSale || product.stockLooseKg <= 0);
  const replenishmentUrl = buildWhatsAppProductInquiryLink({
    productName: `${product.name} (consulta de reposición)`,
    presentation:
      selection.type === 'loose'
        ? 'Por kg suelto'
        : activeVariant?.label ?? 'Presentación estándar',
    whatsappNumber: settings?.whatsappNumber,
  });

  return (
    <article className="card-interactive flex flex-col overflow-hidden group w-full">
      {/* Image Container — clickable to open product modal and choose quantity */}
      <div className="relative bg-white border-b border-border overflow-hidden p-2.5 sm:p-3">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="w-full block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-lg overflow-hidden cursor-pointer"
          aria-label={`Ver detalle y elegir cantidad de ${product.name}`}
        >
          {product.images[0] ? (
            <img
              src={resolveProductImageUrl(product.images[0])}
              alt={product.name}
              loading="lazy"
              className={`w-full aspect-square ${
                product.imageFit === 'cover'
                  ? 'object-cover bg-white'
                  : 'object-contain bg-alabaster/70 rounded-lg'
              } transition-transform duration-200 card-image-zoom`}
            />
          ) : (
            <div className="w-full aspect-square bg-alabaster p-4 flex flex-col items-center justify-center text-center gap-1 rounded-lg">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-earth-muted">
                {product.brand}
              </span>
              <p className="font-display font-bold text-sm text-charcoal leading-snug line-clamp-2">
                {product.name}
              </p>
            </div>
          )}
        </button>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-alabaster/95 border border-border text-[10px] sm:text-[11px] font-medium text-earth">
            {getAnimalLabel(product.animalType)}
          </span>
          {comparePrice && comparePrice > unitPrice && (
            <span className="px-2 py-0.5 rounded-md bg-wheat text-earth text-[10px] sm:text-[11px] font-mono-tabular font-bold shadow-sm">
              -{Math.round(((comparePrice - unitPrice) / comparePrice) * 100)}%
            </span>
          )}
        </div>

        {/* Availability Badge */}
        <div className="absolute bottom-2.5 left-2.5 pointer-events-none">
          {isOutOfStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-semantic-error text-white text-[10px] sm:text-[11px] font-medium">
              Sin stock
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-wheat-100 text-wheat-700 border border-wheat/40 text-[10px] sm:text-[11px] font-semibold">
              Últimas {product.stockBulkUnits} u.
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-forest-50 text-forest border border-forest/20 text-[10px] sm:text-[11px] font-semibold">
              En stock
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-2.5 xs:p-3 lg:p-4 flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] xs:text-[11px] font-semibold uppercase tracking-wider text-earth-muted truncate">
            {product.brand}
          </span>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="text-[11px] text-slate-body hover:text-terracotta font-medium shrink-0 transition-colors min-h-[28px] px-1"
          >
            Ficha
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="mt-1 text-left focus:outline-none group/title"
        >
          <h3 className="font-display font-bold text-[12px] xs:text-[13px] lg:text-[15px] leading-snug text-earth group-hover/title:text-terracotta transition-colors line-clamp-2 min-h-[2.2rem] lg:min-h-[2.65rem]">
            {product.name}
          </h3>
        </button>

        {/* Interactive Presentation Pills (preview price per format) */}
        <div className="mt-2 xs:mt-2.5 flex flex-wrap gap-1 xs:gap-1.5" role="group" aria-label="Presentaciones">
          {product.variants.map((variant) => {
            const isSelected =
              selection.type === 'variant' && selection.variantId === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelection({ type: 'variant', variantId: variant.id })}
                className={`px-1.5 xs:px-2 py-1 rounded-md text-[10px] xs:text-[11px] sm:text-xs font-medium border transition-all active:scale-[0.98] ${
                  isSelected
                    ? 'bg-earth text-white border-earth font-semibold'
                    : 'bg-alabaster text-earth border-border hover:border-wheat'
                }`}
              >
                {variant.label}
              </button>
            );
          })}

          {product.supportsLooseSale && (
            <button
              type="button"
              disabled={product.stockLooseKg < 0.5}
              onClick={() => setSelection({ type: 'loose' })}
              className={`px-1.5 xs:px-2 py-1 rounded-md text-[10px] xs:text-[11px] sm:text-xs font-medium border transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
                selection.type === 'loose'
                  ? 'bg-earth text-white border-earth font-semibold'
                  : 'bg-alabaster text-earth border-border hover:border-wheat'
              }`}
            >
              Por kg
            </button>
          )}
        </div>

        {/* Highlighted Price Block Only */}
        <div className="mt-auto pt-2.5 xs:pt-3">
          <div className="pt-2 xs:pt-2.5 border-t border-border">
            {comparePrice && comparePrice > unitPrice && (
              <span className="block text-[11px] xs:text-xs font-mono-tabular text-slate-body/70 line-through">
                {formatCurrency(comparePrice)}
              </span>
            )}
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono-tabular font-bold text-[16px] xs:text-[18px] lg:text-[21px] text-ink leading-none">
                {formatCurrency(unitPrice)}
              </span>
            </div>
            <p className="text-[11px] text-slate-body mt-1 font-mono-tabular truncate">
              {selection.type === 'loose'
                ? 'Precio por kilo'
                : unitPricePerKg
                ? `Por bulto · ${formatCurrency(unitPricePerKg)}/kg`
                : 'Precio por unidad'}
            </p>
            {isOutOfStock && (
              <a
                href={replenishmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 w-full inline-flex items-center justify-center px-2.5 py-2 rounded-lg bg-forest hover:bg-forest-800 text-white text-[11px] font-display font-semibold text-center transition-colors"
              >
                Consultar reposición por WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
