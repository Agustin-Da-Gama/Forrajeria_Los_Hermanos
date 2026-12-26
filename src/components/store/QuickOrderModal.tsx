import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { StoreSettings } from '@/types/domain';
import { STORE_CONFIG } from '@/data/storeConfig';
import { buildWhatsAppListLink } from '@/utils/format';

interface QuickOrderModalProps {
  open: boolean;
  settings: StoreSettings;
  onClose: () => void;
}

export function QuickOrderModal({ open, settings, onClose }: QuickOrderModalProps) {
  const [listText, setListText] = useState('');
  const [customerName, setCustomerName] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const address = settings.address || STORE_CONFIG.address;
  const businessHours = settings.businessHours || STORE_CONFIG.businessHours;
  const canSend = listText.trim().length > 0;
  const whatsappUrl = canSend
    ? buildWhatsAppListLink({
      listText,
      customerName,
      whatsappNumber: settings.whatsappNumber,
      address,
      storeName: settings.storeName,
    })
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-earth/55 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-surface w-[95vw] sm:w-full max-w-xl max-h-[90vh] max-h-[90dvh] overflow-y-auto flex flex-col rounded-xl border border-border shadow-card-hover"
      >
        <div className="px-5 py-4 bg-earth text-white flex items-center justify-between gap-4 border-b-2 border-wheat">
          <div>
            <h2 id="quick-order-title" className="font-display font-bold text-lg text-white">
              Pedido por lista
            </h2>
            <p className="text-xs text-[#E6DFD5]">
              Escribí lo que necesitás y lo enviamos directo a nuestro WhatsApp ({settings.whatsappDisplay}).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pedido por lista"
            className="btn-touch rounded-lg border border-white/20 hover:bg-earth-light text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label htmlFor="quick-list-text" className="block text-xs font-display font-bold text-earth mb-1.5">
              Detalle de tu pedido o consulta *
            </label>
            <textarea
              id="quick-list-text"
              rows={4}
              value={listText}
              onChange={(e) => setListText(e.target.value)}
              placeholder="Ej: 2 bolsas de ponedoras casera y 5 kg de alimento para gato"
              className="w-full p-3 bg-alabaster border border-border rounded-lg text-[16px] sm:text-sm text-earth placeholder:text-slate-body/70 focus:outline-none focus:border-terracotta resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-display font-bold text-earth">
              Retiro en el local
            </span>
            <div className="p-2.5 rounded-lg border border-earth/20 bg-alabaster text-xs font-semibold text-earth">
              Retiro en mostrador ({address})
            </div>
            <p className="text-[11px] text-slate-body leading-snug">
              Horarios de atención y retiro: {businessHours}.
            </p>
          </div>

          <div>
            <label htmlFor="quick-list-name" className="block text-xs font-medium text-slate-body mb-1">
              Tu nombre (opcional)
            </label>
            <input
              id="quick-list-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nombre"
              className="w-full h-11 sm:h-10 px-3 bg-alabaster border border-border rounded-lg text-[16px] sm:text-sm text-earth focus:outline-none focus:border-terracotta"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-border bg-alabaster flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-touch px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-alabaster text-sm font-medium text-earth"
          >
            Cancelar
          </button>
          {canSend ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="btn-touch px-5 py-2.5 rounded-lg bg-terracotta hover:bg-terracotta-700 text-white text-sm font-display font-bold transition-colors"
            >
              Enviar lista por WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="btn-touch px-5 py-2.5 rounded-lg bg-gray-200 text-gray-400 text-sm font-display font-bold cursor-not-allowed"
            >
              Enviar lista por WhatsApp
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
