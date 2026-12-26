import { useState, useRef, useEffect, useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { AnimalType, CategorySlug, Product, StoreSettings } from '@/types/domain';
import { LOGO_PATH } from '@/data/seedData';
import { STORE_CONFIG } from '@/data/storeConfig';
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
} from '@/components/icons/BrandIcons';
import { useCartStore, computeCartTotals } from '@/store/cartStore';
import {
  buildWhatsAppDirectLink,
  formatCurrency,
  formatWeight,
  getAnimalLabel,
  resolveProductImageUrl,
} from '@/utils/format';

export interface SubfilterSelection {
  category?: CategorySlug | 'all';
  animalType?: AnimalType | 'all';
  format?: 'all' | 'bulk' | 'loose';
}

interface HeaderProps {
  products: Product[];
  settings: StoreSettings;
  activeRoute: 'inicio' | 'catalogo';
  activeCategory: CategorySlug | 'all';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onSelectCategory: (cat: CategorySlug | 'all') => void;
  onSelectSubfilter?: (selection: SubfilterSelection) => void;
  onNavigateSection?: (sectionId: string) => void;
  onOpenQuickOrder?: () => void;
  onGoHome: () => void;
  onOpenProduct: (product: Product) => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
}

const NAV_CATEGORIES: Array<{ slug: CategorySlug; label: string }> = [
  { slug: 'mascotas', label: 'Mascotas' },
  { slug: 'granja', label: 'Granja y Agro' },
  { slug: 'semillas-jardin', label: 'Control Plagas' },
  { slug: 'ferreteria-rural', label: 'Rural y Sanidad' },
];

interface MegaMenuCategory {
  label: string;
  category: CategorySlug;
  children?: Array<{
    label: string;
    selection: SubfilterSelection;
  }>;
}

const MEGA_MENU_CATEGORIES: MegaMenuCategory[] = [
  {
    label: 'Alimento para Mascotas',
    category: 'mascotas',
    children: [
      { label: 'Perros (Adultos y Cachorros)', selection: { category: 'mascotas', animalType: 'perros' } },
      { label: 'Gatos', selection: { category: 'mascotas', animalType: 'gatos' } },
      { label: 'Venta suelta por kg', selection: { category: 'mascotas', format: 'loose' } },
    ],
  },
  {
    label: 'Alimento Balanceado y Granja',
    category: 'granja',
    children: [
      { label: 'Aves y Ponedoras (Enercop)', selection: { category: 'granja', animalType: 'aves' } },
      { label: 'Porcinos (Lactancia a Engorde)', selection: { category: 'granja', animalType: 'porcinos' } },
      { label: 'Conejos', selection: { category: 'granja', animalType: 'conejos' } },
      { label: 'Equinos y Bovinos', selection: { category: 'granja', animalType: 'equinos' } },
    ],
  },
  {
    label: 'Control de Plagas y Jardín',
    category: 'semillas-jardin',
    children: [
      { label: 'Hormiguicidas (Myrmec)', selection: { category: 'semillas-jardin', animalType: 'huerta' } },
      { label: 'Cucarachicidas y Raticidas', selection: { category: 'semillas-jardin', animalType: 'general' } },
    ],
  },
  {
    label: 'Sanidad Veterinaria y Rural',
    category: 'ferreteria-rural',
    children: [
      { label: 'Curabicheras y Bovinos (Zoetis)', selection: { category: 'ferreteria-rural', animalType: 'bovinos' } },
      { label: 'Antiparasitarios y Antibióticos', selection: { category: 'ferreteria-rural', animalType: 'porcinos' } },
      { label: 'Calzado Rural (La Misionerita)', selection: { category: 'ferreteria-rural', animalType: 'general' } },
    ],
  },
];

