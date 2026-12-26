import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, ClipboardList, Clock, MapPin } from 'lucide-react';
import type { StoreSettings } from '@/types/domain';
import { STORE_CONFIG } from '@/data/storeConfig';
import { WhatsAppIcon } from '@/components/icons/BrandIcons';
import { buildWhatsAppDirectLink } from '@/utils/format';

interface HeroSliderProps {
  settings: StoreSettings;
  totalProducts: number;
  onOpenQuickOrder: () => void;
  onOpenCatalog: () => void;
}

interface SlideItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  imagePositionClass?: string;
  badgeText: string;
}

export function HeroSlider({
  settings,
  totalProducts,
  onOpenQuickOrder,
  onOpenCatalog,
}: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const effectiveHours =
    settings.businessHours || STORE_CONFIG.businessHours;
  const effectiveHeroHours =
    settings.businessHoursHero || settings.businessHours || STORE_CONFIG.businessHoursHero;

  const slides: SlideItem[] = [
    {
      id: 'identidad',
      eyebrow: 'Leandro N. Alem · Misiones',
      title: settings.storeName,
      description:
        'Alimentos balanceados, granos, pollitos, sanidad veterinaria y control de plagas. Venta por bolsa cerrada y suelto por kilo con precios reales de mostrador.',
      image: '/imagenes/local-frente-vereda.jpeg',
      imageAlt: 'Vista exterior de Forrajería Los Hermanos con bolsas en exhibición',
      imagePositionClass: 'object-[center_48%]',
      badgeText: `Stock permanente en ${settings.address}`,
    },
    {
      id: 'horarios-local',
      eyebrow: 'Horarios y atención en mostrador',
      title: 'Retiro ágil en nuestro local de Alem',
      description: `${effectiveHours}. Armá tu pedido por WhatsApp o vení directo por ${settings.address}.`,
      image: '/imagenes/local-frente-acceso.jpeg',
      imageAlt: `Frente del local Forrajería Los Hermanos en ${settings.address}`,
      imagePositionClass: 'object-[center_38%]',
      badgeText: `Retiro en ${settings.address}`,
    },
    {
      id: 'fraccionado-lista',
      eyebrow: 'Venta minorista y mayorista',
      title: 'Armá tu pedido por bulto o fraccionado',
      description:
        'Elegí bolsas cerradas con promo por cantidad, pedí kilos sueltos exactos o mandanos tu lista directo por WhatsApp y te cotizamos al instante.',
      image: '/imagenes/local-stock-deposito.jpeg',
      imageAlt: 'Stock de alimentos balanceados y granja en Forrajería Los Hermanos',
      badgeText: 'Promos por 2 bolsas y venta por kilo',
    },
  ];

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const currentSlide = slides[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      id="inicio"
      aria-label="Presentación principal de Forrajería Los Hermanos"
      className="relative bg-agro-900 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Background Photo with Layered Scrim */}
      <div className="relative min-h-[420px] sm:min-h-[490px] lg:min-h-[540px] 2xl:min-h-[600px] flex items-center">
        {slides.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.imageAlt}
            className={`absolute inset-0 w-full h-full object-cover ${
              slide.imagePositionClass ?? 'object-center'
            } transition-opacity duration-700 ${
              idx === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        ))}

        {/* Balanced Directional Scrim: keeps text readable on the left while preserving bright photo on the right */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#051C0E]/75 via-[#072613]/45 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
        />

        {/* Foreground Content (extra horizontal padding at md+ so side arrows never overlap text) */}
        <div className="relative z-10 w-full max-w-[1520px] mx-auto px-4 sm:px-6 md:px-16 lg:px-20 xl:px-24 pt-10 pb-20 sm:pt-14 sm:pb-24 lg:pt-16 lg:pb-24">
          <div className="max-w-2xl xl:max-w-3xl space-y-4 sm:space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/45 border border-white/25 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-limeleaf animate-pulse" />
              <span className="text-[11px] sm:text-xs font-display font-bold uppercase tracking-wider text-limeleaf-100">
                {currentSlide.eyebrow}
              </span>
            </div>

            {activeIndex === 0 ? (
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[52px] text-white leading-[1.06] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                {currentSlide.title}
              </h1>
            ) : (
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[48px] text-white leading-[1.08] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                {currentSlide.title}
              </h2>
            )}

            <p className="text-sm sm:text-base lg:text-lg text-white/95 leading-relaxed max-w-xl drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
              {currentSlide.description}
            </p>

            {/* Pill CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <a
                href={buildWhatsAppDirectLink(settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch px-5 sm:px-6 py-3 rounded-full bg-limeleaf hover:bg-limeleaf-400 text-agro-900 font-display font-extrabold text-xs sm:text-sm gap-2 shadow-md"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>Hacé tu consulta por WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={onOpenCatalog}
                className="btn-touch px-5 sm:px-6 py-3 rounded-full bg-terracotta hover:bg-terracotta-700 text-white font-display font-bold text-xs sm:text-sm gap-2 shadow-md"
              >
                <span>Ver catálogo ({totalProducts})</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenQuickOrder}
                className="btn-touch px-4 sm:px-5 py-3 rounded-full bg-black/35 hover:bg-black/55 border border-white/35 text-white font-display font-semibold text-xs sm:text-sm gap-2 backdrop-blur-sm"
              >
                <ClipboardList className="w-4 h-4 text-limeleaf-100 shrink-0" />
                <span>Pedido por lista</span>
              </button>
            </div>

            {/* Compact Operational Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-agro-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-limeleaf shrink-0" />
                {settings.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-limeleaf shrink-0" />
                {effectiveHeroHours}
              </span>
            </div>
          </div>
        </div>

        {/* Slide Controls */}
        <div className="hidden md:flex items-center justify-between absolute inset-x-3 lg:inset-x-5 top-1/2 -translate-y-1/2 pointer-events-none z-20">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Slide anterior"
            className="pointer-events-auto w-10 h-10 rounded-full bg-black/30 hover:bg-black/55 border border-white/20 text-white flex items-center justify-center transition-colors backdrop-blur-sm"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Slide siguiente"
            className="pointer-events-auto w-10 h-10 rounded-full bg-black/30 hover:bg-black/55 border border-white/20 text-white flex items-center justify-center transition-colors backdrop-blur-sm"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Slide Dots */}
        <div className="absolute bottom-10 sm:bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Ir al slide ${idx + 1}: ${slide.title}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-2.5 rounded-full transition-all ${idx === activeIndex
                ? 'w-8 bg-limeleaf'
                : 'w-2.5 bg-white/45 hover:bg-white/75'
                }`}
            />
          ))}
        </div>
      </div>

      {/* Signature SVG Wave Bottom Divider (inspired by elgalpon.ar) */}
      <div
        aria-hidden="true"
        className="relative -mt-8 sm:-mt-12 w-full overflow-hidden leading-none pointer-events-none z-10"
      >
        <svg
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="w-full h-9 sm:h-14 fill-alabaster block"
        >
          <path d="M0,36 C240,86 480,0 720,42 C960,84 1200,18 1440,52 L1440,90 L0,90 Z" />
        </svg>
      </div>
    </section>
  );
}
