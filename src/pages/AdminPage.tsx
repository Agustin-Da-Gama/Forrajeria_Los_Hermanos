import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  LogOut,
  Package,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Save,
  Search,
  Store,
  X,
} from 'lucide-react';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { ProductEditorModal } from '@/components/admin/ProductEditorModal';
import { SEED_CATEGORIES } from '@/data/seedData';
import { STORE_CONFIG } from '@/data/storeConfig';
import { isFirebaseConfigured, subscribeFirebaseAuth } from '@/lib/firebase';
import {
  applyPercentageAdjustment,
  isLocalDemoAuthAllowed,
  isProductOutOfStock,
  seedLocalDevStateIfEmpty,
  useCatalogStore,
} from '@/store/catalogStore';
import type { CategorySlug, Product } from '@/types/domain';
import { downloadCatalogPdf } from '@/utils/catalogPdf';
import { formatCurrency, resolveProductImageUrl, slugify } from '@/utils/format';
import { compressImageFile } from '@/utils/imageCompression';

interface AdminPageProps {
  onGoToStore: () => void;
}

type AdminTab = 'products' | 'identity';
type ProductFilter = 'all' | CategorySlug | 'out-of-stock';

const FILTER_TABS: { id: ProductFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'mascotas', label: 'Mascotas' },
  { id: 'granja', label: 'Granja' },
  { id: 'semillas-jardin', label: 'Control Plagas' },
  { id: 'ferreteria-rural', label: 'Rural y Varios' },
  { id: 'out-of-stock', label: 'Sin stock' },
];

