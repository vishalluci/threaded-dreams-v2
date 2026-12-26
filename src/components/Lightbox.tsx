import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { WorkItem } from '../types';
import { formatPrice, isSafeHttpUrl } from '../lib/constants';
import { SafeImage } from './SafeImage';

interface LightboxProps {
  work: WorkItem | null;
  onClose: () => void;
  onOrder: (work: WorkItem) => void;
}

export function Lightbox({ work, onClose, onOrder }: LightboxProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const images = (work?.images || []).filter(isSafeHttpUrl);

  useEffect(() => {
    setActiveIndex(0);
  }, [work?.id]);

  useEffect(() => {
    if (!work) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [work, images.length, onClose]);

  const currentSrc = images[activeIndex] || '';

  return (
    <AnimatePresence>
      {work && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3d2c4d]/55 p-3 backdrop-blur-sm sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative grid max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-[#fcf8fb] shadow-2xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#3d2c4d] shadow-sm transition-colors hover:bg-white hover:text-[#d1588f]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex flex-col bg-[#f5eef3] md:col-span-7">
              <div className="relative aspect-[4/3] w-full overflow-hidden md:aspect-auto md:min-h-[380px] md:flex-1">
                <SafeImage
                  src={currentSrc}
                  alt={`${work.title} photo ${activeIndex + 1}`}
                  fallbackTitle={work.title}
                  className="h-full w-full object-cover"
                />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
                      }
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#3d2c4d] shadow-sm transition-colors hover:bg-white hover:text-[#d1588f]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#3d2c4d] shadow-sm transition-colors hover:bg-white hover:text-[#d1588f]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto border-t border-[#3d2c4d]/8 bg-white/75 p-3">
                  {images.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                        idx === activeIndex
                          ? 'border-[#d1588f] opacity-100'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <SafeImage src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between overflow-y-auto p-6 md:col-span-5 md:p-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#3d2c4d]/65">
                  <span>{work.category}</span>
                  {images.length > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {activeIndex + 1} / {images.length}
                      </span>
                    </>
                  )}
                  {work.soldOut && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#d1588f]">Currently sold out</span>
                    </>
                  )}
                </div>

                <h2
                  id="lightbox-title"
                  className="font-display text-2xl font-semibold leading-tight text-[#3d2c4d] sm:text-3xl"
                >
                  {work.title}
                </h2>

                <p className="text-lg font-semibold tabular-nums text-[#d1588f]">
                  {formatPrice(work.price, work.priceIsFrom)}
                </p>

                {work.description && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#3d2c4d]/82">
                    {work.description}
                  </p>
                )}

                {work.soldOut && (
                  <p className="rounded-xl bg-[#b99be0]/15 px-3.5 py-2.5 text-xs leading-relaxed text-[#3d2c4d]/85">
                    This piece is currently sold out, or you can request a similar customised order below.
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-[#3d2c4d]/10 space-y-3">
                <button
                  type="button"
                  onClick={() => onOrder(work)}
                  className="w-full rounded-full bg-[#d1588f] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e]"
                >
                  {work.soldOut ? 'Request custom piece' : 'Order this'}
                </button>
                <p className="text-center text-xs text-[#3d2c4d]/60">
                  Handmade to order in colours of your choice
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
