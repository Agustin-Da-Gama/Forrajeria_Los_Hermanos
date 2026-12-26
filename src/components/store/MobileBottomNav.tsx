import { useMemo } from 'react';
import { Home, LayoutGrid, Search, ShoppingBag } from 'lucide-react';
import { useCartStore, computeCartTotals } from '@/store/cartStore';

interface MobileBottomNavProps {
  activeRoute: 'inicio' | 'catalogo';
  onGoHome: () => void;
  onGoCatalog: () => void;
  onFocusSearch: () => void;
}

export function MobileBottomNav({
  activeRoute,
  onGoHome,
  onGoCatalog,
  onFocusSearch,
}: MobileBottomNavProps) {
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const totals = useMemo(() => computeCartTotals(items), [items]);

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-surface border-t border-border px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(38,28,21,0.06)]"
    >
      <button
        type="button"
        onClick={onGoHome}
        className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] rounded-lg transition-colors ${
          activeRoute === 'inicio'
            ? 'font-display font-bold text-terracotta bg-terracotta-50/70'
            : 'font-medium text-slate-body hover:text-terracotta'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>Inicio</span>
      </button>

      <button
        type="button"
        onClick={onGoCatalog}
        className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] rounded-lg transition-colors ${
          activeRoute === 'catalogo'
            ? 'font-display font-bold text-terracotta bg-terracotta-50/70'
            : 'font-medium text-slate-body hover:text-terracotta'
        }`}
      >
        <LayoutGrid className="w-5 h-5" />
        <span>Catálogo</span>
      </button>

      <button
        type="button"
        onClick={onFocusSearch}
        className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-body hover:text-terracotta rounded-lg transition-colors"
      >
        <Search className="w-5 h-5" />
        <span>Buscar</span>
      </button>

      <button
        type="button"
        onClick={openDrawer}
        className="relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-display font-bold text-terracotta rounded-lg bg-terracotta-50"
      >
        <ShoppingBag className="w-5 h-5" />
        <span>Carrito</span>
        {totals.itemCount > 0 && (
          <span className="absolute top-1 right-4 min-w-[18px] h-[18px] px-1 rounded-full bg-wheat text-earth text-[10px] font-mono-tabular font-bold flex items-center justify-center">
            {totals.itemCount}
          </span>
        )}
      </button>
    </nav>
  );
}
