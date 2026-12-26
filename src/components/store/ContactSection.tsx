import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
} from '@/components/icons/BrandIcons';
import { STORE_CONFIG } from '@/data/storeConfig';
import type { StoreSettings } from '@/types/domain';
import { buildWhatsAppDirectLink } from '@/utils/format';

interface ContactSectionProps {
  settings?: StoreSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const address = settings?.address || STORE_CONFIG.address;
  const mapsUrl = settings?.mapsUrl || STORE_CONFIG.mapsUrl;
  const businessHours = settings?.businessHours || STORE_CONFIG.businessHours;
  const whatsappNumber = settings?.whatsappNumber || STORE_CONFIG.whatsappNumber;
  const whatsappDisplay = settings?.whatsappDisplay || STORE_CONFIG.whatsappDisplay;
  const whatsappUrl = buildWhatsAppDirectLink(whatsappNumber);
  const telUrl = `tel:+${whatsappNumber.replace(/\D/g, '')}`;
  const email = settings?.email || STORE_CONFIG.email;
  const emailUrl = `mailto:${email}`;
  const instagramHandle = settings?.instagramHandle || STORE_CONFIG.instagramHandle;
  const instagramUrl = settings?.instagramUrl || STORE_CONFIG.instagramUrl;
  const facebookName = settings?.facebookName || STORE_CONFIG.facebookName;
  const facebookUrl = settings?.facebookUrl || STORE_CONFIG.facebookUrl;

  return (
    <section
      id="contacto"
      aria-labelledby="contact-section-title"
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pt-8 sm:pt-10"
    >
      <div className="card-surface p-6 sm:p-8 border-t-4 border-t-agro">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-agro block">
              Atención directa y canales oficiales
            </span>
            <h2
              id="contact-section-title"
              className="font-display font-extrabold text-xl sm:text-2xl text-charcoal"
            >
              Consultá precios por bulto, disponibilidad y novedades
            </h2>
            <p className="text-xs sm:text-sm text-slate-body leading-relaxed">
              Escribinos por WhatsApp, llamanos o visitanos en mostrador. Seguinos en nuestras redes oficiales para enterarte de reposiciones y promociones vigentes.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-charcoal">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold hover:text-agro transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-agro shrink-0" aria-hidden="true" />
                {address}
              </a>
              <span className="inline-flex items-center gap-1.5 text-slate-body">
                <Clock className="w-3.5 h-3.5 text-agro shrink-0" aria-hidden="true" />
                {businessHours}
              </span>
            </div>
          </div>

          {/* Official Channels Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:w-[460px] shrink-0">
            {/* Official WhatsApp */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:col-span-2 flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-agro hover:bg-agro-800 text-white transition-colors shadow-sm group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#25D366] text-[#072C16] flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-limeleaf-100 block">
                    Atención directa
                  </span>
                  <span className="font-display font-bold text-sm sm:text-base text-white block truncate">
                    WhatsApp
                  </span>
                </div>
              </div>
              <span className="text-xs font-display font-extrabold px-3.5 py-1.5 rounded-full bg-limeleaf text-agro-900 group-hover:bg-limeleaf-400 transition-colors shrink-0">
                Escribir ahora
              </span>
            </a>

            {/* Official Instagram */}
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#1C211D] hover:bg-agro border border-[#2C332D] hover:border-agro text-white transition-colors group"
            >
              <span className="w-9 h-9 rounded-xl bg-[#131714] border border-white/10 flex items-center justify-center shrink-0">
                <InstagramIcon className="w-4 h-4 text-limeleaf group-hover:text-white transition-colors" />
              </span>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-limeleaf-100 block">
                  Instagram
                </span>
                <span className="text-xs font-semibold text-white block truncate">
                  {instagramHandle}
                </span>
              </div>
            </a>

            {/* Official Facebook */}
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#1C211D] hover:bg-agro border border-[#2C332D] hover:border-agro text-white transition-colors group"
            >
              <span className="w-9 h-9 rounded-xl bg-[#131714] border border-white/10 flex items-center justify-center shrink-0">
                <FacebookIcon className="w-4 h-4 text-limeleaf group-hover:text-white transition-colors" />
              </span>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-limeleaf-100 block">
                  Facebook
                </span>
                <span className="text-xs font-semibold text-white block truncate">
                  {facebookName}
                </span>
              </div>
            </a>

            {/* Official Email */}
            <a
              href={emailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:col-span-2 flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-alabaster hover:bg-white border border-border hover:border-agro text-xs text-charcoal transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <Mail className="w-3.5 h-3.5 text-agro shrink-0" aria-hidden="true" />
                Correo electrónico oficial
              </span>
              <span className="font-medium underline underline-offset-2 truncate">
                {email}
              </span>
            </a>

            {/* Direct Phone */}
            <a
              href={telUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:col-span-2 flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-alabaster hover:bg-white border border-border hover:border-agro text-xs text-charcoal transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <Phone className="w-3.5 h-3.5 text-terracotta shrink-0" aria-hidden="true" />
                Llamar por teléfono
              </span>
              <span className="font-mono-tabular font-bold">
                {whatsappDisplay}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
