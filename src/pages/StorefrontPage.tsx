import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useCatalogStore } from '@/store/catalogStore';
import { Header, type SubfilterSelection } from '@/components/store/Header';
import { HeroSlider } from '@/components/store/HeroSlider';
import { FeaturedMediaBanner } from '@/components/store/FeaturedMediaBanner';
import { CategoryCarousel } from '@/components/store/CategoryCarousel';
import { BrandsNutritionSection } from '@/components/store/BrandsNutritionSection';
import { ProductCarouselSection } from '@/components/store/ProductCarouselSection';
import { BulkAndLooseWaveBanner } from '@/components/store/BulkAndLooseWaveBanner';
import { ServicesSection } from '@/components/store/ServicesSection';
import { AboutSection } from '@/components/store/AboutSection';
import { FloatingWhatsApp } from '@/components/store/FloatingWhatsApp';
import { CatalogFilters } from '@/components/store/CatalogFilters';
import { ProductCard } from '@/components/store/ProductCard';
import { ProductDetailModal } from '@/components/store/ProductDetailModal';
import { QuickOrderModal } from '@/components/store/QuickOrderModal';
import { CartDrawer } from '@/components/store/CartDrawer';
import { MobileBottomNav } from '@/components/store/MobileBottomNav';
import { ContactSection } from '@/components/store/ContactSection';
import { Footer } from '@/components/store/Footer';
import { LegalModal, type LegalDocType } from '@/components/store/LegalModal';
import { CookieBanner } from '@/components/store/CookieBanner';
import { SEED_BRANDS, SEED_CATEGORIES } from '@/data/seedData';
import type {
  AnimalType,
  Brand,
  CategorySlug,
  Product,
  ProductFilters,
} from '@/types/domain';
import {
  getRouteFromHash,
  selectFeaturedShowcaseProducts,
  type StoreRoute,
} from '@/utils/catalog';
import { getAnimalLabel, slugify } from '@/utils/format';

const INITIAL_FILTERS: ProductFilters = {
  search: '',
  category: 'all',
  animalType: 'all',
  brand: 'all',
  format: 'all',
  onlyInStock: false,
  maxPrice: null,
  sortBy: 'featured',
};

