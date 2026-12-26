import { useState } from 'react';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import type { Product, StoreSettings } from '@/types/domain';
import { ProductCard } from '@/components/store/ProductCard';
import { WhatsAppIcon } from '@/components/icons/BrandIcons';
import { buildWhatsAppDirectLink } from '@/utils/format';

interface FeaturedMediaBannerProps {
  featuredProduct: Product;
  settings: StoreSettings;
  onOpenDetail: (product: Product) => void;
  onExploreGranja: () => void;
}

const VIDEOS = [
  {
    id: 'enercop',
    label: 'Stock Enercop y Pollitos',
    src: '/videos/local-enercop-pollitos.mp4',
    poster: '/imagenes/local-stock-deposito.jpeg',
  },
  {
    id: 'pollitos',
    label: 'Pollitos en Mostrador',
    src: '/videos/local-granja-pollitos.mp4',
    poster: '/imagenes/local-pollitos-bebederos.jpeg',
  },
];

export function FeaturedMediaBanner({
  featuredProduct,
  settings,
  onOpenDetail,
  onExploreGranja,
}: FeaturedMediaBannerProps) {
  const [selectedVideoIdx, setSelectedVideoIdx] = useState(0);
  const currentVideo = VIDEOS[selectedVideoIdx];

  return (
    <section
      aria-labelledby="featured-media-heading"
      className="max-w-[1520px] mx-auto px-3 xs:px-4 sm:px-6 lg:px-8 xl:px-10 pt-6 sm:pt-10 pb-6"
    >
      <div className="rounded-3xl bg-agro text-white overflow-hidden shadow-card border border-agro-800">
        <div className="p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Video Player & Store Showcase */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-display font-bold uppercase tracking-wider text-limeleaf-100">
              <Sparkles className="w-3.5 h-3.5 text-limeleaf" />
              <span>Desde nuestro local en Leandro N. Alem</span>
            </div>

            <div className="space-y-2">
              <h2
                id="featured-media-heading"
                className="font-display font-extrabold text-2xl sm:text-3xl text-white leading-tight"
              >
                Nutrición real para granja, criadero y mascotas todos los días
              </h2>
              <p className="text-xs sm:text-sm text-agro-100 leading-relaxed max-w-2xl">
                Stock permanente en bolsas de 25 kg línea Enercop (UAA), pollitos parrilleros y ponedoras, bebederos, comederos y alimento balanceado fraccionado al instante.
              </p>
            </div>

            {/* Video Frame + Switcher */}
            <div className="space-y-2.5">
              <div className="relative rounded-2xl overflow-hidden bg-black/40 border border-white/15 aspect-video max-h-[340px] w-full">
                <video
                  key={currentVideo.src}
                  src={currentVideo.src}
                  poster={currentVideo.poster}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                >
                  Tu navegador no soporta video HTML5.
                </video>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {VIDEOS.map((vid, idx) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setSelectedVideoIdx(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-display font-bold transition-colors ${
                        selectedVideoIdx === idx
                          ? 'bg-limeleaf text-agro-900'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      }`}
                    >
                      <Play className="w-3 h-3 shrink-0" />
                      <span>{vid.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExploreGranja}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-display font-bold transition-colors"
                  >
                    <span>Ver línea Granja</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={buildWhatsAppDirectLink(settings.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1EB957] text-[#072C16] text-xs font-display font-extrabold transition-colors"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>Consultar</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Direct Featured Product Card (like Fluramax card in elgalpon.ar) */}
          <div className="lg:col-span-5">
            <div className="bg-surface/10 rounded-3xl p-3 sm:p-4 border border-white/15">
              <div className="flex items-center justify-between px-1 pb-2.5">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-limeleaf-100">
                  Producto recomendado del día
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-limeleaf text-agro-900 text-[10px] font-display font-extrabold">
                  Mostrador
                </span>
              </div>
              <div className="text-charcoal">
                <ProductCard
                  product={featuredProduct}
                  settings={settings}
                  onOpenDetail={onOpenDetail}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
