import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ImagePlus, Plus, RotateCw, Trash2, X } from 'lucide-react';
import { SEED_CATEGORIES } from '@/data/seedData';
import type { AnimalType, CategorySlug, Product, ProductVariant } from '@/types/domain';
import { resolveProductImageUrl } from '@/utils/format';
import { compressImageFile, rotateImage90Deg } from '@/utils/imageCompression';

export interface ProductImageDraft {
  url: string;
  blob?: Blob;
}

interface ProductEditorModalProps {
  product: Product | null;
  onClose: () => void;
  onSave: (
    data: {
      isNew: boolean;
      id?: string;
      sku: string;
      name: string;
      brand: string;
      category: CategorySlug;
      animalType: AnimalType;
      description: string;
      variants: ProductVariant[];
      supportsLooseSale: boolean;
      loosePricePerKg: number;
      bagWeightKg: number;
      stockBulkUnits: number;
      stockLooseKg: number;
      featured: boolean;
      active: boolean;
      imageFit: 'contain' | 'cover';
      imageEntries: ProductImageDraft[];
    }
  ) => Promise<void>;
  onDelete?: (productId: string) => Promise<void>;
}

const ANIMAL_OPTIONS: { value: AnimalType; label: string }[] = [
  { value: 'perros', label: 'Perros' },
  { value: 'gatos', label: 'Gatos' },
  { value: 'aves', label: 'Aves / Granja' },
  { value: 'porcinos', label: 'Porcinos' },
  { value: 'conejos', label: 'Conejos' },
  { value: 'equinos', label: 'Equinos' },
  { value: 'bovinos', label: 'Bovinos' },
  { value: 'huerta', label: 'Huerta y Plagas' },
  { value: 'general', label: 'Uso General' },
];