export function StorefrontPage() {
  const rawProducts = useCatalogStore((s) => s.products);
  const settings = useCatalogStore((s) => s.settings);

  const products = useMemo(() => rawProducts.filter((p) => p.active), [rawProducts]);
  const categories = SEED_CATEGORIES;
  const brands = useMemo<Brand[]>(() => {
    const known = new Map<string, Brand>(
      SEED_BRANDS.map((b) => [b.name.toLowerCase(), b])
    );
    for (const product of products) {
      const key = product.brand.trim().toLowerCase();
      if (key && !known.has(key)) {
        known.set(key, {
          id: `brand-${slugify(product.brand)}`,
          name: product.brand.trim(),
          slug: slugify(product.brand),
          featured: false,
        });
      }
    }
    return Array.from(known.values());
  }, [products]);

  const [activeRoute, setActiveRoute] = useState<StoreRoute>(() =>
    typeof window !== 'undefined' ? getRouteFromHash(window.location.hash) : 'inicio'
  );
  const [filters, setFilters] = useState<ProductFilters>(INITIAL_FILTERS);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [quickOrderOpen, setQuickOrderOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const lastAddedNotice = useCartStore((s) => s.lastAddedNotice);
  const clearLastAddedNotice = useCartStore((s) => s.clearLastAddedNotice);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const syncWithCatalog = useCartStore((s) => s.syncWithCatalog);

  useEffect(() => {
    syncWithCatalog(rawProducts);
  }, [rawProducts, syncWithCatalog]);

  useEffect(() => {
    if (!lastAddedNotice) return;
    const timer = window.setTimeout(() => {
      clearLastAddedNotice();
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [lastAddedNotice, clearLastAddedNotice]);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncRoute = () => {
      const next = getRouteFromHash(window.location.hash);
      setActiveRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const navigateTo = useCallback((route: StoreRoute) => {
    const targetHash =
      route === 'catalogo'
        ? '#/catalogo'
        : route === 'admin'
        ? '#/admin'
        : '#/inicio';
    setActiveRoute(route);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const publicRoute: 'inicio' | 'catalogo' =
    activeRoute === 'catalogo' ? 'catalogo' : 'inicio';

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (activeRoute !== 'inicio') {
        const targetHash = '#/inicio';
        setActiveRoute('inicio');
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 140);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [activeRoute]
  );

  const updateFilters = (patch: Partial<ProductFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const openCategoryInCatalog = useCallback(
    (category: CategorySlug | 'all') => {
      setFilters({
        ...INITIAL_FILTERS,
        category,
      });
      navigateTo('catalogo');
    },
    [navigateTo]
  );

  const openSubfilterInCatalog = useCallback(
    (selection: SubfilterSelection) => {
      setFilters({
        ...INITIAL_FILTERS,
        category: selection.category ?? 'all',
        animalType: selection.animalType ?? 'all',
        format: selection.format ?? 'all',
      });
      navigateTo('catalogo');
    },
    [navigateTo]
  );

  const openBulkOffersInCatalog = useCallback(() => {
    setFilters({
      ...INITIAL_FILTERS,
      format: 'bulk',
      sortBy: 'featured',
    });
    navigateTo('catalogo');
  }, [navigateTo]);

  const openLooseSaleInCatalog = useCallback(() => {
    setFilters({
      ...INITIAL_FILTERS,
      format: 'loose',
      sortBy: 'featured',
    });
    navigateTo('catalogo');
  }, [navigateTo]);

  const openFullCatalog = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    navigateTo('catalogo');
  }, [navigateTo]);

  const handleSearchChange = useCallback((q: string) => {
    setFilters((prev) => ({ ...prev, search: q }));
  }, []);

  const handleSearchSubmit = useCallback(() => {
    navigateTo('catalogo');
  }, [navigateTo]);

  // Curated Home Slices
  const featuredShowcase = useMemo(
    () => selectFeaturedShowcaseProducts(products, 8),
    [products]
  );

  const spotlightProduct = useMemo(
    () =>
      products.find((p) => p.category === 'granja' && p.featured) ??
      products.find((p) => p.category === 'granja') ??
      products[0],
    [products]
  );

  const prioritize = useCallback((list: Product[]) => {
    return [...list].sort((a, b) => {
      const aStock = Number(a.stockBulkUnits > 0 || (a.supportsLooseSale && a.stockLooseKg > 0));
      const bStock = Number(b.stockBulkUnits > 0 || (b.supportsLooseSale && b.stockLooseKg > 0));
      if (aStock !== bStock) return bStock - aStock;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, []);

  const granjaProducts = useMemo(
    () => prioritize(products.filter((p) => p.category === 'granja')).slice(0, 12),
    [products, prioritize]
  );

  const dogProducts = useMemo(
    () => prioritize(products.filter((p) => p.animalType === 'perros')).slice(0, 12),
    [products, prioritize]
  );

  const catProducts = useMemo(
    () => prioritize(products.filter((p) => p.animalType === 'gatos')).slice(0, 12),
    [products, prioritize]
  );

  const ruralAndPlagasProducts = useMemo(
    () =>
      prioritize(
        products.filter(
          (p) => p.category === 'semillas-jardin' || p.category === 'ferreteria-rural'
        )
      ),
    [products, prioritize]
  );

  const maxCatalogPrice = useMemo(() => {
    let highest = 50000;
    for (const p of products) {
      for (const v of p.variants) {
        if (v.price > highest) highest = v.price;
      }
      if (p.supportsLooseSale && p.loosePricePerKg > highest) {
        highest = p.loosePricePerKg;
      }
    }
    return Math.ceil(highest / 5000) * 5000;
  }, [products]);

  const availableAnimals = useMemo(() => {
    const set = new Set<AnimalType>();
    for (const p of products) {
      if (filters.category === 'all' || p.category === filters.category) {
        set.add(p.animalType);
      }
    }
    return Array.from(set);
  }, [products, filters.category]);

  const filteredProducts = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const matched = products.filter((p) => {
      if (filters.category !== 'all' && p.category !== filters.category) return false;
      if (filters.animalType !== 'all' && p.animalType !== filters.animalType) return false;
      if (filters.brand !== 'all' && p.brand !== filters.brand) return false;

      if (filters.format === 'bulk' && p.variants.length === 0) return false;
      if (filters.format === 'loose' && !p.supportsLooseSale) return false;

      if (
        filters.onlyInStock &&
        p.stockBulkUnits <= 0 &&
        (!p.supportsLooseSale || p.stockLooseKg <= 0)
      ) {
        return false;
      }

      const priceCandidates = [
        ...p.variants.map((v) => v.price),
        ...(p.supportsLooseSale && p.loosePricePerKg > 0 ? [p.loosePricePerKg] : []),
      ];
      const lowestPrice = priceCandidates.length > 0 ? Math.min(...priceCandidates) : 0;
      if (filters.maxPrice !== null && lowestPrice > filters.maxPrice) return false;

      if (tokens.length > 0) {
        const haystack = [
          p.name,
          p.brand,
          p.sku,
          p.description,
          p.animalType,
          getAnimalLabel(p.animalType),
          ...p.tags,
          ...p.variants.map((v) => v.label),
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }

      return true;
    });

    const getPrimaryPrice = (p: Product): number =>
      p.variants[0]?.price ?? p.loosePricePerKg;

    return [...matched].sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return getPrimaryPrice(a) - getPrimaryPrice(b);
        case 'price_desc':
          return getPrimaryPrice(b) - getPrimaryPrice(a);
        case 'name_asc':
          return a.name.localeCompare(b.name, 'es');
        case 'featured':
        default:
          return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      }
    });
  }, [products, filters]);

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-charcoal">
      <Header
        products={products}
        settings={settings}
        activeRoute={publicRoute}
        activeCategory={filters.category}
        searchQuery={filters.search}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onSelectCategory={openCategoryInCatalog}
        onSelectSubfilter={openSubfilterInCatalog}
        onNavigateSection={navigateToSection}
        onOpenQuickOrder={() => setQuickOrderOpen(true)}
        onGoHome={() => navigateTo('inicio')}
        onOpenProduct={(p) => setDetailProduct(p)}
        searchInputRef={searchInputRef}
      />

      <main className="flex-1">
        {activeRoute === 'inicio' ? (
          <>
            {/* 1. Hero Slider Full-Width con Wave Divider (estilo elgalpon.ar) */}
            <HeroSlider
              settings={settings}
              totalProducts={products.length}
              onOpenQuickOrder={() => setQuickOrderOpen(true)}
              onOpenCatalog={openFullCatalog}
            />

            {/* 2. Categorías circulares con acceso directo */}
            <CategoryCarousel onSelectFilter={openSubfilterInCatalog} />

            {/* 3. Banner Multimedia Real del Local + Producto Recomendado */}
            {spotlightProduct && (
              <FeaturedMediaBanner
                featuredProduct={spotlightProduct}
                settings={settings}
                onOpenDetail={(p) => setDetailProduct(p)}
                onExploreGranja={() => openCategoryInCatalog('granja')}
              />
            )}

            {/* 4. Selección de Mostrador / Más Pedidos */}
            <ProductCarouselSection
              id="destacados"
              eyebrow="Selección de mostrador"
              title="Productos más pedidos"
              subtitle="Los más buscados en bolsas cerradas y venta fraccionada por kilo."
              products={featuredShowcase}
              settings={settings}
              onOpenDetail={(p) => setDetailProduct(p)}
              onViewAll={openFullCatalog}
              viewAllLabel={`Explorar los ${products.length} productos`}
            />

            {/* 5. Nuestras Marcas en Nutrición Animal + Acordeón + Carrusel Enercop/Granja */}
            <BrandsNutritionSection
              granjaProducts={granjaProducts}
              settings={settings}
              onOpenDetail={(p) => setDetailProduct(p)}
              onExploreGranja={() => openCategoryInCatalog('granja')}
            />

            {/* 6. Carrusel Alimento para Perros */}
            <ProductCarouselSection
              id="alimento-perros"
              eyebrow="Mascotas · Caninos"
              title="Alimento para perros"
              subtitle="Bolsas cerradas, promos llevando 2 unidades y líneas seleccionadas por etapa."
              products={dogProducts}
              settings={settings}
              onOpenDetail={(p) => setDetailProduct(p)}
              onViewAll={() =>
                openSubfilterInCatalog({ category: 'mascotas', animalType: 'perros' })
              }
              viewAllLabel="Ver todos para perros"
            />

            {/* 7. Banda Temática con Ondas Orgánicas: Bultos y Fraccionado */}
            <BulkAndLooseWaveBanner
              onFilterBulkOffers={openBulkOffersInCatalog}
              onFilterLooseSale={openLooseSaleInCatalog}
            />

            {/* 8. Carrusel Alimento para Gatos */}
            <ProductCarouselSection
              id="alimento-gatos"
              eyebrow="Mascotas · Felinos"
              title="Alimento para gatos"
              subtitle="Presentaciones completas y venta fraccionada para el cuidado diario."
              products={catProducts}
              settings={settings}
              onOpenDetail={(p) => setDetailProduct(p)}
              onViewAll={() =>
                openSubfilterInCatalog({ category: 'mascotas', animalType: 'gatos' })
              }
              viewAllLabel="Ver todos para gatos"
            />

            {/* 9. Carrusel Control de Plagas, Sanidad Veterinaria y Rural */}
            <ProductCarouselSection
              id="plagas-sanidad"
              eyebrow="Campo, hogar y sanidad"
              title="Control de plagas, veterinaria y calzado rural"
              subtitle="Hormiguicidas, raticidas, curabicheras, antiparasitarios y alpargatas La Misionerita."
              products={ruralAndPlagasProducts}
              settings={settings}
              onOpenDetail={(p) => setDetailProduct(p)}
              onViewAll={() => openCategoryInCatalog('ferreteria-rural')}
              viewAllLabel="Ver rural y sanidad"
            />

            {/* Bloque Protagonista de Redirección al Catálogo Completo */}
            <section className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pb-6">
              <div className="rounded-3xl bg-surface border border-border p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-card">
                <div className="text-center sm:text-left space-y-1">
                  <p className="font-display font-extrabold text-lg sm:text-xl text-charcoal">
                    ¿Querés filtrar por precio, marca o formato suelto?
                  </p>
                  <p className="text-xs sm:text-sm text-slate-body">
                    Explorá los{' '}
                    <strong className="font-mono-tabular text-agro">
                      {products.length}
                    </strong>{' '}
                    productos disponibles en nuestro catálogo completo con buscador y filtros avanzados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openFullCatalog}
                  className="btn-touch shrink-0 px-7 py-3 rounded-full bg-terracotta hover:bg-terracotta-700 text-white font-display font-bold text-sm gap-2 shadow-sm"
                >
                  <span>Ver catálogo completo ({products.length})</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* 10. Nuestros Servicios (Retiro en Mostrador + WhatsApp) */}
            <ServicesSection
              settings={settings}
              onOpenQuickOrder={() => setQuickOrderOpen(true)}
            />

            {/* 11. Sobre Nosotros (Historia y Local Real) */}
            <AboutSection settings={settings} />
          </>
        ) : (
          /* Vista Dedicada: Catálogo Completo (#/catalogo) */
          <section
            id="catalogo"
            aria-labelledby="full-catalog-heading"
            className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 sm:pt-7 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <nav
                aria-label="Ruta de navegación"
                className="flex items-center gap-2 text-xs text-slate-body"
              >
                <button
                  type="button"
                  onClick={() => navigateTo('inicio')}
                  className="font-semibold text-charcoal hover:text-agro transition-colors"
                >
                  Inicio
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-agro">Catálogo completo</span>
              </nav>

              <button
                type="button"
                onClick={() => navigateTo('inicio')}
                className="min-h-[40px] px-4 py-1.5 rounded-full border border-border bg-surface hover:bg-white hover:border-agro text-xs font-display font-bold text-charcoal inline-flex items-center gap-1.5 transition-all active:scale-[0.98]"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver al inicio</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-border pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="h-1 w-7 rounded-full bg-agro inline-block" />
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-agro">
                    Inventario completo
                  </span>
                </div>
                <h1
                  id="full-catalog-heading"
                  className="font-display font-extrabold text-xl sm:text-2xl lg:text-3xl text-charcoal"
                >
                  Catálogo completo de productos
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-slate-body font-medium">
                Mostrando{' '}
                <strong className="font-mono-tabular text-charcoal">
                  {filteredProducts.length}
                </strong>{' '}
                de{' '}
                <strong className="font-mono-tabular text-charcoal">
                  {products.length}
                </strong>{' '}
                productos
              </p>
            </div>

            <CatalogFilters
              filters={filters}
              categories={categories}
              brands={brands}
              availableAnimals={availableAnimals}
              maxCatalogPrice={maxCatalogPrice}
              totalResults={filteredProducts.length}
              onChange={updateFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
            />

            {filteredProducts.length === 0 ? (
              <div className="card-surface p-8 sm:p-10 text-center space-y-3">
                <p className="font-display font-bold text-lg text-charcoal">
                  No hay productos que coincidan con estos filtros
                </p>
                <p className="text-sm text-slate-body">
                  Probá limpiando la búsqueda o seleccionando otra categoría.
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                  className="btn-touch px-6 py-2.5 rounded-full bg-agro hover:bg-agro-800 text-white text-sm font-display font-bold transition-colors shadow-sm"
                >
                  Ver todo el catálogo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 xs:gap-3 sm:gap-4 lg:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    settings={settings}
                    onOpenDetail={(p) => setDetailProduct(p)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        <ContactSection settings={settings} />
      </main>

      <Footer
        settings={settings}
        categories={categories}
        onSelectCategory={openCategoryInCatalog}
        onOpenLegal={(doc) => setLegalDoc(doc)}
      />

      <FloatingWhatsApp
        whatsappNumber={settings.whatsappNumber}
        overlayOpen={
          isDrawerOpen ||
          Boolean(detailProduct) ||
          quickOrderOpen ||
          Boolean(legalDoc)
        }
      />

      <MobileBottomNav
        activeRoute={publicRoute}
        onGoHome={() => navigateTo('inicio')}
        onGoCatalog={openFullCatalog}
        onFocusSearch={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => searchInputRef.current?.focus(), 200);
        }}
      />

      <ProductDetailModal
        product={detailProduct}
        settings={settings}
        onClose={() => setDetailProduct(null)}
      />

      <QuickOrderModal
        open={quickOrderOpen}
        settings={settings}
        onClose={() => setQuickOrderOpen(false)}
      />

      <LegalModal
        activeDoc={legalDoc}
        settings={settings}
        onSelectDoc={(doc) => setLegalDoc(doc)}
        onClose={() => setLegalDoc(null)}
      />

      <CookieBanner onOpenCookiePolicy={() => setLegalDoc('cookies')} />

      {lastAddedNotice && (
        <div
          data-cart-toast="true"
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 left-3 right-3 sm:left-6 sm:right-auto z-50 max-w-sm"
        >
          <div className="bg-earth text-white border border-white/15 rounded-xl px-4 py-3 shadow-card-hover flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-forest flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              </span>
              <p className="text-xs font-medium text-white truncate">
                Sumado al pedido: <strong>{lastAddedNotice.text}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={openDrawer}
              className="text-xs font-display font-bold text-wheat hover:text-wheat-100 whitespace-nowrap shrink-0 underline underline-offset-2"
            >
              Ver carrito
            </button>
          </div>
        </div>
      )}

      <CartDrawer settings={settings} />
    </div>
  );
}
