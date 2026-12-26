import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product, StoreSettings } from '@/types/domain';
import { ProductCard } from '@/components/store/ProductCard';

interface ProductCarouselSectionProps {
  id?: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  products: Product[];
  settings: StoreSettings;
  onOpenDetail: (product: Product) => void;
  onViewAll?: () => void;
  viewAllLabel?: string;
}

export function ProductCarouselSection({
  id,
  eyebrow,
  title,
  subtitle,
  products,
  settings,
  onOpenDetail,
  onViewAll,
  viewAllLabel = 'Ver más',
}: ProductCarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pauseUntilRef = useRef<number>(0);
  const [hovered, setHovered] = useState(false);

  const scrollTrack = useCallback((direction: 'prev' | 'next', isManual = false) => {
    const el = trackRef.current;
    if (!el) return;

    if (isManual) {
      pauseUntilRef.current = Date.now() + 6000;
    }

    const firstCard = el.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard ? firstCard.getBoundingClientRect().width + 16 : 285;
    const step = isManual ? Math.max(cardWidth, Math.round(el.clientWidth * 0.65)) : cardWidth;
    const maxScroll = el.scrollWidth - el.clientWidth;

    if (maxScroll <= 4) return;

    if (direction === 'next') {
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  }, []);

  useEffect(() => {
    if (products.length <= 1 || hovered) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;
      scrollTrack('next', false);
    }, 3400);

    return () => window.clearInterval(timer);
  }, [products.length, hovered, scrollTrack]);

  if (products.length === 0) return null;

  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-heading` : undefined}
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-1 w-7 rounded-full bg-agro inline-block" />
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-agro">
              {eyebrow}
            </span>
          </div>
          <h2
            id={id ? `${id}-heading` : undefined}
            className="font-display font-extrabold text-xl sm:text-2xl text-charcoal"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-body">{subtitle}</p>
          )}
        </div>

        {onViewAll && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-agro hover:bg-agro-800 text-white text-xs font-display font-bold transition-colors shadow-sm"
            >
              <span>{viewAllLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal Carousel Track with Side Arrows */}
      <div
        className="relative"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={() => {
          pauseUntilRef.current = Date.now() + 6000;
        }}
      >
        {products.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollTrack('prev', true)}
              aria-label={`Anterior en ${title}`}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface/95 hover:bg-agro text-charcoal hover:text-white border border-border hover:border-agro shadow-md backdrop-blur-sm transition-all active:scale-95 absolute left-1 sm:-left-3.5 top-28 sm:top-32 lg:top-36 -translate-y-1/2 z-20"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => scrollTrack('next', true)}
              aria-label={`Siguiente en ${title}`}
              className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface/95 hover:bg-agro text-charcoal hover:text-white border border-border hover:border-agro shadow-md backdrop-blur-sm transition-all active:scale-95 absolute right-1 sm:-right-3.5 top-28 sm:top-32 lg:top-36 -translate-y-1/2 z-20"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          className="flex gap-3 sm:gap-4 lg:gap-5 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory scroll-smooth px-1 sm:px-0"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="snap-start shrink-0 w-[66vw] xs:w-[46vw] sm:w-[240px] md:w-[250px] lg:w-[268px] xl:w-[280px] flex"
            >
              <div className="w-full flex flex-col [&>article]:h-full">
                <ProductCard
                  product={product}
                  settings={settings}
                  onOpenDetail={onOpenDetail}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