export function ProductEditorModal({
  product,
  onClose,
  onSave,
  onDelete,
}: ProductEditorModalProps) {
  const isNew = !product;

  const [name, setName] = useState(product?.name ?? '');
  const [brand, setBrand] = useState(product?.brand ?? '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [category, setCategory] = useState<CategorySlug>(product?.category ?? 'mascotas');
  const [animalType, setAnimalType] = useState<AnimalType>(product?.animalType ?? 'perros');
  const [description, setDescription] = useState(product?.description ?? '');
  const [imageEntries, setImageEntries] = useState<ProductImageDraft[]>(
    product?.images?.length
      ? product.images.map((url) => ({ url }))
      : []
  );
  const [imageFit, setImageFit] = useState<'contain' | 'cover'>(
    product?.imageFit ?? 'contain'
  );
  const [inStock, setInStock] = useState(
    product ? product.stockBulkUnits > 0 || (product.supportsLooseSale && product.stockLooseKg > 0) : true
  );
  const [stockBulkUnits, setStockBulkUnits] = useState(product?.stockBulkUnits ?? 12);
  const [supportsLooseSale, setSupportsLooseSale] = useState(product?.supportsLooseSale ?? false);
  const [loosePricePerKg, setLoosePricePerKg] = useState(product?.loosePricePerKg ?? 0);
  const [stockLooseKg, setStockLooseKg] = useState(product?.stockLooseKg ?? 25);
  const [bagWeightKg, setBagWeightKg] = useState(product?.bagWeightKg ?? 15);
  const [featured, setFeatured] = useState(Boolean(product?.featured));
  const [active, setActive] = useState(product ? product.active : true);
  const [variants, setVariants] = useState<ProductVariant[]>(
    product?.variants.length
      ? product.variants.map((v) => ({ ...v }))
      : [
          {
            id: `var-${Date.now()}`,
            label: 'Bolsa 15 kg',
            weightKg: 15,
            price: 15000,
            isBulk: true,
          },
        ]
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [rotatingIdx, setRotatingIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const remainingSlots = Math.max(0, 5 - imageEntries.length);
      const selectedFiles = files.slice(0, remainingSlots || 1);
      const compressedList = await Promise.all(
        selectedFiles.map((file) =>
          compressImageFile(file, { maxDim: 1200, quality: 0.85 })
        )
      );
      setImageEntries((prev) => {
        const next = [
          ...prev,
          ...compressedList.map((c) => ({ url: c.dataUrl, blob: c.blob })),
        ];
        return next.slice(0, 5);
      });
    } catch {
      setError('No se pudo procesar la imagen seleccionada.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePromoteImage = (idx: number) => {
    if (idx <= 0 || idx >= imageEntries.length) return;
    setImageEntries((prev) => {
      const picked = prev[idx];
      const rest = prev.filter((_, i) => i !== idx);
      return [picked, ...rest];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setImageEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRotateImage = async (idx: number) => {
    const entry = imageEntries[idx];
    if (!entry || rotatingIdx !== null) return;
    setRotatingIdx(idx);
    setError(null);
    try {
      const source = entry.blob ?? resolveProductImageUrl(entry.url);
      const rotated = await rotateImage90Deg(source, { maxDim: 1200, quality: 0.85 });
      setImageEntries((prev) =>
        prev.map((item, i) =>
          i === idx ? { url: rotated.dataUrl, blob: rotated.blob } : item
        )
      );
    } catch {
      setError('No se pudo rotar la imagen seleccionada.');
    } finally {
      setRotatingIdx(null);
    }
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now()}-${prev.length}`,
        label: 'Presentación',
        weightKg: 1,
        price: 0,
        isBulk: true,
      },
    ]);
  };

  const handleRemoveVariant = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleVariantChange = <K extends keyof ProductVariant>(
    idx: number,
    key: K,
    value: ProductVariant[K]
  ) => {
    setVariants((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item))
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !brand.trim()) {
      setError('El nombre y la marca del producto son obligatorios.');
      return;
    }

    const sanitizedVariants = variants.map((v, idx) => ({
      ...v,
      id: v.id || `var-${Date.now()}-${idx}`,
      label: v.label.trim() || `Presentación ${idx + 1}`,
      weightKg: Math.max(0.05, Number(v.weightKg) || 1),
      price: Math.max(0, Math.round(Number(v.price) || 0)),
    }));

    if (sanitizedVariants.some((v) => v.price <= 0)) {
      setError('Todas las presentaciones deben tener un precio mayor a 0.');
      return;
    }

    if (supportsLooseSale && loosePricePerKg <= 0) {
      setError('Ingresá un precio por kg suelto válido mayor a 0.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        isNew,
        id: product?.id,
        sku: sku.trim() || `FLH-${Date.now().toString().slice(-5)}`,
        name: name.trim(),
        brand: brand.trim(),
        category,
        animalType,
        description: description.trim(),
        variants: sanitizedVariants,
        supportsLooseSale,
        loosePricePerKg: supportsLooseSale ? Math.max(0, Math.round(loosePricePerKg)) : 0,
        bagWeightKg: Math.max(0.1, Number(bagWeightKg) || sanitizedVariants[0].weightKg || 1),
        stockBulkUnits: inStock ? Math.max(1, Math.round(stockBulkUnits) || 10) : 0,
        stockLooseKg: inStock && supportsLooseSale ? Math.max(1, Math.round(stockLooseKg) || 25) : 0,
        featured,
        active,
        imageFit,
        imageEntries:
          imageEntries.length > 0 ? imageEntries : [{ url: '/imagenes/logo.jpeg' }],
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg || 'Ocurrió un error al guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const primaryPreview = imageEntries[0]?.url || '/imagenes/logo.jpeg';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Nuevo producto' : `Editar ${product.name}`}
    >
      <div className="bg-white border border-[#E6DFD5] w-full sm:max-w-2xl max-h-[92vh] max-h-[92dvh] rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E6DFD5] flex items-center justify-between bg-[#FAF8F5] shrink-0">
          <h2 className="font-display text-base sm:text-lg font-bold text-[#261C15]">
            {isNew ? 'Nuevo producto' : 'Editar producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor"
            className="p-2 rounded-lg text-[#6E6055] hover:text-[#261C15] hover:bg-[#E6DFD5]/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-5">
          {/* Imágenes (Galería hasta 5 fotos) y Stock */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5] space-y-3">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <img
                src={resolveProductImageUrl(primaryPreview)}
                alt={name || 'Vista previa'}
                className={`w-24 h-24 rounded-xl ${
                  imageFit === 'cover' ? 'object-cover bg-white' : 'object-contain bg-alabaster/70'
                } border border-[#E6DFD5] p-1 shrink-0`}
              />
              <div className="flex-1 space-y-2.5 w-full">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#261C15] hover:bg-[#3A2C22] text-white text-xs font-semibold cursor-pointer transition-colors">
                    <ImagePlus className="w-4 h-4" />
                    {uploadingPhoto
                      ? 'Procesando...'
                      : imageEntries.length > 0
                      ? `Agregar foto (${imageEntries.length}/5)`
                      : 'Sacar o subir foto'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={imageEntries.length >= 5 || uploadingPhoto}
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setInStock((prev) => !prev)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      inStock
                        ? 'bg-[#1E4D36] text-white border-[#1E4D36]'
                        : 'bg-[#FAF8F5] text-[#6E6055] border-[#D6CEC2]'
                    }`}
                  >
                    {inStock ? 'Estado: En stock' : 'Estado: Sin stock'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setImageFit((prev) => (prev === 'contain' ? 'cover' : 'contain'))
                    }
                    className="px-3 py-2 rounded-lg text-xs font-semibold border bg-white text-[#261C15] border-[#E6DFD5] hover:border-[#261C15] transition-colors"
                  >
                    {imageFit === 'contain' ? 'Encuadre: Completa' : 'Encuadre: Rellenar'}
                  </button>

                  {imageEntries.length > 0 && (
                    <button
                      type="button"
                      disabled={rotatingIdx !== null}
                      onClick={() => handleRotateImage(0)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border bg-white text-[#261C15] border-[#E6DFD5] hover:border-[#C84B11] disabled:opacity-50 transition-colors"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${rotatingIdx === 0 ? 'animate-spin' : ''}`} />
                      {rotatingIdx === 0 ? 'Rotando...' : 'Rotar 90°'}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#6E6055]">
                  Subí fotos directo del celular sin editarlas (hasta 5 fotos): se orientan, comprimen y acomodan solas.
                </p>
              </div>
            </div>

            {imageEntries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6DFD5]">
                {imageEntries.map((entry, idx) => (
                  <div
                    key={`${entry.url.slice(0, 32)}-${idx}`}
                    className={`relative group rounded-lg border bg-white p-1 ${
                      idx === 0 ? 'border-[#C84B11] ring-1 ring-[#C84B11]' : 'border-[#E6DFD5]'
                    }`}
                  >
                    <img
                      src={resolveProductImageUrl(entry.url)}
                      alt={`Foto ${idx + 1}`}
                      className="w-14 h-14 object-contain bg-alabaster/70 rounded"
                    />
                    <div className="mt-1 flex items-center justify-between gap-1">
                      {idx === 0 ? (
                        <span className="text-[9px] font-bold text-[#C84B11] px-0.5">
                          1ra
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePromoteImage(idx)}
                          title="Usar como foto principal"
                          className="text-[9px] font-semibold text-[#261C15] hover:text-[#C84B11] inline-flex items-center gap-0.5 px-0.5"
                        >
                          <ArrowLeft className="w-2.5 h-2.5" />
                          1ra
                        </button>
                      )}
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={rotatingIdx !== null}
                          onClick={() => handleRotateImage(idx)}
                          aria-label={`Rotar foto ${idx + 1} 90 grados`}
                          title="Rotar 90°"
                          className="p-0.5 text-[#261C15] hover:text-[#C84B11] hover:bg-[#FAF8F5] rounded disabled:opacity-40"
                        >
                          <RotateCw className={`w-3 h-3 ${rotatingIdx === idx ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Quitar foto ${idx + 1}`}
                          className="p-0.5 text-[#9E2A2B] hover:bg-[#9E2A2B]/10 rounded"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Datos principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Nombre del producto
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Ej. Dr. Perrot Adultos 15 kg"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Marca / Fabricante
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                required
                placeholder="Ej. Dr. Perrot"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Código / SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Ej. DRP-AD-15"
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Rubro
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategorySlug)}
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
              >
                {SEED_CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Especie / Destino
              </label>
              <select
                value={animalType}
                onChange={(e) => setAnimalType(e.target.value as AnimalType)}
                className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
              >
                {ANIMAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-semibold text-[#261C15] mb-1">
              Descripción comercial
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles breves sobre el producto o modo de uso..."
              className="w-full p-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] focus:outline-none focus:border-[#C84B11] focus:bg-white"
            />
          </div>

          {/* Presentaciones y precios */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#261C15]">
                Presentaciones y precios
              </span>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B11] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar variante
              </button>
            </div>

            <div className="space-y-2">
              {variants.map((variant, idx) => (
                <div
                  key={variant.id || idx}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5]"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <label className="block text-[10px] font-semibold text-[#6E6055] mb-0.5">
                      Etiqueta
                    </label>
                    <input
                      type="text"
                      value={variant.label}
                      onChange={(e) => handleVariantChange(idx, 'label', e.target.value)}
                      placeholder="Bolsa 15 kg"
                      className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-[#6E6055] mb-0.5">
                      Peso (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.05"
                      value={variant.weightKg}
                      onChange={(e) =>
                        handleVariantChange(idx, 'weightKg', Number(e.target.value))
                      }
                      className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <label className="block text-[10px] font-semibold text-[#6E6055] mb-0.5">
                      Precio ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      value={variant.price}
                      onChange={(e) =>
                        handleVariantChange(idx, 'price', Number(e.target.value))
                      }
                      className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm font-semibold tabular-nums text-[#261C15]"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end pt-4">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      disabled={variants.length <= 1}
                      aria-label="Eliminar variante"
                      className="p-1.5 rounded-md text-[#9E2A2B] hover:bg-[#9E2A2B]/10 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Venta por kilo suelto y visibilidad */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5]">
            <label className="flex items-center gap-2 text-sm text-[#261C15] cursor-pointer">
              <input
                type="checkbox"
                checked={supportsLooseSale}
                onChange={(e) => setSupportsLooseSale(e.target.checked)}
                className="w-4 h-4 accent-[#C84B11]"
              />
              Habilitar venta fraccionada por kg
            </label>

            {supportsLooseSale && (
              <div>
                <label className="block text-xs font-semibold text-[#261C15] mb-1">
                  Precio por kg suelto ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={loosePricePerKg}
                  onChange={(e) => setLoosePricePerKg(Number(e.target.value))}
                  className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-sm text-[#261C15] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#C84B11]"
              />
              Mostrar en destacados de inicio
            </label>

            <label className="flex items-center gap-2 text-sm text-[#261C15] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-[#C84B11]"
              />
              Visible en catálogo público
            </label>

            {inStock && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#261C15] mb-1">
                    Bultos disponibles
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={stockBulkUnits}
                    onChange={(e) => setStockBulkUnits(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
                  />
                </div>
                {supportsLooseSale && (
                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Kg sueltos disponibles
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={stockLooseKg}
                      onChange={(e) => setStockLooseKg(Number(e.target.value))}
                      className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#261C15] mb-1">
                Peso base (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={bagWeightKg}
                onChange={(e) => setBagWeightKg(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-md bg-white border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
              />
            </div>
          </div>

          {error && (
            <div className="text-xs sm:text-sm text-[#9E2A2B] bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2 border-t border-[#E6DFD5]">
            {product && onDelete ? (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      setError(null);
                      try {
                        await onDelete(product.id);
                        onClose();
                      } catch {
                        setError('No se pudo eliminar el producto.');
                        setConfirmingDelete(false);
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#9E2A2B] hover:bg-[#7D2021] text-white text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                    Confirmar eliminación
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-2.5 rounded-lg border border-[#E6DFD5] text-xs font-medium text-[#6E6055] hover:text-[#261C15]"
                  >
                    No borrar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#9E2A2B]/30 text-[#9E2A2B] hover:bg-[#9E2A2B]/10 text-xs font-semibold"
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar producto
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-[#E6DFD5] text-sm font-medium text-[#6E6055] hover:text-[#261C15]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-[#C84B11] hover:bg-[#AE3F0D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {saving ? 'Guardando...' : isNew ? 'Crear producto' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
