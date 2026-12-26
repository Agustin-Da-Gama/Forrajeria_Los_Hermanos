import { useEffect, useState } from 'react';
import { STORE_CONFIG } from '@/data/storeConfig';

interface CookieBannerProps {
  onOpenCookiePolicy: () => void;
}

export function CookieBanner({ onOpenCookiePolicy }: CookieBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORE_CONFIG.cookieConsentStorageKey);
      if (saved !== 'accepted') {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleAccept = () => {
    try {
      window.localStorage.setItem(STORE_CONFIG.cookieConsentStorageKey, 'accepted');
    } catch {
      // Ignore storage write failures in private browsing modes
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      data-cookie-banner="true"
      aria-label="Aviso de almacenamiento local y cookies"
      className="fixed bottom-[72px] sm:bottom-4 left-3 right-3 z-40 max-w-4xl mx-auto"
    >
      <div className="bg-earth text-white border border-[#4A3728] rounded-xl px-4 py-3 shadow-card-hover flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-[13px] text-[#EAE2D8] leading-snug">
          Usamos almacenamiento local técnico únicamente para guardar tu carrito de compras durante la navegación, sin rastreo publicitario. Consultá nuestra{' '}
          <button
            type="button"
            onClick={onOpenCookiePolicy}
            className="text-wheat hover:text-wheat-100 font-semibold underline underline-offset-2 transition-colors"
          >
            Política de Cookies
          </button>
          .
        </p>
        <div className="flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={handleAccept}
            className="px-4 py-2 rounded-lg bg-terracotta hover:bg-terracotta-700 text-white font-display font-bold text-xs transition-colors shadow-sm"
          >
            Aceptar
          </button>
        </div>
      </div>
    </aside>
  );
}
