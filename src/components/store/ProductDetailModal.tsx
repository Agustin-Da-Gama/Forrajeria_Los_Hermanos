import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Product, StoreSettings } from '@/types/domain';
import { useCartStore } from '@/store/cartStore';
import {
  buildWhatsAppProductInquiryLink,
  formatCurrency,
  formatWeight,
  getAnimalLabel,
  getCategoryLabel,
  resolveProductImageUrl,
} from '@/utils/format';

interface ProductDetailModalProps {
  product: Product | null;
  settings: StoreSettings;
  onClose: () => void;
}

export function ProductDetailModal({ product, settings, onClose }: ProductDetailModalProps) {
  const addVariantItem = useCartStore((s) => s.addVariantItem);
  const addLooseItem = useCartStore((s) => s.addLooseItem);

  const [mode, setMode] = useState<'bulk' | 'loose'>('bulk');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [bagQty, setBagQty] = useState<number>(1);
  const [looseUnit, setLooseUnit] = useState<'kg' | 'g'>('kg');
  const [looseInput, setLooseInput] = useState<string>('2');
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  useEffect(() => {
    if (!product) return;
    setSelectedVariantId(product.variants[0]?.id ?? '');
    setBagQty(1);
    setLooseUnit('kg');
    setLooseInput('2');
    setActiveImageIdx(0);
    setMode(
      product.variants.length > 0 && product.stockBulkUnits > 0
        ? 'bulk'
        : product.supportsLooseSale
        ? 'loose'
        : 'bulk'
    );
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const numericInput = Math.max(0, Number(looseInput.replace(',', '.')) || 0);
  const requestedKg =
    looseUnit === 'g'
      ? Math.round((numericInput / 1000) * 100) / 100
      : Math.round(numericInput * 100) / 100;

  const looseSubtotal = Math.round(requestedKg * product.loosePricePerKg);
  const bulkSubtotal = activeVariant ? activeVariant.price * bagQty : 0;

  const isOutOfStock =
    product.stockBulkUnits <= 0 &&
    (!product.supportsLooseSale || product.stockLooseKg <= 0);

  const canAddLoose =
    !isOutOfStock &&
    product.supportsLooseSale &&
    requestedKg >= 0.1 &&
    requestedKg <= product.stockLooseKg;

  const canAddBulk = Boolean(
    !isOutOfStock && activeVariant && product.stockBulkUnits >= bagQty && bagQty >= 1
  );

  const selectedPresentation =
    mode === 'loose'
      ? `Suelto ${formatWeight(requestedKg)}`
      : activeVariant?.label ?? 'Presentación estándar';

  const inquiryUrl = buildWhatsAppProductInquiryLink({
    productName: isOutOfStock
      ? `${product.name} (consulta de reposición)`
      : product.name,
    presentation: selectedPresentation,
    whatsappNumber: settings.whatsappNumber,
  });

  const handleConfirm = () => {
    if (mode === 'loose' && canAddLoose) {
      addLooseItem({ product, weightKg: requestedKg });
      onClose();
    } else if (mode === 'bulk' && canAddBulk && activeVariant) {
      addVariantItem({ product, variant: activeVariant, quantity: bagQty });
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-surface w-[95vw] sm:w-full max-w-3xl lg:max-w-4xl max-h-[90vh] max-h-[90dvh] overflow-y-auto rounded-2xl border border-border shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-surface border-b border-border px-5 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-xs font-mono-tabular text-earth-muted font-semibold uppercase tracking-wide">
              {product.brand} · {product.sku}
            </span>
            <h2
              id="product-modal-title"
              className="font-display font-bold text-lg sm:text-xl text-charcoal truncate"
            >
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha técnica"
            className="btn-touch rounded-lg border border-border hover:bg-alabaster text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Image & Nutritional Specs */}
          <div className="md:col-span-5 space-y-4">
            <div className="bg-alabaster/60 border border-border rounded-lg overflow-hidden">
              {product.images[activeImageIdx] ?? product.images[0] ? (
                <img
                  src={resolveProductImageUrl(product.images[activeImageIdx] ?? product.images[0])}
                  alt={product.name}
                  className={`w-full aspect-square ${
                    product.imageFit === 'cover' ? 'object-cover bg-white' : 'object-contain bg-alabaster/60'
                  }`}
                />
              ) : (
                <div className="w-full aspect-square bg-alabaster p-6 flex flex-col items-center justify-center text-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-earth-muted">
                    {product.brand}
                  </span>
                  <p className="font-display font-bold text-base text-charcoal">
                    {product.name}
                  </p>
                  <p className="text-xs font-mono-tabular text-slate-body">
                    Bolsa {product.bagWeightKg} kg
                  </p>
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {product.images.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-14 h-14 rounded-lg border overflow-hidden shrink-0 bg-white transition-colors ${
                      activeImageIdx === idx
                        ? 'border-earth ring-1 ring-earth'
                        : 'border-border opacity-75 hover:opacity-100'
                    }`}
                    aria-label={`Ver imagen ${idx + 1} de ${product.name}`}
                  >
                    <img
                      src={resolveProductImageUrl(src)}
                      alt=""
                      className="w-full h-full object-contain bg-alabaster/60"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="bg-alabaster border border-border rounded-lg p-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-forest">
                Ficha técnica
              </h3>
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
                <div>
                  <dt className="text-slate-body">Categoría</dt>
                  <dd className="font-medium text-charcoal">
                    {getCategoryLabel(product.category)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-body">Especie</dt>
                  <dd className="font-medium text-charcoal">
                    {getAnimalLabel(product.animalType)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-body">Etapa / Uso</dt>
                  <dd className="font-medium text-charcoal">
                    {product.nutritionalSpecs.lifeStage}
                  </dd>
                </div>
                {product.nutritionalSpecs.proteinPercent !== undefined && (
                  <div>
                    <dt className="text-slate-body">Proteína bruta</dt>
                    <dd className="font-mono-tabular font-semibold text-charcoal">
                      {product.nutritionalSpecs.proteinPercent}%
                    </dd>
                  </div>
                )}
                {product.nutritionalSpecs.fatPercent !== undefined && (
                  <div>
                    <dt className="text-slate-body">Grasas / Extracto etéreo</dt>
                    <dd className="font-mono-tabular font-semibold text-charcoal">
                      {product.nutritionalSpecs.fatPercent}%
                    </dd>
                  </div>
                )}
                {product.nutritionalSpecs.fiberPercent !== undefined && (
                  <div>
                    <dt className="text-slate-body">Fibra cruda máx.</dt>
                    <dd className="font-mono-tabular font-semibold text-charcoal">
                      {product.nutritionalSpecs.fiberPercent}%
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-xs text-slate-body pt-2 border-t border-border">
                <strong className="text-charcoal">Recomendación:</strong>{' '}
                {product.nutritionalSpecs.usageNotes}
              </p>
            </div>
          </div>

          {/* Right: Description & Fractional / Bulk Calculator */}
          <div className="md:col-span-7 flex flex-col gap-4">
            <p className="text-sm text-slate-body leading-relaxed">{product.description}</p>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-alabaster border border-border rounded-lg">
              <button
                type="button"
                onClick={() => setMode('bulk')}
                className={`py-2.5 px-3 rounded-md text-xs sm:text-sm font-display font-semibold transition-colors ${
                  mode === 'bulk'
                    ? 'bg-earth text-white'
                    : 'text-slate-body hover:text-charcoal'
                }`}
              >
                Bolsa cerrada / Bulto
              </button>
              <button
                type="button"
                disabled={!product.supportsLooseSale}
                onClick={() => setMode('loose')}
                className={`py-2.5 px-3 rounded-md text-xs sm:text-sm font-display font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  mode === 'loose'
                    ? 'bg-earth text-white'
                    : 'text-slate-body hover:text-charcoal'
                }`}
              >
                {product.supportsLooseSale ? 'Venta suelta (por kg)' : 'No fraccionable'}
              </button>
            </div>

            {mode === 'bulk' ? (
              <div className="bg-alabaster border border-border rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-charcoal">
                    Elegí la presentación
                  </span>
                  <span className="text-xs font-mono-tabular text-forest font-medium">
                    Stock: {product.stockBulkUnits} u. disponibles
                  </span>
                </div>

                <div className="space-y-2">
                  {product.variants.map((v) => {
                    const selected = activeVariant?.id === v.id;
                    const pricePerKg = v.weightKg >= 1 ? Math.round(v.price / v.weightKg) : null;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`w-full p-3 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors ${
                          selected
                            ? 'bg-surface border-earth ring-1 ring-earth'
                            : 'bg-surface/70 border-border hover:border-earth/40'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-charcoal">
                              {v.label}
                            </span>
                            {v.isBulk && (
                              <span className="px-2 py-0.5 rounded bg-wheat-100 text-earth text-[11px] font-semibold">
                                Precio bulto
                              </span>
                            )}
                          </div>
                          {pricePerKg && (
                            <span className="text-xs font-mono-tabular text-slate-body">
                              {formatCurrency(pricePerKg)} / kg
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          {v.compareAtPrice && (
                            <span className="block text-xs font-mono-tabular text-gray-400 line-through">
                              {formatCurrency(v.compareAtPrice)}
                            </span>
                          )}
                          <span className="font-mono-tabular font-bold text-base text-ink">
                            {formatCurrency(v.price)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label
                    htmlFor="detail-bag-qty"
                    className="text-xs font-medium text-slate-body"
                  >
                    Cantidad de bultos / unidades
                  </label>
                  <div className="inline-flex items-center border border-border rounded-lg bg-surface">
                    <button
                      type="button"
                      aria-label="Restar una unidad"
                      onClick={() => setBagQty((q) => Math.max(1, q - 1))}
                      className="btn-touch px-3 text-charcoal font-bold"
                    >
                      -
                    </button>
                    <input
                      id="detail-bag-qty"
                      type="number"
                      min={1}
                      max={Math.max(1, product.stockBulkUnits)}
                      value={bagQty}
                      onChange={(e) => {
                        const parsed = Math.floor(Number(e.target.value));
                        if (!Number.isFinite(parsed) || parsed < 1) {
                          setBagQty(1);
                        } else {
                          setBagQty(Math.min(Math.max(1, product.stockBulkUnits), parsed));
                        }
                      }}
                      className="w-14 h-10 text-center font-mono-tabular font-semibold text-[16px] sm:text-sm text-charcoal bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Sumar una unidad"
                      onClick={() =>
                        setBagQty((q) => Math.min(Math.max(1, product.stockBulkUnits), q + 1))
                      }
                      className="btn-touch px-3 text-charcoal font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-alabaster border border-border rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-charcoal">
                    Cálculo por peso
                  </span>
                  <span className="text-xs font-mono-tabular text-forest font-semibold">
                    Stock suelto: {formatWeight(product.stockLooseKg)}
                  </span>
                </div>

                {/* Preset Kg Buttons */}
                <div className="flex flex-wrap gap-2">
                  {[0.5, 1, 2, 3, 5, 10].map((kg) => (
                    <button
                      key={kg}
                      type="button"
                      disabled={kg > product.stockLooseKg}
                      onClick={() => {
                        setLooseUnit('kg');
                        setLooseInput(String(kg));
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-mono-tabular font-semibold border transition-colors disabled:opacity-40 ${
                        looseUnit === 'kg' && Number(looseInput) === kg
                          ? 'bg-earth text-white border-earth'
                          : 'bg-surface text-charcoal border-border hover:border-terracotta'
                      }`}
                    >
                      {formatWeight(kg)}
                    </button>
                  ))}
                </div>

                {/* Custom Weight Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="custom-weight-input"
                      className="block text-xs font-medium text-slate-body mb-1"
                    >
                      Otro peso
                    </label>
                    <div className="flex">
                      <input
                        id="custom-weight-input"
                        type="number"
                        min="0.1"
                        step={looseUnit === 'kg' ? '0.25' : '50'}
                        value={looseInput}
                        onChange={(e) => setLooseInput(e.target.value)}
                        className="w-full h-11 px-3 bg-surface border border-border rounded-l-lg font-mono-tabular text-[16px] sm:text-sm text-charcoal focus:outline-none focus:border-terracotta"
                      />
                      <select
                        aria-label="Unidad de peso"
                        value={looseUnit}
                        onChange={(e) => {
                          const next = e.target.value as 'kg' | 'g';
                          if (next === 'g' && looseUnit === 'kg') {
                            setLooseInput(String(Math.round(numericInput * 1000)));
                          } else if (next === 'kg' && looseUnit === 'g') {
                            setLooseInput(String(Math.round((numericInput / 1000) * 100) / 100));
                          }
                          setLooseUnit(next);
                        }}
                        className="h-11 px-3 bg-alabaster border border-l-0 border-border rounded-r-lg font-mono-tabular text-[16px] sm:text-sm font-semibold text-charcoal focus:outline-none"
                      >
                        <option value="kg">kg</option>
                        <option value="g">gramos</option>
                      </select>
                    </div>
                  </div>
                  <div className="bg-surface border border-border rounded-lg p-3 flex flex-col justify-center">
                    <span className="text-[11px] text-slate-body">
                      Tarifa fraccionada ({formatCurrency(product.loosePricePerKg)}/kg)
                    </span>
                    <span className="font-mono-tabular font-bold text-lg text-ink">
                      {formatWeight(requestedKg)} = {formatCurrency(looseSubtotal)}
                    </span>
                  </div>
                </div>

                {requestedKg > product.stockLooseKg && (
                  <p className="text-xs text-semantic-error font-medium">
                    La cantidad supera el stock suelto disponible ({formatWeight(product.stockLooseKg)}).
                  </p>
                )}
              </div>
            )}

            {/* Final CTA Bar */}
            <div className="mt-auto pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-body block">
                  {mode === 'loose'
                    ? `Peso total: ${formatWeight(requestedKg)}`
                    : `Peso total: ${formatWeight((activeVariant?.weightKg ?? 0) * bagQty)}`}
                </span>
                <span className="font-mono-tabular font-bold text-2xl text-charcoal">
                  {formatCurrency(mode === 'loose' ? looseSubtotal : bulkSubtotal)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={inquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-touch px-4 py-3 rounded-lg bg-forest hover:bg-forest-800 text-white font-display font-semibold text-sm transition-colors"
                >
                  {isOutOfStock
                    ? 'Consultar reposición por WhatsApp'
                    : 'Consultar por WhatsApp'}
                </a>
                <button
                  type="button"
                  disabled={isOutOfStock || (mode === 'loose' ? !canAddLoose : !canAddBulk)}
                  onClick={handleConfirm}
                  className="btn-touch px-6 py-3 rounded-lg bg-terracotta hover:bg-terracotta-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-display font-bold text-sm transition-colors shadow-sm"
                >
                  {isOutOfStock ? 'Sin stock' : 'Agregar al pedido'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