export function Header({
  products,
  settings,
  activeRoute,
  activeCategory,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSelectCategory,
  onSelectSubfilter,
  onNavigateSection,
  onOpenQuickOrder,
  onGoHome,
  onOpenProduct,
  searchInputRef,
}: HeaderProps) {
  const [focused, setFocused] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<CategorySlug>('mascotas');
  const containerRef = useRef<HTMLDivElement>(null);
  const megaMenuRef = useRef<HTMLDivElement>(null);
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const totals = useMemo(() => computeCartTotals(items), [items]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
      if (megaMenuRef.current && !megaMenuRef.current.contains(e.target as Node)) {
        setMegaMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setFocused(false);
        setMegaMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return products
      .filter((p) => {
        const haystack = [
          p.name,
          p.brand,
          p.sku,
          p.animalType,
          getAnimalLabel(p.animalType),
          p.description,
          ...p.tags,
          ...p.variants.map((v) => v.label),
        ]
          .join(' ')
          .toLowerCase();
        return tokens.every((t) => haystack.includes(t));
      })
      .slice(0, 6);
  }, [products, searchQuery]);

  const applyCategory = (cat: CategorySlug | 'all') => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    onSelectCategory(cat);
  };

  const applySubfilter = (selection: SubfilterSelection) => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    if (onSelectSubfilter) {
      onSelectSubfilter(selection);
    } else if (selection.category) {
      onSelectCategory(selection.category);
    }
  };

  const goSection = (id: string) => {
    setMobileMenuOpen(false);
    setMegaMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(id);
    } else {
      onGoHome();
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  const activeMegaGroup =
    MEGA_MENU_CATEGORIES.find((m) => m.category === hoveredCat) ?? MEGA_MENU_CATEGORIES[0];

  return (
    <header className="sticky top-0 z-40 shadow-[0_4px_20px_rgba(7,44,22,0.14)]">
      {/* Top Announcement Bar */}
      <div className="bg-[#8B5A2B] text-white text-xs py-1.5 sm:py-2 px-3 xs:px-4 sm:px-6 lg:px-8 border-b border-black/10">
        <div className="max-w-[1520px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-1 lg:gap-4">
          <p className="text-center lg:text-left text-[11px] sm:text-xs font-medium text-white/95 leading-snug">
            <strong className="font-bold">NO todos nuestros productos</strong> están publicados acá.{' '}
            <a
              href={buildWhatsAppDirectLink(settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 font-semibold text-limeleaf-100 hover:text-white transition-colors"
            >
              Contactanos por WhatsApp
            </a>{' '}
            para encontrar lo que buscás.
          </p>

          <div className="hidden lg:flex items-center gap-3 text-[11px] text-white/90 shrink-0">
            <span>
              {settings.address} ·{' '}
              <strong className="text-limeleaf-100 font-semibold">
                Retiro en mostrador
              </strong>
            </span>
            <span className="text-white/30">|</span>
            <div className="flex items-center gap-1.5">
              <a
                href={settings.instagramUrl || STORE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram ${settings.instagramHandle || STORE_CONFIG.instagramHandle}`}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={settings.facebookUrl || STORE_CONFIG.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Facebook ${settings.facebookName || STORE_CONFIG.facebookName}`}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors"
              >
                <FacebookIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={buildWhatsAppDirectLink(settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${settings.whatsappDisplay || STORE_CONFIG.whatsappDisplay}`}
                title={`WhatsApp ${settings.whatsappDisplay || STORE_CONFIG.whatsappDisplay}`}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Agro-Green Navbar (#0E522B) */}
      <div className="bg-agro text-white">
        <div className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 py-2.5 lg:py-3">
          <div
            ref={containerRef}
            className="relative flex flex-wrap lg:grid lg:grid-cols-12 items-center justify-between gap-2 xs:gap-2.5 lg:gap-4"
          >
            {/* Left (Desktop): Mega-menu & Links | Left (Mobile): Hamburger + Brand */}
            <div className="flex items-center gap-1.5 xs:gap-2 lg:col-span-4 min-w-0 flex-1 lg:flex-initial">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                className="lg:hidden btn-touch rounded-xl bg-white/10 hover:bg-white/20 text-white shrink-0"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Mobile / Tablet Brand */}
              <a
                href="#/inicio"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHome();
                }}
                className="lg:hidden flex items-center gap-2 min-w-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-limeleaf"
              >
                <img
                  src={settings.logoUrl || LOGO_PATH}
                  alt={settings.storeName}
                  className="w-9 h-9 xs:w-10 xs:h-10 rounded-full object-cover border-2 border-limeleaf bg-white shadow-sm shrink-0"
                />
                <div className="leading-tight min-w-0">
                  <span className="font-display font-extrabold text-[13px] xs:text-[15px] sm:text-base text-white block tracking-tight truncate">
                    {settings.storeName || STORE_CONFIG.storeName}
                  </span>
                  <span className="text-[10px] xs:text-[11px] font-medium text-agro-100 block truncate">
                    {settings.cityShort || STORE_CONFIG.cityShort}
                  </span>
                </div>
              </a>

              {/* Desktop Navigation Links */}
              <nav
                aria-label="Navegación principal"
                className="hidden lg:flex items-center gap-1"
              >
                {/* Mega Dropdown Trigger */}
                <div
                  ref={megaMenuRef}
                  className="relative"
                  onMouseEnter={() => setMegaMenuOpen(true)}
                  onMouseLeave={() => setMegaMenuOpen(false)}
                >
                  <button
                    type="button"
                    aria-expanded={megaMenuOpen}
                    onClick={() => setMegaMenuOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-display font-semibold transition-colors ${
                      megaMenuOpen || activeRoute === 'catalogo'
                        ? 'bg-white/15 text-limeleaf-100'
                        : 'text-white hover:bg-white/10'
                    }`}
                  >
                    <span>Productos</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        megaMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {megaMenuOpen && (
                    <div className="absolute left-0 top-full pt-2 z-50 w-[520px]">
                      <div className="bg-surface text-charcoal rounded-2xl border border-border shadow-card-hover overflow-hidden grid grid-cols-12">
                        {/* Left Column: Main Categories */}
                        <div className="col-span-6 bg-alabaster border-r border-border py-2">
                          {MEGA_MENU_CATEGORIES.map((group) => {
                            const isActive = hoveredCat === group.category;
                            return (
                              <button
                                key={group.category}
                                type="button"
                                onMouseEnter={() => setHoveredCat(group.category)}
                                onFocus={() => setHoveredCat(group.category)}
                                onClick={() => applyCategory(group.category)}
                                className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-display font-semibold transition-colors ${
                                  isActive
                                    ? 'bg-limeleaf-100 text-agro-900'
                                    : 'text-charcoal hover:bg-white'
                                }`}
                              >
                                <span>{group.label}</span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
                              </button>
                            );
                          })}
                          <div className="mt-1 pt-1.5 px-3 border-t border-border">
                            <button
                              type="button"
                              onClick={() => applyCategory('all')}
                              className="w-full py-2 px-3 rounded-lg bg-agro hover:bg-agro-800 text-white text-xs font-display font-bold text-center transition-colors"
                            >
                              Ver catálogo completo ({products.length})
                            </button>
                          </div>
                        </div>

                        {/* Right Column: Sub-links */}
                        <div className="col-span-6 p-4 flex flex-col justify-between bg-surface">
                          <div className="space-y-1.5">
                            <span className="block text-[10px] font-display font-bold uppercase tracking-wider text-agro">
                              {activeMegaGroup.label}
                            </span>
                            <ul className="space-y-1 pt-1">
                              {activeMegaGroup.children?.map((sub) => (
                                <li key={sub.label}>
                                  <button
                                    type="button"
                                    onClick={() => applySubfilter(sub.selection)}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-charcoal hover:bg-agro-50 hover:text-agro transition-colors"
                                  >
                                    {sub.label}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {onOpenQuickOrder && (
                            <button
                              type="button"
                              onClick={() => {
                                setMegaMenuOpen(false);
                                onOpenQuickOrder();
                              }}
                              className="mt-4 w-full px-3 py-2 rounded-lg border border-terracotta/30 bg-terracotta-50 hover:bg-terracotta hover:text-white text-terracotta text-xs font-display font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              <span>Armar pedido por lista</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => goSection('marcas')}
                  className="px-2.5 py-2 rounded-lg text-sm font-display font-semibold text-white/95 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Marcas
                </button>
                <button
                  type="button"
                  onClick={() => goSection('nosotros')}
                  className="px-2.5 py-2 rounded-lg text-sm font-display font-semibold text-white/95 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Nosotros
                </button>
                {onOpenQuickOrder && (
                  <button
                    type="button"
                    onClick={onOpenQuickOrder}
                    className="px-2.5 py-2 rounded-lg text-sm font-display font-semibold text-limeleaf-100 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    Pedido por lista
                  </button>
                )}
              </nav>
            </div>

            {/* Center (Desktop): Prominent Centered Logo like elgalpon.ar */}
            <div className="hidden lg:flex lg:col-span-4 justify-center">
              <a
                href="#/inicio"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHome();
                }}
                className="inline-flex items-center gap-3 px-2 py-0.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-limeleaf group"
              >
                <img
                  src={settings.logoUrl || LOGO_PATH}
                  alt={settings.storeName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-limeleaf bg-white shadow-md shrink-0 group-hover:scale-105 transition-transform"
                />
                <div className="leading-tight text-left">
                  <span className="font-display font-extrabold text-lg text-white block tracking-tight">
                    {settings.storeName || STORE_CONFIG.storeName}
                  </span>
                  <span className="text-[11px] font-medium text-limeleaf-100 block">
                    {settings.cityShort || STORE_CONFIG.cityShort}
                  </span>
                </div>
              </a>
            </div>

            {/* Mobile Cart Button (Right on row 1) / Desktop Search + Cart */}
            <div className="flex items-center justify-end gap-2 lg:col-span-4">
              {/* Desktop Pill Search */}
              <div className="hidden lg:block flex-1 max-w-[340px] relative">
                <SearchForm
                  id="store-search-desktop"
                  searchInputRef={searchInputRef}
                  searchQuery={searchQuery}
                  onSearchChange={onSearchChange}
                  onSearchSubmit={() => {
                    setFocused(false);
                    onSearchSubmit();
                  }}
                  onFocus={() => setFocused(true)}
                  focused={focused}
                  suggestions={suggestions}
                  onSelectSuggestion={(p) => {
                    setFocused(false);
                    onOpenProduct(p);
                  }}
                />
              </div>

              {/* Cart Button */}
              <button
                type="button"
                onClick={openDrawer}
                aria-label={`Abrir carrito (${totals.itemCount} artículos)`}
                className="btn-touch relative px-3 lg:px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white gap-2 shrink-0"
              >
                <ShoppingBag className="w-5 h-5 text-limeleaf-100 shrink-0" aria-hidden="true" />
                <div className="flex flex-col items-start leading-tight text-left">
                  <span className="hidden xl:block text-[10px] font-mono-tabular font-medium text-agro-100">
                    {totals.itemCount > 0 ? formatWeight(totals.totalWeightKg) : 'Mi Pedido'}
                  </span>
                  <span className="text-xs font-mono-tabular font-bold text-white">
                    {totals.itemCount > 0 ? formatCurrency(totals.subtotal) : '$0'}
                  </span>
                </div>
                <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-limeleaf text-agro-900 text-[11px] font-mono-tabular font-extrabold">
                  {totals.itemCount}
                </span>
              </button>
            </div>

            {/* Mobile Search Row (< lg) */}
            <div className="w-full lg:hidden relative">
              <SearchForm
                id="store-search"
                searchInputRef={searchInputRef}
                searchQuery={searchQuery}
                onSearchChange={onSearchChange}
                onSearchSubmit={() => {
                  setFocused(false);
                  onSearchSubmit();
                }}
                onFocus={() => setFocused(true)}
                focused={focused}
                suggestions={suggestions}
                onSelectSuggestion={(p) => {
                  setFocused(false);
                  onOpenProduct(p);
                }}
              />
            </div>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-agro-900 border-t border-white/10 px-4 py-4 space-y-4">
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => applyCategory('all')}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-limeleaf text-agro-900 font-display font-bold text-sm"
              >
                Ver catálogo completo ({products.length} productos)
              </button>
              {MEGA_MENU_CATEGORIES.map((group) => (
                <button
                  key={group.category}
                  type="button"
                  onClick={() => applyCategory(group.category)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-display font-semibold text-sm flex items-center justify-between"
                >
                  <span>{group.label}</span>
                  <ChevronRight className="w-4 h-4 text-limeleaf" />
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => goSection('marcas')}
                className="px-3 py-2.5 rounded-xl bg-white/5 text-white text-xs font-display font-semibold text-center"
              >
                Marcas y Nutrición
              </button>
              <button
                type="button"
                onClick={() => goSection('nosotros')}
                className="px-3 py-2.5 rounded-xl bg-white/5 text-white text-xs font-display font-semibold text-center"
              >
                Sobre Nosotros
              </button>
              {onOpenQuickOrder && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenQuickOrder();
                  }}
                  className="col-span-2 px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-display font-bold text-center"
                >
                  Armar pedido por lista (WhatsApp)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sub-header Quick Category Strip on Mobile/Tablet (< lg) */}
      <div className="lg:hidden bg-surface border-b border-border px-3 py-2">
        <nav
          aria-label="Accesos por rubro"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => applyCategory('all')}
            className={`px-3 min-h-[34px] rounded-full text-xs font-display font-bold whitespace-nowrap shrink-0 border transition-all active:scale-[0.98] ${
              activeRoute === 'catalogo' && activeCategory === 'all'
                ? 'bg-agro text-white border-agro'
                : 'bg-alabaster text-charcoal border-border'
            }`}
          >
            Todos
          </button>
          {NAV_CATEGORIES.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => applyCategory(item.slug)}
              className={`px-3 min-h-[34px] rounded-full text-xs font-display font-bold whitespace-nowrap shrink-0 border transition-all active:scale-[0.98] ${
                activeRoute === 'catalogo' && activeCategory === item.slug
                  ? 'bg-agro text-white border-agro'
                  : 'bg-alabaster text-charcoal border-border'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

interface SearchFormProps {
  id: string;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onFocus: () => void;
  focused: boolean;
  suggestions: Product[];
  onSelectSuggestion: (p: Product) => void;
}

function SearchForm({
  id,
  searchInputRef,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onFocus,
  focused,
  suggestions,
  onSelectSuggestion,
}: SearchFormProps) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Buscar por marca, animal, ingrediente o presentación
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
        className="relative flex items-center bg-white rounded-full overflow-hidden shadow-sm border border-white/20 focus-within:ring-2 focus-within:ring-limeleaf"
      >
        <button
          type="submit"
          aria-label="Buscar productos"
          className="pl-3.5 pr-1.5 h-10 text-agro hover:text-agro-800 inline-flex items-center justify-center shrink-0"
        >
          <Search className="w-4 h-4" />
        </button>
        <input
          ref={searchInputRef}
          id={id}
          type="search"
          value={searchQuery}
          onFocus={onFocus}
          onChange={(e) => {
            onSearchChange(e.target.value);
            onFocus();
          }}
          placeholder="Buscar producto..."
          className="w-full h-10 pr-8 bg-transparent text-[16px] md:text-sm text-charcoal placeholder:text-slate-body/70 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 p-1.5 text-slate-body hover:text-charcoal rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {focused && searchQuery.trim().length >= 2 && (
        <div
          role="listbox"
          aria-label="Sugerencias de productos"
          className="absolute left-0 right-0 mt-1.5 bg-surface text-charcoal border border-border rounded-2xl shadow-card-hover overflow-hidden z-50 max-h-[65vh] overflow-y-auto"
        >
          {suggestions.length === 0 ? (
            <div className="p-4 text-sm text-slate-body text-center">
              No encontramos coincidencias exactas para &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {suggestions.map((product) => {
                const mainVariant = product.variants[0];
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => onSelectSuggestion(product)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-alabaster text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {product.images[0] ? (
                          <img
                            src={resolveProductImageUrl(product.images[0])}
                            alt=""
                            className="w-10 h-10 rounded-lg object-contain bg-white border border-border shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-alabaster border border-border flex items-center justify-center text-[10px] font-medium text-slate-body shrink-0">
                            Foto
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-display font-bold text-charcoal truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-body truncate">
                            {product.brand} · {getAnimalLabel(product.animalType)}
                            {product.supportsLooseSale && ' · Venta suelta por kg'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        {mainVariant && (
                          <p className="text-sm font-mono-tabular font-bold text-ink">
                            {formatCurrency(mainVariant.price)}
                          </p>
                        )}
                        {product.supportsLooseSale && (
                          <p className="text-[11px] font-mono-tabular text-agro font-semibold">
                            {formatCurrency(product.loosePricePerKg)}/kg
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
