import { useEffect, useMemo, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { useCartStore, computeCartTotals } from '@/store/cartStore';
import { STORE_CONFIG } from '@/data/storeConfig';
import type { PaymentMethod, StoreSettings } from '@/types/domain';
import {
  buildWhatsAppCartOrderLink,
  formatCurrency,
  formatWeight,
  resolveProductImageUrl,
} from '@/utils/format';

interface CartDrawerProps {
  settings: StoreSettings;
}

export function CartDrawer({ settings }: CartDrawerProps) {
  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const updateItemQuantity = useCartStore((s) => s.updateItemQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  const totals = useMemo(() => computeCartTotals(items), [items]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  const whatsappUrl = buildWhatsAppCartOrderLink({
    items,
    totalWeightKg: totals.totalWeightKg,
    subtotal: totals.subtotal,
    paymentMethod,
    customerName,
    notes,
    settings,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pedido actual"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={closeDrawer}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] h-full max-h-[100dvh] bg-surface flex flex-col border-l border-border shadow-2xl"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-earth text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-base text-white">
              Tu pedido ({totals.itemCount})
            </h2>
            <p className="text-xs font-mono-tabular text-wheat-100">
              Peso estimado: {formatWeight(totals.totalWeightKg)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-[#E6DFD5] hover:text-wheat font-medium px-2 py-1 transition-colors"
              >
                Vaciar
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Cerrar carrito"
              className="btn-touch rounded-lg border border-white/20 hover:bg-earth-light text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Items + Pickup Details */}
        <div className="flex-1 overflow-y-auto px-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-display font-bold text-charcoal">
                Tu pedido está vacío
              </p>
              <p className="text-xs text-slate-body mt-1 max-w-xs">
                Elegí bolsas cerradas o venta suelta por kilo desde el catálogo.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border">
                {items.map((item) => {
                  const lineTotal = Math.round(item.unitPrice * item.quantity);
                  const lineWeight = item.isLoose
                    ? item.quantity
                    : item.unitWeightKg * item.quantity;

                  return (
                    <div key={item.cartKey} className="py-3.5 flex gap-3">
                      {item.image ? (
                        <img
                          src={resolveProductImageUrl(item.image)}
                          alt={item.productName}
                          className="w-14 h-14 rounded-lg object-contain border border-border shrink-0 bg-white"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-alabaster border border-border flex items-center justify-center text-[10px] font-medium text-slate-body shrink-0 text-center px-1">
                          Sin foto
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-earth-muted">
                              {item.brand}
                            </p>
                            <h3 className="text-sm font-display font-bold text-earth leading-snug line-clamp-2">
                              {item.productName}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.cartKey)}
                            aria-label={`Quitar ${item.productName}`}
                            className="p-1 text-slate-body hover:text-semantic-error rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-body">
                          <span className="px-1.5 py-0.5 rounded font-medium bg-alabaster text-earth border border-border">
                            {item.variantLabel}
                          </span>
                          <span className="font-mono-tabular text-[11px]">
                            ({formatWeight(lineWeight)})
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-border rounded-lg bg-alabaster">
                            <button
                              type="button"
                              aria-label="Disminuir cantidad"
                              onClick={() =>
                                updateItemQuantity(
                                  item.cartKey,
                                  item.isLoose ? item.quantity - 0.5 : item.quantity - 1
                                )
                              }
                              className="w-8 h-8 flex items-center justify-center font-bold text-earth hover:bg-border/40 rounded-l-lg"
                            >
                              -
                            </button>
                            <span className="px-2.5 font-mono-tabular text-xs font-semibold text-earth">
                              {item.isLoose ? `${item.quantity} kg` : `${item.quantity} u.`}
                            </span>
                            <button
                              type="button"
                              aria-label="Aumentar cantidad"
                              disabled={item.quantity >= item.maxAvailable}
                              onClick={() =>
                                updateItemQuantity(
                                  item.cartKey,
                                  item.isLoose ? item.quantity + 0.5 : item.quantity + 1
                                )
                              }
                              className="w-8 h-8 flex items-center justify-center font-bold text-earth hover:bg-border/40 disabled:opacity-30 rounded-r-lg"
                            >
                              +
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="font-mono-tabular font-bold text-sm text-ink">
                              {formatCurrency(lineTotal)}
                            </span>
                            <span className="block text-[10px] font-mono-tabular text-slate-body">
                              {formatCurrency(item.unitPrice)}/{item.isLoose ? 'kg' : 'u.'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pickup, Payment & Optional Customer Data */}
              <div className="py-4 border-t border-border space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-display font-bold text-earth">
                    Retiro en el local
                  </span>
                  <div className="p-2.5 rounded-lg border border-earth/20 bg-alabaster text-xs text-earth font-semibold">
                    Retiro en mostrador ({settings.address || STORE_CONFIG.address})
                  </div>
                  <p className="text-[11px] text-slate-body leading-snug pt-0.5">
                    Horarios de retiro: {settings.businessHours || STORE_CONFIG.businessHours}.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-display font-bold text-earth">
                    Forma de pago estimada
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'efectivo', label: 'Efectivo' },
                        { id: 'transferencia', label: 'Transferencia' },
                        { id: 'mercadopago', label: 'Mercado Pago' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`py-2 px-2 rounded-lg border text-center text-xs transition-colors ${
                          paymentMethod === m.id
                            ? 'bg-earth text-white border-earth font-semibold'
                            : 'bg-alabaster border-border text-earth hover:border-wheat'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label htmlFor="cart-name" className="block text-xs font-medium text-slate-body mb-1">
                      Tu nombre (opcional)
                    </label>
                    <input
                      id="cart-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nombre y apellido"
                      className="w-full h-11 sm:h-9 px-3 bg-alabaster border border-border rounded-lg text-[16px] sm:text-xs text-earth focus:outline-none focus:border-terracotta"
                    />
                  </div>

                  <div>
                    <label htmlFor="cart-notes" className="block text-xs font-medium text-slate-body mb-1">
                      Nota breve (opcional)
                    </label>
                    <input
                      id="cart-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej: Horario aproximado de retiro o aclaración"
                      className="w-full h-11 sm:h-9 px-3 bg-alabaster border border-border rounded-lg text-[16px] sm:text-xs text-earth focus:outline-none focus:border-terracotta"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Summary + Direct WhatsApp Send */}
        {items.length > 0 && (
          <div className="sticky bottom-0 shrink-0 p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-border bg-alabaster space-y-3 shadow-[0_-4px_16px_rgba(38,28,21,0.06)]">
            <div className="space-y-1 text-sm">
              <div className="flex items-center justify-between text-xs text-slate-body">
                <span>Peso total estimado</span>
                <span className="font-mono-tabular font-semibold text-earth">
                  {formatWeight(totals.totalWeightKg)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-border">
                <span className="font-display font-bold text-base text-earth">
                  Total estimado
                </span>
                <span className="font-mono-tabular font-bold text-xl text-ink">
                  {formatCurrency(totals.subtotal)}
                </span>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-touch w-full py-3.5 px-5 rounded-xl bg-terracotta hover:bg-terracotta-700 text-white font-display font-bold text-sm flex items-center justify-center transition-colors shadow-sm"
            >
              Enviar pedido por WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
