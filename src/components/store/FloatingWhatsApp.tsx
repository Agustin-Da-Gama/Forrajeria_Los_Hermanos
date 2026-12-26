import { useCallback, useEffect, useState } from 'react';
import { WhatsAppIcon } from '@/components/icons/BrandIcons';
import { buildWhatsAppDirectLink } from '@/utils/format';

interface FloatingWhatsAppProps {
  whatsappNumber: string;
  overlayOpen?: boolean;
}

export function FloatingWhatsApp({
  whatsappNumber,
  overlayOpen = false,
}: FloatingWhatsAppProps) {
  const [compact, setCompact] = useState(false);
  const [bottomPx, setBottomPx] = useState(20);
  const [hiddenNearContactCta, setHiddenNearContactCta] = useState(false);

  const recomputePlacement = useCallback(() => {
    if (typeof window === 'undefined') return;

    const isMobile = window.innerWidth < 640;
    const scrollY = window.scrollY;
    setCompact(scrollY >= 140);

    // Base clearance: stay above MobileBottomNav on mobile, tight to corner on desktop
    let nextBottom = isMobile ? 74 : 20;

    // 1. Lift above visible cookie banner
    const cookieBanner = document.querySelector<HTMLElement>('[data-cookie-banner="true"]');
    if (cookieBanner) {
      const rect = cookieBanner.getBoundingClientRect();
      if (rect.height > 0 && rect.top < window.innerHeight) {
        nextBottom = Math.max(nextBottom, window.innerHeight - rect.top + 10);
      }
    }

    // 2. On mobile, lift above cart added toast if visible on the right
    if (isMobile) {
      const cartToast = document.querySelector<HTMLElement>('[data-cart-toast="true"]');
      if (cartToast) {
        const rect = cartToast.getBoundingClientRect();
        if (rect.height > 0 && rect.top < window.innerHeight) {
          nextBottom = Math.max(nextBottom, window.innerHeight - rect.top + 10);
        }
      }
    }

    // 3. Lift dynamically above the footer when scrolled to the bottom so links & credits stay clear
    const footerEl = document.querySelector<HTMLElement>('footer');
    if (footerEl) {
      const footerRect = footerEl.getBoundingClientRect();
      if (footerRect.top < window.innerHeight) {
        nextBottom = Math.max(nextBottom, window.innerHeight - footerRect.top + 14);
      }
    }

    // Never push above the top header area
    const maxAllowedBottom = Math.max(80, window.innerHeight - 130);
    setBottomPx(Math.round(Math.min(maxAllowedBottom, nextBottom)));

    // 4. Tuck out of the way when the ContactSection's own large WhatsApp CTA is right under the corner
    const contactEl = document.getElementById('contacto');
    if (contactEl) {
      const cRect = contactEl.getBoundingClientRect();
      const overlapsBottomCorner =
        cRect.top < window.innerHeight - 40 && cRect.bottom > window.innerHeight - 150;
      setHiddenNearContactCta(overlapsBottomCorner);
    } else {
      setHiddenNearContactCta(false);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(recomputePlacement);
    };

    recomputePlacement();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    // Recompute if cookie banner or toast mounts/unmounts dynamically
    const observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer.disconnect();
    };
  }, [recomputePlacement]);

  const shouldHide = overlayOpen || hiddenNearContactCta;

  return (
    <a
      href={buildWhatsAppDirectLink(whatsappNumber)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar por WhatsApp"
      title="Consultar por WhatsApp"
      tabIndex={shouldHide ? -1 : 0}
      aria-hidden={shouldHide}
      style={{ bottom: `${bottomPx}px` }}
      className={`group/wa fixed right-3 sm:right-5 z-30 inline-flex items-center justify-center rounded-full bg-[#25D366] hover:bg-[#1EB957] text-[#072C16] font-display font-extrabold text-xs sm:text-sm shadow-[0_6px_20px_rgba(7,44,22,0.24)] border-2 border-white transition-all duration-300 ease-out hover:scale-105 active:scale-95 ${
        compact ? 'h-11 px-3 sm:hover:px-4' : 'h-11 sm:h-12 px-3 sm:px-4'
      } ${
        shouldHide
          ? 'opacity-0 pointer-events-none translate-y-3 scale-90'
          : compact
          ? 'opacity-90 hover:opacity-100 pointer-events-auto translate-y-0 scale-100'
          : 'opacity-100 pointer-events-auto translate-y-0 scale-100'
      }`}
    >
      <WhatsAppIcon className="w-5 h-5 shrink-0" />
      <span
        className={`hidden sm:inline-block overflow-hidden whitespace-nowrap transition-all duration-300 ${
          compact
            ? 'max-w-0 opacity-0 ml-0 group-hover/wa:max-w-[96px] group-hover/wa:opacity-100 group-hover/wa:ml-2 group-focus-visible/wa:max-w-[96px] group-focus-visible/wa:opacity-100 group-focus-visible/wa:ml-2'
            : 'max-w-[96px] opacity-100 ml-2'
        }`}
      >
        WhatsApp
      </span>
    </a>
  );
}
