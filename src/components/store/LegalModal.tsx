import { useEffect } from 'react';
import { X } from 'lucide-react';
import { STORE_CONFIG } from '@/data/storeConfig';
import type { StoreSettings } from '@/types/domain';
import { buildWhatsAppDirectLink } from '@/utils/format';

export type LegalDocType = 'legal' | 'privacy' | 'cookies';

interface LegalModalProps {
  activeDoc: LegalDocType | null;
  settings: StoreSettings;
  onSelectDoc: (doc: LegalDocType) => void;
  onClose: () => void;
}

const LEGAL_TABS: Array<{ id: LegalDocType; label: string }> = [
  { id: 'legal', label: 'Avisos Legales' },
  { id: 'privacy', label: 'Política de Privacidad' },
  { id: 'cookies', label: 'Política de Cookies' },
];

export function LegalModal({
  activeDoc,
  settings,
  onSelectDoc,
  onClose,
}: LegalModalProps) {
  useEffect(() => {
    if (!activeDoc) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  const storeName = settings.storeName || STORE_CONFIG.storeName;
  const address = settings.address || STORE_CONFIG.address;
  const businessHours = settings.businessHours || STORE_CONFIG.businessHours;
  const businessHoursClosed =
    settings.businessHoursClosed || STORE_CONFIG.businessHoursClosed;
  const whatsappDisplay = settings.whatsappDisplay || STORE_CONFIG.whatsappDisplay;
  const whatsappUrl = buildWhatsAppDirectLink(
    settings.whatsappNumber || STORE_CONFIG.whatsappNumber
  );
  const email = settings.email || STORE_CONFIG.email;
  const emailUrl = `mailto:${email}`;
  const instagramHandle = settings.instagramHandle || STORE_CONFIG.instagramHandle;
  const instagramUrl = settings.instagramUrl || STORE_CONFIG.instagramUrl;
  const facebookName = settings.facebookName || STORE_CONFIG.facebookName;
  const facebookUrl = settings.facebookUrl || STORE_CONFIG.facebookUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-surface w-[95vw] sm:w-full max-w-2xl max-h-[90vh] max-h-[90dvh] flex flex-col rounded-2xl border border-border shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-surface border-b border-border px-5 sm:px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-earth-muted block">
              Documentación institucional
            </span>
            <h2
              id="legal-modal-title"
              className="font-display font-extrabold text-lg sm:text-xl text-earth"
            >
              {LEGAL_TABS.find((t) => t.id === activeDoc)?.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar documento legal"
            className="btn-touch rounded-lg border border-border hover:bg-alabaster text-earth transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-alabaster border-b border-border px-5 sm:px-6 py-2.5 flex flex-wrap gap-2 shrink-0">
          {LEGAL_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectDoc(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors ${activeDoc === tab.id
                ? 'bg-earth text-white'
                : 'bg-surface border border-border text-charcoal hover:border-terracotta'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Legal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto font-sans text-sm text-charcoal leading-relaxed space-y-5">
          {activeDoc === 'legal' && (
            <>
              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  1. Titularidad Comercial
                </h3>
                <p>
                  El presente sitio web pertenece a <strong>{storeName}</strong>, con domicilio comercial en{' '}
                  <strong>{address}</strong>, República Argentina, con atención de{' '}
                  {businessHours} ({businessHoursClosed}).
                </p>
                <p>
                  Canales oficiales de contacto: correo electrónico{' '}
                  <a
                    href={emailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-terracotta underline underline-offset-2"
                  >
                    {email}
                  </a>
                  , teléfono y WhatsApp{' '}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-tabular font-semibold text-forest underline underline-offset-2"
                  >
                    {whatsappDisplay}
                  </a>
                  , Instagram{' '}
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-terracotta underline underline-offset-2"
                  >
                    {instagramHandle}
                  </a>{' '}
                  y Facebook{' '}
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-terracotta underline underline-offset-2"
                  >
                    {facebookName}
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  2. Naturaleza del Sitio y Toma de Pedidos
                </h3>
                <p>
                  Esta plataforma funciona como un catálogo digital informativo y canal ágil de armado y envío directo de pedidos o consultas por WhatsApp ({whatsappDisplay}). El envío del detalle por WhatsApp no constituye por sí mismo un cobro automático ni una operación bancaria en línea; el pedido se coordina y confirma directamente con el equipo de mostrador.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  3. Precios, Stock y Retiro en el Local
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-body">
                  <li>
                    Todos los precios publicados están expresados en <strong>Pesos Argentinos (ARS)</strong> y se encuentran sujetos a actualización comercial sin previo aviso.
                  </li>
                  <li>
                    La disponibilidad física de bultos cerrados, variantes promocionales y mercadería fraccionada por kilogramo se confirma al validar el pedido por WhatsApp.
                  </li>
                  <li>
                    Los pedidos confirmados por WhatsApp se retiran directamente en nuestro local comercial ({address}), dentro de la franja horaria de{' '}
                    {businessHours}.
                  </li>
                </ul>
              </section>
            </>
          )}

          {activeDoc === 'privacy' && (
            <>
              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  1. Cumplimiento de la Ley N° 25.326
                </h3>
                <p>
                  <strong>{storeName}</strong> protege la privacidad de sus clientes conforme a lo dispuesto por la{' '}
                  <strong>Ley N° 25.326 de Protección de los Datos Personales</strong> y normas complementarias de la República Argentina.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  2. Sin Registro de Usuarios ni Datos Financieros
                </h3>
                <p>
                  Este catálogo público <strong>no solicita creación de cuentas, contraseñas ni registro previo</strong>, y{' '}
                  <strong>no almacena ni procesa datos de tarjetas de crédito, débito o cuentas bancarias</strong> en servidores propios.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  3. Uso Exclusivo de los Datos del Pedido
                </h3>
                <p>
                  Los datos opcionales que ingresás en el carrito o en el formulario de pedido por lista (como tu nombre o aclaraciones) se utilizan{' '}
                  <strong>únicamente en tu propio navegador para redactar el mensaje de WhatsApp</strong> dirigido a nuestra línea oficial ({whatsappDisplay}) con el fin de preparar tu compra para retiro en mostrador.
                </p>
                <p className="text-slate-body">
                  Para consultas o ejercicio de tus derechos de acceso, rectificación y supresión conforme la Ley N° 25.326, podés escribirnos al correo oficial{' '}
                  <a
                    href={emailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-terracotta underline underline-offset-2"
                  >
                    {email}
                  </a>
                  , al WhatsApp{' '}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-tabular font-semibold text-forest underline underline-offset-2"
                  >
                    {whatsappDisplay}
                  </a>{' '}
                  o personalmente en {address}.
                </p>
              </section>
            </>
          )}

          {activeDoc === 'cookies' && (
            <>
              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  1. Uso Exclusivo de Almacenamiento Técnico Local
                </h3>
                <p>
                  Este sitio web utiliza únicamente almacenamiento técnico esencial del navegador (<code>localStorage</code> y cookies estrictamente funcionales) para garantizar su funcionamiento básico mientras recorrés el catálogo.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  2. ¿Para qué se utiliza?
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-body">
                  <li>
                    <strong>Conservación del carrito de pedido:</strong> recordar los productos, presentaciones y pesos seleccionados durante tu navegación y si recargás la página.
                  </li>
                  <li>
                    <strong>Preferencia del aviso de cookies:</strong> guardar tu aceptación para no volver a mostrarte el banner informativo en cada visita.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-earth">
                  3. Sin Rastreo Publicitario de Terceros
                </h3>
                <p>
                  No utilizamos cookies publicitarias invasivas, perfilado comercial automatizado ni redes de seguimiento de terceros con fines de marketing. Podés limpiar o restringir el almacenamiento local en cualquier momento desde la configuración de privacidad de tu navegador.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer action */}
        <div className="bg-alabaster border-t border-border px-5 sm:px-6 py-3.5 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-touch px-5 py-2.5 rounded-lg bg-earth hover:bg-earth-hover text-white font-display font-bold text-xs transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