export function AdminPage({ onGoToStore }: AdminPageProps) {
  const products = useCatalogStore((s) => s.products);
  const settings = useCatalogStore((s) => s.settings);
  const localAdminAuthenticated = useCatalogStore((s) => s.localAdminAuthenticated);
  const localAdminEmail = useCatalogStore((s) => s.localAdminEmail);
  const updateProduct = useCatalogStore((s) => s.updateProduct);
  const toggleProductStock = useCatalogStore((s) => s.toggleProductStock);
  const bulkAdjustPrices = useCatalogStore((s) => s.bulkAdjustPrices);
  const createProduct = useCatalogStore((s) => s.createProduct);
  const deleteProduct = useCatalogStore((s) => s.deleteProduct);
  const uploadProductImageAsset = useCatalogStore((s) => s.uploadProductImageAsset);
  const uploadProductImage = useCatalogStore((s) => s.uploadProductImage);
  const updateLogo = useCatalogStore((s) => s.updateLogo);
  const updateSettings = useCatalogStore((s) => s.updateSettings);
  const resetToDefaults = useCatalogStore((s) => s.resetToDefaults);
  const logoutAdmin = useCatalogStore((s) => s.logoutAdmin);
  const initRealtimeSync = useCatalogStore((s) => s.initRealtimeSync);

  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(null);
  const [firebaseIsAdmin, setFirebaseIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }
    const unsub = subscribeFirebaseAuth((user, isAdmin) => {
      setFirebaseUserEmail(user?.email ?? null);
      setFirebaseIsAdmin(Boolean(user && isAdmin));
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAuthenticated = isFirebaseConfigured
    ? Boolean(firebaseUserEmail && firebaseIsAdmin)
    : isLocalDemoAuthAllowed() && localAdminAuthenticated;
  const currentUserLabel = firebaseUserEmail || localAdminEmail || 'Administrador';

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!isFirebaseConfigured) {
      void seedLocalDevStateIfEmpty();
      return;
    }
    const unsubAdminCatalog = initRealtimeSync(true);
    return () => {
      unsubAdminCatalog();
    };
  }, [isAuthenticated, initRealtimeSync]);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [toast, setToast] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  // Tab 1 filters & editors
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<ProductFilter>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);

  // Inline price drafts keyed by `${productId}::${variantId}` or `${productId}::loose`
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Bulk adjustment controls
  const [bulkScope, setBulkScope] = useState<'all' | 'brand' | 'category'>('brand');
  const [bulkBrand, setBulkBrand] = useState<string>('');
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const [brandFilterActive, setBrandFilterActive] = useState(false);
  const [bulkCategory, setBulkCategory] = useState<CategorySlug>('mascotas');
  const [bulkPercent, setBulkPercent] = useState<string>('10');
  const [applyingBulk, setApplyingBulk] = useState(false);

  const brandComboRef = useRef<HTMLDivElement>(null);
  const brandInputRef = useRef<HTMLInputElement>(null);
  const initializedBulkBrandRef = useRef(false);

  // Tab 2 identity form
  const [pendingLogo, setPendingLogo] = useState<{
    dataUrl: string;
    blob: Blob;
  } | null>(null);
  const [savingLogo, setSavingLogo] = useState(false);

  const [storeName, setStoreName] = useState(settings.storeName);
  const [address, setAddress] = useState(settings.address);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [whatsappDisplay, setWhatsappDisplay] = useState(settings.whatsappDisplay);
  const [weekdaysHours, setWeekdaysHours] = useState(
    settings.businessHoursWeekdays || STORE_CONFIG.businessHoursWeekdays
  );
  const [saturdayHours, setSaturdayHours] = useState(
    settings.businessHoursSaturday || STORE_CONFIG.businessHoursSaturday
  );
  const [closedHours, setClosedHours] = useState(
    settings.businessHoursClosed || STORE_CONFIG.businessHoursClosed
  );
  const [mapsUrl, setMapsUrl] = useState(settings.mapsUrl);
  const [cityShort, setCityShort] = useState(settings.cityShort || STORE_CONFIG.cityShort);
  const [email, setEmail] = useState(settings.email || STORE_CONFIG.email);
  const [instagramHandle, setInstagramHandle] = useState(
    settings.instagramHandle || STORE_CONFIG.instagramHandle
  );
  const [instagramUrl, setInstagramUrl] = useState(
    settings.instagramUrl || STORE_CONFIG.instagramUrl
  );
  const [facebookName, setFacebookName] = useState(
    settings.facebookName || STORE_CONFIG.facebookName
  );
  const [facebookUrl, setFacebookUrl] = useState(
    settings.facebookUrl || STORE_CONFIG.facebookUrl
  );
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setStoreName(settings.storeName);
    setAddress(settings.address);
    setWhatsappNumber(settings.whatsappNumber);
    setWhatsappDisplay(settings.whatsappDisplay);
    setWeekdaysHours(settings.businessHoursWeekdays || STORE_CONFIG.businessHoursWeekdays);
    setSaturdayHours(settings.businessHoursSaturday || STORE_CONFIG.businessHoursSaturday);
    setClosedHours(settings.businessHoursClosed || STORE_CONFIG.businessHoursClosed);
    setMapsUrl(settings.mapsUrl);
    setCityShort(settings.cityShort || STORE_CONFIG.cityShort);
    setEmail(settings.email || STORE_CONFIG.email);
    setInstagramHandle(settings.instagramHandle || STORE_CONFIG.instagramHandle);
    setInstagramUrl(settings.instagramUrl || STORE_CONFIG.instagramUrl);
    setFacebookName(settings.facebookName || STORE_CONFIG.facebookName);
    setFacebookUrl(settings.facebookUrl || STORE_CONFIG.facebookUrl);
  }, [settings]);

  const showToast = (text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  };

  const availableBrands = useMemo(() => {
    const names = Array.from(new Set(products.map((p) => p.brand).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'es')
    );
    return names;
  }, [products]);

  const brandProductCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      const key = product.brand.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const filteredDropdownBrands = useMemo(() => {
    if (!brandFilterActive) return availableBrands;
    const q = bulkBrand.trim().toLowerCase();
    if (!q) return availableBrands;
    return availableBrands.filter((brand) => brand.toLowerCase().includes(q));
  }, [availableBrands, brandFilterActive, bulkBrand]);

  useEffect(() => {
    if (!initializedBulkBrandRef.current && availableBrands.length > 0) {
      initializedBulkBrandRef.current = true;
      setBulkBrand(availableBrands[0]);
    }
  }, [availableBrands]);

  useEffect(() => {
    if (!brandDropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        brandComboRef.current &&
        !brandComboRef.current.contains(event.target as Node)
      ) {
        setBrandDropdownOpen(false);
        setBrandFilterActive(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [brandDropdownOpen]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      const outOfStock = isProductOutOfStock(product);
      if (activeFilter === 'out-of-stock' && !outOfStock) return false;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'out-of-stock' &&
        product.category !== activeFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, activeFilter]);

  const bulkMatches = useMemo(() => {
    const selectedBrand = bulkBrand.trim().toLowerCase();
    return products.filter((product) => {
      if (bulkScope === 'all') return true;
      if (bulkScope === 'brand') {
        if (!selectedBrand) return false;
        return product.brand.trim().toLowerCase() === selectedBrand;
      }
      return product.category === bulkCategory;
    });
  }, [products, bulkScope, bulkBrand, bulkCategory]);

  const parsedBulkPercent = Number(bulkPercent);
  const sampleBulkProduct = bulkMatches[0];
  const sampleVariant = sampleBulkProduct?.variants[0];

  const outOfStockCount = useMemo(
    () => products.filter((p) => isProductOutOfStock(p)).length,
    [products]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-alabaster flex items-center justify-center text-sm text-slate-body">
        Verificando sesión de administrador...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLogin
        onBackToStore={onGoToStore}
        onAuthenticated={() => showToast('Sesión iniciada correctamente')}
      />
    );
  }

  const handleVariantPriceCommit = async (
    product: Product,
    variantId: string,
    rawValue: string
  ) => {
    const key = `${product.id}::${variantId}`;
    const clearDraft = () =>
      setPriceDrafts((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

    const parsed = Math.round(Number(rawValue));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      clearDraft();
      return;
    }

    const currentVariant = product.variants.find((v) => v.id === variantId);
    if (!currentVariant || currentVariant.price === parsed) {
      clearDraft();
      return;
    }

    try {
      await updateProduct(product.id, {
        variants: product.variants.map((v) =>
          v.id === variantId ? { ...v, price: parsed } : v
        ),
      });
      clearDraft();
      showToast('Precio actualizado correctamente');
    } catch {
      clearDraft();
      showToast('No se pudo guardar el precio en la nube', 'error');
    }
  };

  const handleLoosePriceCommit = async (product: Product, rawValue: string) => {
    const key = `${product.id}::loose`;
    const clearDraft = () =>
      setPriceDrafts((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

    const parsed = Math.round(Number(rawValue));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      clearDraft();
      return;
    }

    if (product.loosePricePerKg === parsed) {
      clearDraft();
      return;
    }

    try {
      await updateProduct(product.id, { loosePricePerKg: parsed });
      clearDraft();
      showToast('Precio por kilo actualizado');
    } catch {
      clearDraft();
      showToast('No se pudo guardar el precio por kilo', 'error');
    }
  };

  const handleQuickPhotoChange = async (
    productId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingProductId(productId);
    try {
      const compressed = await compressImageFile(file, { maxDim: 1200, quality: 0.85 });
      await uploadProductImage(productId, compressed.blob, compressed.dataUrl);
      showToast('Foto del producto actualizada');
    } catch {
      showToast('No se pudo subir la imagen', 'error');
    } finally {
      setUploadingProductId(null);
    }
  };

  const handleBulkApply = async () => {
    if (!Number.isFinite(parsedBulkPercent) || parsedBulkPercent === 0) {
      showToast('Ingresá un porcentaje distinto de 0', 'error');
      return;
    }
    if (bulkMatches.length === 0) return;

    setApplyingBulk(true);
    try {
      const updatedCount = await bulkAdjustPrices({
        scope: bulkScope,
        brand: bulkBrand,
        category: bulkCategory,
        percentDelta: parsedBulkPercent,
      });
      setPriceDrafts({});
      showToast(`Precios actualizados en ${updatedCount} productos`);
    } catch {
      showToast('Error al aplicar el ajuste masivo de precios', 'error');
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleDownloadPdf = () => {
    const targetProducts = filteredProducts.length > 0 ? filteredProducts : products;
    downloadCatalogPdf(targetProducts, settings);
    showToast(`PDF descargado (${targetProducts.length} productos)`);
  };

  const handleDownloadFullPdf = () => {
    downloadCatalogPdf(products, settings);
    showToast(`Lista completa en PDF descargada (${products.length} productos)`);
  };

  const handleSelectLogoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxDim: 512,
        quality: 0.88,
        squareCrop: true,
      });
      setPendingLogo({ dataUrl: compressed.dataUrl, blob: compressed.blob });
    } catch {
      showToast('No se pudo procesar la imagen del logo', 'error');
    }
  };

  const handleSaveLogo = async () => {
    if (!pendingLogo) return;
    setSavingLogo(true);
    try {
      await updateLogo(pendingLogo.blob, pendingLogo.dataUrl);
      setPendingLogo(null);
      showToast('Logo actualizado en toda la tienda');
    } catch {
      showToast('No se pudo guardar el logo', 'error');
    } finally {
      setSavingLogo(false);
    }
  };

  const handleSaveIdentitySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const cleanWa = whatsappNumber.replace(/\D/g, '') || STORE_CONFIG.whatsappNumber;
      await updateSettings({
        storeName: storeName.trim() || STORE_CONFIG.storeName,
        address: address.trim() || STORE_CONFIG.address,
        cityShort: cityShort.trim() || STORE_CONFIG.cityShort,
        whatsappNumber: cleanWa,
        whatsappDisplay: whatsappDisplay.trim() || STORE_CONFIG.whatsappDisplay,
        businessHoursWeekdays: weekdaysHours.trim() || STORE_CONFIG.businessHoursWeekdays,
        businessHoursSaturday: saturdayHours.trim() || STORE_CONFIG.businessHoursSaturday,
        businessHoursClosed: closedHours.trim() || STORE_CONFIG.businessHoursClosed,
        businessHours: `${weekdaysHours.trim()} | ${saturdayHours.trim()}`,
        businessHoursCompact: `${weekdaysHours.trim()} · ${saturdayHours.trim()}`,
        businessHoursHero: `${weekdaysHours.trim()} · ${saturdayHours.trim()}`,
        mapsUrl: mapsUrl.trim() || STORE_CONFIG.mapsUrl,
        email: email.trim() || STORE_CONFIG.email,
        instagramHandle: instagramHandle.trim() || STORE_CONFIG.instagramHandle,
        instagramUrl: instagramUrl.trim() || STORE_CONFIG.instagramUrl,
        facebookName: facebookName.trim() || STORE_CONFIG.facebookName,
        facebookUrl: facebookUrl.trim() || STORE_CONFIG.facebookUrl,
        freeShippingThreshold: undefined,
      });
      showToast('Cambios guardados correctamente');
    } catch {
      showToast('No se pudieron guardar los datos del local', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const logoPreviewUrl = pendingLogo?.dataUrl || settings.logoUrl || '/imagenes/logo.jpeg';

  return (
    <div className="min-h-screen bg-alabaster text-charcoal pb-12 overflow-x-hidden">
      {/* Header del Panel Privado */}
      <header className="sticky top-0 z-30 bg-agro text-white border-b border-agro-800 shadow-sm">
        <div className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={resolveProductImageUrl(settings.logoUrl || '/imagenes/logo.jpeg')}
              alt={settings.storeName}
              className="w-10 h-10 rounded-full object-cover border-2 border-limeleaf shrink-0 bg-white"
            />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold truncate">
                {settings.storeName}
              </p>
              <p className="text-[11px] text-agro-100 truncate">
                Panel de Administración · {currentUserLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ver tienda</span>
            </button>
            <button
              type="button"
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-terracotta hover:bg-terracotta-700 text-white text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cerrar sesión</span>
              <span className="sm:hidden">Salir</span>
            </button>
          </div>
        </div>

        {/* Pestañas principales */}
        <div className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 flex gap-2 border-t border-white/15 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'products'
                ? 'border-limeleaf text-limeleaf-100'
                : 'border-transparent text-agro-100/80 hover:text-white'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Gestión de Productos ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('identity')}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'identity'
                ? 'border-limeleaf text-limeleaf-100'
                : 'border-transparent text-agro-100/80 hover:text-white'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>Identidad y Logo</span>
          </button>
        </div>
      </header>

      {/* Notificación flotante */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold shadow-lg ${
            toast.kind === 'error' ? 'bg-[#9E2A2B]' : 'bg-[#1E4D36]'
          }`}
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <main className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 space-y-5">
        {activeTab === 'products' ? (
          <>
            {/* Resumen rápido + Acción Nuevo Producto */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-[#E6DFD5] rounded-2xl p-4">
              <div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#261C15]">
                  Precios, stock y fotografías
                </h1>
                <p className="text-xs text-[#6E6055] mt-0.5">
                  {products.length - outOfStockCount} en stock · {outOfStockCount} sin stock · Los
                  cambios se reflejan al instante en la tienda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C84B11] hover:bg-[#AE3F0D] text-white text-sm font-semibold transition-colors shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" />
                Nuevo producto
              </button>
            </div>

            {/* Herramienta de Aumento Masivo por Porcentaje */}
            <section className="bg-white border border-[#E6DFD5] rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#C84B11]" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[#261C15]">
                  Actualizar precios por marca o rubro
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6E6055] mb-1">
                    Alcance
                  </label>
                  <select
                    value={bulkScope}
                    onChange={(e) =>
                      setBulkScope(e.target.value as 'all' | 'brand' | 'category')
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                  >
                    <option value="brand">Por marca específica</option>
                    <option value="category">Por rubro completo</option>
                    <option value="all">Todo el catálogo</option>
                  </select>
                </div>

                {bulkScope === 'brand' && (
                  <div ref={brandComboRef} className="relative">
                    <label
                      htmlFor="bulk-brand-combobox"
                      className="block text-[11px] font-semibold text-[#6E6055] mb-1"
                    >
                      Marca
                    </label>
                    <div className="relative flex items-center h-10 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] focus-within:border-[#C84B11] focus-within:bg-white transition-colors">
                      <input
                        id="bulk-brand-combobox"
                        ref={brandInputRef}
                        type="text"
                        role="combobox"
                        aria-expanded={brandDropdownOpen}
                        aria-autocomplete="list"
                        autoComplete="off"
                        value={bulkBrand}
                        onFocus={() => {
                          setBrandDropdownOpen(true);
                          setBrandFilterActive(false);
                        }}
                        onChange={(e) => {
                          setBulkBrand(e.target.value);
                          setBrandFilterActive(true);
                          setBrandDropdownOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setBrandDropdownOpen(false);
                            setBrandFilterActive(false);
                          }
                        }}
                        placeholder="Escribir o elegir marca..."
                        className="w-full h-full pl-3 pr-14 bg-transparent text-[16px] sm:text-sm text-[#261C15] placeholder:text-[#9A8D82] focus:outline-none"
                      />
                      <div className="absolute right-1.5 flex items-center gap-0.5">
                        {bulkBrand && (
                          <button
                            type="button"
                            aria-label="Borrar marca seleccionada"
                            onClick={() => {
                              setBulkBrand('');
                              setBrandFilterActive(true);
                              setBrandDropdownOpen(true);
                              brandInputRef.current?.focus();
                            }}
                            className="p-1 rounded-md text-[#8D7F73] hover:text-[#261C15] hover:bg-[#E6DFD5]/60 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={
                            brandDropdownOpen
                              ? 'Cerrar lista de marcas'
                              : 'Abrir lista de marcas'
                          }
                          onClick={() => {
                            setBrandFilterActive(false);
                            setBrandDropdownOpen((prev) => !prev);
                          }}
                          className="p-1 rounded-md text-[#6E6055] hover:text-[#261C15] hover:bg-[#E6DFD5]/60 transition-colors"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              brandDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {brandDropdownOpen && (
                      <ul
                        role="listbox"
                        aria-label="Lista de marcas"
                        className="absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto rounded-xl bg-white border border-[#E6DFD5] shadow-lg z-30 py-1"
                      >
                        {filteredDropdownBrands.length === 0 ? (
                          <li className="px-3 py-2.5 text-xs text-[#6E6055]">
                            No hay marcas que coincidan con "{bulkBrand.trim()}".
                          </li>
                        ) : (
                          filteredDropdownBrands.map((brand) => {
                            const isSelected =
                              brand.toLowerCase() === bulkBrand.trim().toLowerCase();
                            const count =
                              brandProductCounts.get(brand.trim().toLowerCase()) ?? 0;
                            return (
                              <li key={brand} role="option" aria-selected={isSelected}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBulkBrand(brand);
                                    setBrandFilterActive(false);
                                    setBrandDropdownOpen(false);
                                  }}
                                  className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isSelected
                                      ? 'bg-[#FAF8F5] font-semibold text-[#C84B11]'
                                      : 'text-[#261C15] hover:bg-[#FAF8F5]'
                                  }`}
                                >
                                  <span className="truncate">{brand}</span>
                                  <span className="text-[11px] text-[#8D7F73] tabular-nums shrink-0">
                                    {count} prod.
                                  </span>
                                </button>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    )}
                  </div>
                )}

                {bulkScope === 'category' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E6055] mb-1">
                      Rubro
                    </label>
                    <select
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value as CategorySlug)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    >
                      {SEED_CATEGORIES.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-[#6E6055] mb-1">
                    Variación (%)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={bulkPercent}
                    onChange={(e) => setBulkPercent(e.target.value)}
                    placeholder="Ej. 10"
                    className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm font-semibold tabular-nums text-[#261C15]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={applyingBulk || bulkMatches.length === 0}
                    onClick={handleBulkApply}
                    className="w-full h-10 px-4 rounded-lg bg-[#261C15] hover:bg-[#3B2C22] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    {applyingBulk
                      ? 'Aplicando...'
                      : `Aplicar a ${bulkMatches.length} productos`}
                  </button>
                </div>
              </div>

              {sampleBulkProduct && sampleVariant && Number.isFinite(parsedBulkPercent) && parsedBulkPercent !== 0 && (
                <p className="text-xs text-[#6E6055] bg-[#FAF8F5] border border-[#E6DFD5] rounded-lg px-3 py-2">
                  Vista previa ({sampleBulkProduct.name} · {sampleVariant.label}):{' '}
                  <span className="line-through text-[#8D7F73]">
                    {formatCurrency(sampleVariant.price)}
                  </span>{' '}
                  <strong className="text-[#1E4D36] tabular-nums">
                    {formatCurrency(
                      applyPercentageAdjustment(sampleVariant.price, parsedBulkPercent)
                    )}
                  </strong>
                </p>
              )}
            </section>

            {/* Buscador, filtros y exportación PDF */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8D7F73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar producto, marca o SKU..."
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15] placeholder:text-[#9A8D82] focus:outline-none focus:border-[#C84B11]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl bg-[#261C15] hover:bg-[#3A2C22] text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PDF
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        window.confirm(
                          '¿Restaurar todos los precios, fotos y configuraciones iniciales de fábrica?'
                        )
                      ) {
                        try {
                          await resetToDefaults();
                          setPriceDrafts({});
                          showToast('Catálogo inicial restaurado');
                        } catch {
                          showToast('No se pudo restaurar el catálogo inicial', 'error');
                        }
                      }
                    }}
                    className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl bg-white border border-[#E6DFD5] hover:border-[#9E2A2B] text-xs font-semibold text-[#6E6055] hover:text-[#9E2A2B]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        isActive
                          ? 'bg-[#261C15] text-white border-[#261C15]'
                          : 'bg-white text-[#6E6055] border-[#E6DFD5] hover:text-[#261C15]'
                      }`}
                    >
                      {tab.label}
                      {tab.id === 'out-of-stock' ? ` (${outOfStockCount})` : ''}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Lista de Edición Rápida (Mobile-first sin scroll horizontal) */}
            <section className="space-y-3">
              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-[#E6DFD5] rounded-2xl p-8 text-center text-sm text-[#6E6055]">
                  No se encontraron productos con ese filtro.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const outOfStock = isProductOutOfStock(product);
                  const isUploadingPhoto = uploadingProductId === product.id;

                  return (
                    <article
                      key={product.id}
                      className="bg-white border border-[#E6DFD5] rounded-2xl p-3.5 sm:p-4 shadow-sm"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center gap-3.5">
                        {/* Foto + Info principal + Stock */}
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="shrink-0 flex flex-col items-center gap-1.5 w-20">
                            <img
                              src={resolveProductImageUrl(product.images[0] || '/imagenes/logo.jpeg')}
                              alt={product.name}
                              className={`w-20 h-20 rounded-xl ${
                                product.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                              } bg-[#FAF8F5] border border-[#E6DFD5] p-1`}
                            />
                            <label className="w-full inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg bg-[#FAF8F5] hover:bg-[#EFE9DF] border border-[#E6DFD5] text-[10px] font-semibold text-[#261C15] cursor-pointer text-center">
                              <ImagePlus className="w-3 h-3 shrink-0" />
                              <span>{isUploadingPhoto ? '...' : 'Cambiar foto'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleQuickPhotoChange(product.id, e)}
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C84B11]">
                                {product.brand}
                              </span>
                              <span className="text-[11px] text-[#8D7F73]">· {product.sku}</span>
                              {!product.active && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#9E2A2B]/10 text-[#9E2A2B]">
                                  Oculto
                                </span>
                              )}
                            </div>
                            <h3 className="font-display text-sm sm:text-base font-bold text-[#261C15] leading-snug">
                              {product.name}
                            </h3>

                            {/* Switch de Stock y Editar ficha */}
                            <div className="flex flex-wrap items-center gap-2 mt-2.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await toggleProductStock(product.id, outOfStock);
                                    showToast(
                                      outOfStock ? 'Stock activado' : 'Marcado como Sin stock'
                                    );
                                  } catch {
                                    showToast('No se pudo actualizar el stock', 'error');
                                  }
                                }}
                                aria-pressed={!outOfStock}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                                  outOfStock
                                    ? 'bg-[#FAF8F5] text-[#9E2A2B] border-[#9E2A2B]/35'
                                    : 'bg-[#1E4D36] text-white border-[#1E4D36]'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    outOfStock ? 'bg-[#9E2A2B]' : 'bg-[#84CC16]'
                                  }`}
                                />
                                {outOfStock ? 'Sin stock' : 'En stock'}
                              </button>

                              <button
                                type="button"
                                onClick={() => setEditingProduct(product)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6DFD5] hover:border-[#261C15] text-xs font-semibold text-[#261C15]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Editar
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Inputs rápidos de precio por presentación */}
                        <div className="lg:w-[440px] shrink-0 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E6DFD5]">
                          {product.variants.map((variant) => {
                            const draftKey = `${product.id}::${variant.id}`;
                            const draftValue = priceDrafts[draftKey] ?? String(variant.price);

                            return (
                              <div
                                key={variant.id}
                                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5]"
                              >
                                <div className="min-w-0">
                                  <span className="block text-[11px] font-semibold text-[#261C15] truncate">
                                    {variant.label}
                                  </span>
                                  <span className="block text-[10px] text-[#6E6055] tabular-nums">
                                    Actual: {formatCurrency(variant.price)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="text-xs font-semibold text-[#6E6055]">$</span>
                                  <input
                                    type="number"
                                    min="50"
                                    step="50"
                                    aria-label={`Precio de ${product.name} ${variant.label}`}
                                    value={draftValue}
                                    onChange={(e) =>
                                      setPriceDrafts((prev) => ({
                                        ...prev,
                                        [draftKey]: e.target.value,
                                      }))
                                    }
                                    onBlur={() =>
                                      handleVariantPriceCommit(product, variant.id, draftValue)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.currentTarget.blur();
                                      }
                                    }}
                                    className="w-20 xs:w-24 h-9 px-2 rounded-lg bg-white border border-[#D6CEC2] text-[16px] sm:text-sm font-bold tabular-nums text-[#261C15] focus:outline-none focus:border-[#C84B11]"
                                  />
                                </div>
                              </div>
                            );
                          })}

                          {product.supportsLooseSale && (
                            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD5]">
                              <div className="min-w-0">
                                <span className="block text-[11px] font-semibold text-[#261C15] truncate">
                                  Por kg suelto
                                </span>
                                <span className="block text-[10px] text-[#6E6055] tabular-nums">
                                  Actual: {formatCurrency(product.loosePricePerKg)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-xs font-semibold text-[#6E6055]">$</span>
                                <input
                                  type="number"
                                  min="50"
                                  step="50"
                                  aria-label={`Precio por kilo de ${product.name}`}
                                  value={
                                    priceDrafts[`${product.id}::loose`] ??
                                    String(product.loosePricePerKg)
                                  }
                                  onChange={(e) =>
                                    setPriceDrafts((prev) => ({
                                      ...prev,
                                      [`${product.id}::loose`]: e.target.value,
                                    }))
                                  }
                                  onBlur={(e) =>
                                    handleLoosePriceCommit(product, e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="w-20 xs:w-24 h-9 px-2 rounded-lg bg-white border border-[#D6CEC2] text-[16px] sm:text-sm font-bold tabular-nums text-[#261C15] focus:outline-none focus:border-[#C84B11]"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </>
        ) : (
          /* Pestaña 2: Identidad del Perfil y Logo */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Actualización del Logotipo y Respaldo */}
            <section className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#261C15]">
                  Logotipo oficial del local
                </h2>
                <p className="text-xs text-[#6E6055] mt-1">
                  Se actualiza en tiempo real en el encabezado, pie de página y acceso privado.
                </p>
              </div>

              {/* Vista previa doble (Header y Footer) */}
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#0E522B] text-white flex items-center gap-3">
                  <img
                    src={logoPreviewUrl}
                    alt="Vista previa en encabezado"
                    className="w-11 h-11 rounded-full object-cover border border-white/25 bg-white"
                  />
                  <div>
                    <p className="font-display text-sm font-bold">{storeName}</p>
                    <p className="text-[11px] text-white/80">Vista previa en barra superior</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#181B18] text-white flex items-center gap-3">
                  <img
                    src={logoPreviewUrl}
                    alt="Vista previa en pie de página"
                    className="w-12 h-12 rounded-full object-cover border border-white/20 bg-white"
                  />
                  <div>
                    <p className="font-display text-sm font-bold">{storeName}</p>
                    <p className="text-[11px] text-[#84CC16]">Vista previa en pie de página</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#261C15] hover:bg-[#3A2C22] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  Subir nuevo logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleSelectLogoFile}
                    className="hidden"
                  />
                </label>

                {pendingLogo && (
                  <button
                    type="button"
                    disabled={savingLogo}
                    onClick={handleSaveLogo}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C84B11] hover:bg-[#AE3F0D] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {savingLogo ? 'Guardando...' : 'Aplicar logo'}
                  </button>
                )}

                {settings.logoUrl !== '/imagenes/logo.jpeg' && (
                  <button
                    type="button"
                    onClick={async () => {
                      setPendingLogo(null);
                      try {
                        await updateSettings({ logoUrl: '/imagenes/logo.jpeg' });
                        showToast('Logo original restaurado');
                      } catch {
                        showToast('No se pudo restaurar el logo', 'error');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#E6DFD5] text-xs font-semibold text-[#6E6055] hover:text-[#261C15]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Original
                  </button>
                )}
              </div>
              </div>

              {/* Lista de precios completa en PDF */}
              <div className="bg-white border border-[#E6DFD5] rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C84B11]" />
                  <h2 className="font-display text-base font-bold text-[#261C15]">
                    Lista de precios y catálogo (PDF)
                  </h2>
                </div>
                <p className="text-xs text-[#6E6055]">
                  Descargá un documento PDF prolijo y listo para imprimir o compartir por WhatsApp con todos los precios, marcas y stock actualizados ({products.length} productos).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadFullPdf}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-agro hover:bg-agro-800 text-white text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar catálogo en PDF
                  </button>
                </div>
              </div>
            </section>

            {/* Datos Operativos del Comercio */}
            <section className="lg:col-span-7 bg-white border border-[#E6DFD5] rounded-2xl p-5">
              <h2 className="font-display text-lg font-bold text-[#261C15] mb-1">
                Datos operativos y horarios
              </h2>
              <p className="text-xs text-[#6E6055] mb-4">
                Cualquier ajuste en horarios, WhatsApp o dirección impacta directamente en la
                tienda y los enlaces de pedido.
              </p>

              <form onSubmit={handleSaveIdentitySettings} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Nombre del comercio
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Ciudad / Localidad
                    </label>
                    <input
                      type="text"
                      value={cityShort}
                      onChange={(e) => setCityShort(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Dirección del mostrador
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Número WhatsApp (solo dígitos)
                    </label>
                    <input
                      type="text"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="5493755648145"
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm tabular-nums text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Teléfono visible
                    </label>
                    <input
                      type="text"
                      value={whatsappDisplay}
                      onChange={(e) => setWhatsappDisplay(e.target.value)}
                      placeholder="+54 9 3755 64-8145"
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Horario Lunes a Viernes
                    </label>
                    <input
                      type="text"
                      value={weekdaysHours}
                      onChange={(e) => setWeekdaysHours(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Horario Sábados
                    </label>
                    <input
                      type="text"
                      value={saturdayHours}
                      onChange={(e) => setSaturdayHours(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Domingos y feriados
                    </label>
                    <input
                      type="text"
                      value={closedHours}
                      onChange={(e) => setClosedHours(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Enlace Google Maps
                    </label>
                    <input
                      type="url"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Instagram (usuario)
                    </label>
                    <input
                      type="text"
                      value={instagramHandle}
                      onChange={(e) => setInstagramHandle(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Enlace Instagram
                    </label>
                    <input
                      type="url"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Facebook (nombre visible)
                    </label>
                    <input
                      type="text"
                      value={facebookName}
                      onChange={(e) => setFacebookName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#261C15] mb-1">
                      Enlace Facebook
                    </label>
                    <input
                      type="url"
                      value={facebookUrl}
                      onChange={(e) => setFacebookUrl(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-[#FAF8F5] border border-[#E6DFD5] text-[16px] sm:text-sm text-[#261C15]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C84B11] hover:bg-[#AE3F0D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {savingSettings ? 'Guardando...' : 'Guardar datos del local'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>

      {(editingProduct || creatingNew) && (
        <ProductEditorModal
          product={editingProduct}
          onClose={() => {
            setEditingProduct(null);
            setCreatingNew(false);
          }}
          onDelete={async (id) => {
            await deleteProduct(id);
            showToast('Producto eliminado');
          }}
          onSave={async (data) => {
            const targetId =
              data.id || `${slugify(data.name) || 'producto'}-${Date.now().toString(36)}`;
            const resolvedImages = await Promise.all(
              data.imageEntries.map((entry) =>
                entry.blob
                  ? uploadProductImageAsset(targetId, entry.blob, entry.url)
                  : Promise.resolve(entry.url)
              )
            );

            if (data.isNew) {
              await createProduct({
                id: targetId,
                sku: data.sku,
                name: data.name,
                brand: data.brand,
                category: data.category,
                animalType: data.animalType,
                description: data.description,
                tags: [],
                nutritionalSpecs: {
                  lifeStage: 'Uso General',
                  usageNotes: data.description || 'Consultar asesoramiento en mostrador.',
                },
                variants: data.variants,
                supportsLooseSale: data.supportsLooseSale,
                loosePricePerKg: data.loosePricePerKg,
                bagWeightKg: data.bagWeightKg,
                stockBulkUnits: data.stockBulkUnits,
                stockLooseKg: data.stockLooseKg,
                minStockAlert: 2,
                images: resolvedImages,
                imageFit: data.imageFit,
                active: data.active,
                featured: data.featured,
              });
              showToast('Producto creado correctamente');
            } else if (data.id) {
              await updateProduct(data.id, {
                sku: data.sku,
                name: data.name,
                brand: data.brand,
                category: data.category,
                animalType: data.animalType,
                description: data.description,
                variants: data.variants,
                supportsLooseSale: data.supportsLooseSale,
                loosePricePerKg: data.loosePricePerKg,
                bagWeightKg: data.bagWeightKg,
                stockBulkUnits: data.stockBulkUnits,
                stockLooseKg: data.stockLooseKg,
                images: resolvedImages,
                imageFit: data.imageFit,
                featured: data.featured,
                active: data.active,
              });
              showToast('Cambios guardados correctamente');
            }
          }}
        />
      )}
    </div>
  );
}
