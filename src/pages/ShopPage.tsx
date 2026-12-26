import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, Megaphone, Menu, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { getOptimizedCloudinaryUrl } from '../lib/cloudinary';
import {
  BUSINESS,
  CATEGORIES,
  HERO_CHIPS,
  buildWhatsAppLink,
  formatDate,
  formatPrice,
  isSafeHttpUrl,
} from '../lib/constants';
import type { AnnouncementItem, WorkItem } from '../types';
import { SetupBanner } from '../components/SetupBanner';
import { SafeImage } from '../components/SafeImage';
import { Lightbox } from '../components/Lightbox';
import { OrderForm, type SelectedOrderWork } from '../components/OrderForm';
import { InstagramIcon, WhatsAppIcon } from '../components/Icons';

function getTimestampMillis(ts?: { toMillis?: () => number; seconds?: number } | null): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

const EASE_SETTLE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ShopPage() {
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [worksLoading, setWorksLoading] = useState(isFirebaseConfigured);
  const [worksError, setWorksError] = useState('');

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxWork, setLightboxWork] = useState<WorkItem | null>(null);
  const [selectedOrderWork, setSelectedOrderWork] = useState<SelectedOrderWork | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setWorksLoading(false);
      return;
    }

    // Query only non-hidden works to respect strict public Firestore rules,
    // and sort by createdAt descending client-side (avoids composite index requirement).
    const worksQuery = query(collection(db, 'works'), where('hidden', '==', false));
    const unsubWorks = onSnapshot(
      worksQuery,
      (snapshot) => {
        const list: WorkItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: typeof data.title === 'string' ? data.title : 'Untitled creation',
              category: typeof data.category === 'string' ? data.category : 'Custom Orders',
              price: typeof data.price === 'number' ? data.price : null,
              priceIsFrom: Boolean(data.priceIsFrom),
              description: typeof data.description === 'string' ? data.description : '',
              images: Array.isArray(data.images)
                ? data.images.filter((u): u is string => typeof u === 'string' && isSafeHttpUrl(u))
                : [],
              soldOut: Boolean(data.soldOut),
              hidden: Boolean(data.hidden),
              createdAt: data.createdAt ?? null,
            };
          })
          .filter((item) => !item.hidden)
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));

        setWorks(list);
        setWorksError('');
        setWorksLoading(false);
      },
      () => {
        setWorksError('Could not load the gallery right now. Please refresh or check back soon.');
        setWorksLoading(false);
      }
    );

    const annQuery = query(collection(db, 'announcements'), where('active', '==', true));
    const unsubAnnouncements = onSnapshot(
      annQuery,
      (snapshot) => {
        const list: AnnouncementItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: typeof data.title === 'string' ? data.title : '',
              body: typeof data.body === 'string' ? data.body : '',
              active: Boolean(data.active),
              createdAt: data.createdAt ?? null,
            };
          })
          .filter((a) => a.active && (a.title || a.body))
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt))
          .slice(0, 3);

        setAnnouncements(list);
      },
      () => {
        setAnnouncements([]);
      }
    );

    return () => {
      unsubWorks();
      unsubAnnouncements();
    };
  }, []);

  const filteredWorks = useMemo(() => {
    if (selectedCategory === 'All') return works;
    return works.filter((w) => w.category === selectedCategory);
  }, [works, selectedCategory]);

  // Up to 3 newest non-hidden works that have at least one image (works are already sorted createdAt desc)
  const heroWorks = useMemo(
    () => works.filter((w) => w.images.length > 0).slice(0, 3),
    [works]
  );

  const showRealHeroPhotos = isFirebaseConfigured && !worksLoading && heroWorks.length > 0;

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleChipClick = (category: string) => {
    setSelectedCategory(category);
    scrollToSection('gallery');
  };

  const handleOrderFromLightbox = (work: WorkItem) => {
    setSelectedOrderWork({ id: work.id, title: work.title });
    setLightboxWork(null);
    setTimeout(() => {
      scrollToSection('order');
    }, 120);
  };

  const generalWhatsApp = buildWhatsAppLink(
    `Hi Sneha! I discovered ${BUSINESS.name} and would love to ask about a crochet piece.`
  );

  return (
    <div className="min-h-screen bg-[#fcf8fb] text-[#3d2c4d] watercolor-backdrop">
      {/* Sticky Header (3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-[#3d2c4d]/8 bg-[#fcf8fb]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-script text-2xl font-bold leading-none text-[#d1588f] whitespace-nowrap shrink-0 sm:text-[1.7rem]"
          >
            {BUSINESS.name}
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-semibold text-[#3d2c4d]/80 md:flex"
          >
            <button
              type="button"
              onClick={() => scrollToSection('gallery')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#d1588f]"
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('story')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#d1588f]"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('order')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#d1588f]"
            >
              Order
            </button>
            <Link
              to="/admin"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#d1588f]"
            >
              Admin
            </Link>
          </nav>

          {/* Zone 3: Primary action + mobile toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('order')}
              className="hidden rounded-full bg-[#d1588f] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] whitespace-nowrap shrink-0 sm:inline-flex"
            >
              Order Now
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-[#3d2c4d]/8 bg-[#fcf8fb] md:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-3 text-sm font-semibold text-[#3d2c4d]">
                <button
                  type="button"
                  onClick={() => scrollToSection('gallery')}
                  className="rounded-xl px-3 py-2.5 text-left hover:bg-[#b99be0]/15"
                >
                  Gallery
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('story')}
                  className="rounded-xl px-3 py-2.5 text-left hover:bg-[#b99be0]/15"
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('order')}
                  className="rounded-xl px-3 py-2.5 text-left hover:bg-[#b99be0]/15"
                >
                  Order
                </button>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-left hover:bg-[#b99be0]/15"
                >
                  Admin
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        {/* Missing env setup notice (shown only if any VITE_ variable is empty) */}
        {!isFirebaseConfigured && (
          <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
            <SetupBanner />
          </div>
        )}

        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:pt-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_SETTLE }}
              className="relative z-10 lg:col-span-6"
            >
              <p className="mb-3 text-sm font-semibold text-[#3d2c4d]/70">
                Handmade by {BUSINESS.maker} · {BUSINESS.location}
              </p>

              <h1
                className="font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#3d2c4d] sm:text-5xl lg:text-[3.65rem]"
                style={{ textWrap: 'balance' }}
              >
                Crafting{' '}
                <span className="relative inline-block whitespace-nowrap text-[#d1588f]">
                  happiness
                  {/* Self-drawing dashed stitch underline */}
                  <svg
                    viewBox="0 0 240 22"
                    fill="none"
                    aria-hidden="true"
                    className="absolute -bottom-2 left-0 w-full overflow-visible"
                  >
                    <motion.path
                      d="M4 14 Q 64 3, 122 12 T 236 10"
                      stroke="#d1588f"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeDasharray="7 8"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.9 }}
                      transition={{ duration: 1.15, delay: 0.35, ease: 'easeInOut' }}
                    />
                  </svg>
                </span>{' '}
                in every chain
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-[#3d2c4d]/80 sm:text-[1.05rem]">
                Thoughtfully crocheted gifts, forever bouquets, festive Laddu Gopal poshak, and
                custom keepsakes — stitched one loop at a time in colours made just for you.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('gallery')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#d1588f] px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] whitespace-nowrap"
                >
                  Browse creations
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={generalWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#6f9a6a]/45 bg-white/80 px-5 py-3 text-sm font-semibold text-[#4e734a] transition-colors hover:bg-[#6f9a6a]/10 whitespace-nowrap"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#6f9a6a]" />
                  WhatsApp
                </a>
                <a
                  href={BUSINESS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#3d2c4d]/15 bg-white/80 px-5 py-3 text-sm font-semibold text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 whitespace-nowrap"
                >
                  <InstagramIcon className="h-4 w-4 text-[#d1588f]" />
                  Instagram
                </a>
              </div>
            </motion.div>

            {/* Right Breathing Watercolour Circle & Floating Product Cards */}
            <div className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center lg:col-span-6 lg:max-w-[500px]">
              {/* Slowly breathing watercolour circle */}
              <motion.div
                aria-hidden="true"
                animate={{ scale: [1, 1.07, 1], opacity: [0.72, 0.92, 0.72] }}
                transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-6 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle at 32% 30%, rgba(209,88,143,0.22), rgba(185,155,224,0.28) 46%, rgba(159,186,240,0.24) 76%, transparent 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-10 rounded-full border border-dashed border-[#b99be0]/55"
              />

              {!showRealHeroPhotos ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.7, delay: 0.15, ease: EASE_SETTLE }}
                  className="relative z-10 flex flex-col items-center justify-center px-10 text-center"
                >
                  <p className="font-script text-4xl font-bold leading-tight text-[#d1588f] sm:text-5xl">
                    Threaded dreams
                  </p>
                  <p className="mt-2 font-script text-2xl font-semibold text-[#3d2c4d]/80 sm:text-3xl">
                    by Sneha Purohit
                  </p>
                </motion.div>
              ) : (
                <>
                  {/* Main floating card: newest work */}
                  <motion.button
                    type="button"
                    onClick={() => setLightboxWork(heroWorks[0])}
                    aria-label={`View ${heroWorks[0].title}`}
                    initial={{ opacity: 0, y: 24, rotate: -2 }}
                    animate={{
                      opacity: 1,
                      y: [0, -10, 0],
                      rotate: [-2, -0.8, -2],
                    }}
                    whileHover={{ scale: 1.03 }}
                    transition={{
                      opacity: { duration: 0.7, delay: 0.15, ease: EASE_SETTLE },
                      y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                      rotate: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                      scale: { duration: 0.2 },
                    }}
                    className="group relative z-10 w-[68%] overflow-hidden rounded-3xl bg-white p-2 text-left shadow-xl shadow-[#3d2c4d]/10 transition-shadow hover:shadow-2xl hover:shadow-[#3d2c4d]/15"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#f5eef3]">
                      <SafeImage
                        src={getOptimizedCloudinaryUrl(heroWorks[0].images[0])}
                        alt={heroWorks[0].title}
                        fallbackTitle={heroWorks[0].title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="truncate px-2 pb-1.5 pt-2.5 text-xs font-semibold text-[#3d2c4d]/85 group-hover:text-[#d1588f]">
                      {heroWorks[0].title}
                    </p>
                  </motion.button>

                  {/* Floating top-right card: 2nd newest work */}
                  {heroWorks[1] && (
                    <motion.button
                      type="button"
                      onClick={() => setLightboxWork(heroWorks[1])}
                      aria-label={`View ${heroWorks[1].title}`}
                      initial={{ opacity: 0, y: 18, rotate: 4 }}
                      animate={{
                        opacity: 1,
                        y: [0, -8, 0],
                        rotate: [4, 2.5, 4],
                      }}
                      whileHover={{ scale: 1.05 }}
                      transition={{
                        opacity: { duration: 0.7, delay: 0.3, ease: EASE_SETTLE },
                        y: { duration: 6.2, delay: 0.6, repeat: Infinity, ease: 'easeInOut' },
                        rotate: { duration: 6.2, delay: 0.6, repeat: Infinity, ease: 'easeInOut' },
                        scale: { duration: 0.2 },
                      }}
                      className="group absolute right-0 top-2 z-20 w-[38%] overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg shadow-[#3d2c4d]/12 transition-shadow hover:shadow-xl"
                    >
                      <div className="aspect-square overflow-hidden rounded-xl bg-[#f5eef3]">
                        <SafeImage
                          src={getOptimizedCloudinaryUrl(heroWorks[1].images[0])}
                          alt={heroWorks[1].title}
                          fallbackTitle={heroWorks[1].title}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                        />
                      </div>
                    </motion.button>
                  )}

                  {/* Floating bottom-left card: 3rd newest work */}
                  {heroWorks[2] && (
                    <motion.button
                      type="button"
                      onClick={() => setLightboxWork(heroWorks[2])}
                      aria-label={`View ${heroWorks[2].title}`}
                      initial={{ opacity: 0, y: 20, rotate: -4 }}
                      animate={{
                        opacity: 1,
                        y: [0, 8, 0],
                        rotate: [-4, -2.5, -4],
                      }}
                      whileHover={{ scale: 1.05 }}
                      transition={{
                        opacity: { duration: 0.7, delay: 0.42, ease: EASE_SETTLE },
                        y: { duration: 6.8, delay: 1, repeat: Infinity, ease: 'easeInOut' },
                        rotate: { duration: 6.8, delay: 1, repeat: Infinity, ease: 'easeInOut' },
                        scale: { duration: 0.2 },
                      }}
                      className="group absolute bottom-2 left-0 z-20 w-[39%] overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg shadow-[#3d2c4d]/12 transition-shadow hover:shadow-xl"
                    >
                      <div className="aspect-square overflow-hidden rounded-xl bg-[#f5eef3]">
                        <SafeImage
                          src={getOptimizedCloudinaryUrl(heroWorks[2].images[0])}
                          alt={heroWorks[2].title}
                          fallbackTitle={heroWorks[2].title}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                        />
                      </div>
                    </motion.button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Row of interactive quick chips */}
          <div className="mx-auto mt-12 max-w-5xl sm:mt-14">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {HERO_CHIPS.map((chip) => {
                const isActive = selectedCategory === chip.category;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleChipClick(chip.category)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap sm:text-[0.8125rem] ${
                      isActive
                        ? 'bg-[#3d2c4d] text-white shadow-sm'
                        : 'border border-[#3d2c4d]/12 bg-white/80 text-[#3d2c4d]/85 hover:border-[#d1588f]/45 hover:text-[#d1588f]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Scrolling Category Ticker */}
        <div
          aria-label="Handmade categories"
          className="marquee-wrapper overflow-hidden border-y border-[#3d2c4d]/8 bg-white/60 py-3.5"
        >
          <div className="animate-marquee flex w-max items-center gap-8 px-4">
            {[...CATEGORIES, ...CATEGORIES].map((cat, idx) => (
              <span
                key={`${cat}-${idx}`}
                className="flex items-center gap-8 whitespace-nowrap font-script text-xl text-[#3d2c4d]/75 sm:text-2xl"
              >
                <span>{cat}</span>
                <span aria-hidden="true" className="text-sm text-[#d1588f]/65">
                  ✦
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Latest 3 Active Announcements */}
        {announcements.length > 0 && (
          <section aria-labelledby="announcements-heading" className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="mb-5 flex items-center gap-2.5">
              <Megaphone className="h-5 w-5 text-[#d1588f]" aria-hidden="true" />
              <h2
                id="announcements-heading"
                className="font-script text-3xl font-bold text-[#3d2c4d]"
              >
                Studio notes
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {announcements.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#b99be0]/35 bg-white/85 p-5 shadow-sm"
                >
                  <div className="space-y-1.5">
                    {item.title && (
                      <h3 className="font-display text-lg font-semibold text-[#3d2c4d]">
                        {item.title}
                      </h3>
                    )}
                    {item.body && (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-[#3d2c4d]/80">
                        {item.body}
                      </p>
                    )}
                  </div>
                  {item.createdAt && (
                    <p className="mt-4 text-xs text-[#3d2c4d]/55">{formatDate(item.createdAt)}</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Gallery Section */}
        <section id="gallery" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-script text-4xl font-bold text-[#d1588f] sm:text-[2.75rem]">
                Handmade gallery
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#3d2c4d]/75 sm:text-base">
                Browse pieces made for happy homes and thoughtful gifting. Tap any piece to see all
                photos or request your own colour palette.
              </p>
            </div>
            {works.length > 0 && (
              <p className="text-sm font-medium tabular-nums text-[#3d2c4d]/60 whitespace-nowrap">
                {filteredWorks.length} {filteredWorks.length === 1 ? 'creation' : 'creations'}
              </p>
            )}
          </div>

          {/* Interactive category filter bar */}
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="mt-7 flex gap-2 overflow-x-auto pb-2"
          >
            {(['All', ...CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-[0.8125rem] ${
                    active
                      ? 'bg-[#d1588f] text-white shadow-sm'
                      : 'border border-[#3d2c4d]/12 bg-white/80 text-[#3d2c4d]/80 hover:border-[#b99be0] hover:text-[#3d2c4d]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Gallery Grid / States */}
          <div className="mt-8">
            {worksLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-3xl border border-[#3d2c4d]/8 bg-white/80"
                  >
                    <div className="aspect-[4/3] animate-pulse bg-[#b99be0]/15" />
                    <div className="space-y-2.5 p-5">
                      <div className="h-3 w-24 animate-pulse rounded bg-[#b99be0]/20" />
                      <div className="h-5 w-2/3 animate-pulse rounded bg-[#3d2c4d]/10" />
                      <div className="h-4 w-20 animate-pulse rounded bg-[#d1588f]/15" />
                    </div>
                  </div>
                ))}
              </div>
            ) : worksError ? (
              <div
                role="alert"
                className="rounded-3xl border border-[#d1588f]/25 bg-white/85 p-8 text-center text-sm text-[#3d2c4d]/85"
              >
                {worksError}
              </div>
            ) : !isFirebaseConfigured ? (
              <div className="rounded-3xl border border-[#3d2c4d]/10 bg-white/80 p-8 text-center sm:p-12">
                <p className="font-display text-xl font-semibold text-[#3d2c4d]">
                  Live gallery ready to connect
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#3d2c4d]/75">
                  Once your Firebase environment variables are added to <code className="rounded bg-[#b99be0]/20 px-1.5 py-0.5 font-mono text-xs">.env</code> or GitHub Secrets, every crochet piece you publish in the admin dashboard will appear here automatically.
                </p>
              </div>
            ) : filteredWorks.length === 0 ? (
              <div className="rounded-3xl border border-[#3d2c4d]/10 bg-white/80 p-10 text-center">
                <p className="font-display text-xl font-semibold text-[#3d2c4d]">
                  {selectedCategory === 'All'
                    ? 'New creations are on the hook'
                    : `No pieces in ${selectedCategory} yet`}
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#3d2c4d]/75">
                  You can always request a custom {selectedCategory === 'All' ? 'crochet piece' : selectedCategory.toLowerCase()} design using the order form below.
                </p>
                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className="mt-5 rounded-full border border-[#3d2c4d]/18 px-5 py-2 text-xs font-semibold text-[#3d2c4d] hover:bg-[#b99be0]/15"
                  >
                    View all categories
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredWorks.map((work) => (
                  <motion.button
                    key={work.id}
                    type="button"
                    onClick={() => setLightboxWork(work)}
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.2, ease: EASE_SETTLE }}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#3d2c4d]/8 bg-white text-left shadow-sm transition-shadow hover:shadow-lg hover:shadow-[#3d2c4d]/10"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f5eef3]">
                      <SafeImage
                        src={work.images[0] || ''}
                        alt={work.title}
                        fallbackTitle={work.title}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#3d2c4d]/60">
                          <span>{work.category}</span>
                          {work.soldOut && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#d1588f]">Sold out</span>
                            </>
                          )}
                          {work.images.length > 1 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{work.images.length} photos</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#3d2c4d] group-hover:text-[#d1588f] transition-colors">
                          {work.title}
                        </h3>
                      </div>

                      <p className="mt-3 text-[0.95rem] font-semibold tabular-nums text-[#3d2c4d]">
                        {formatPrice(work.price, work.priceIsFrom)}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Story / Craftsmanship Section */}
        <section id="story" className="scroll-mt-20 border-y border-[#3d2c4d]/8 bg-white/55 py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              {!showRealHeroPhotos ? (
                <div className="relative mx-auto flex aspect-square max-w-[360px] items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-4 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle at 32% 30%, rgba(209,88,143,0.22), rgba(185,155,224,0.28) 46%, rgba(159,186,240,0.24) 76%, transparent 100%)',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-8 rounded-full border border-dashed border-[#b99be0]/55"
                  />
                  <div className="relative z-10 px-8 text-center">
                    <p className="font-script text-3xl font-bold leading-tight text-[#d1588f] sm:text-4xl">
                      Threaded dreams
                    </p>
                    <p className="mt-1.5 font-script text-xl font-semibold text-[#3d2c4d]/80 sm:text-2xl">
                      by Sneha Purohit
                    </p>
                  </div>
                </div>
              ) : heroWorks.length === 1 ? (
                <button
                  type="button"
                  onClick={() => setLightboxWork(heroWorks[0])}
                  aria-label={`View ${heroWorks[0].title}`}
                  className="group block h-full min-h-[260px] w-full overflow-hidden rounded-3xl bg-[#f5eef3] shadow-sm"
                >
                  <SafeImage
                    src={getOptimizedCloudinaryUrl(heroWorks[0].images[0])}
                    alt={heroWorks[0].title}
                    fallbackTitle={heroWorks[0].title}
                    className="h-full min-h-[260px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </button>
              ) : (
                <div className="grid h-full grid-cols-12 gap-4">
                  <button
                    type="button"
                    onClick={() => setLightboxWork(heroWorks[0])}
                    aria-label={`View ${heroWorks[0].title}`}
                    className="group col-span-8 overflow-hidden rounded-3xl bg-[#f5eef3] shadow-sm"
                  >
                    <SafeImage
                      src={getOptimizedCloudinaryUrl(heroWorks[0].images[0])}
                      alt={heroWorks[0].title}
                      fallbackTitle={heroWorks[0].title}
                      className="h-full min-h-[240px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxWork(heroWorks[1])}
                    aria-label={`View ${heroWorks[1].title}`}
                    className="group col-span-4 overflow-hidden rounded-3xl bg-[#f5eef3] shadow-sm"
                  >
                    <SafeImage
                      src={getOptimizedCloudinaryUrl(heroWorks[1].images[0])}
                      alt={heroWorks[1].title}
                      fallbackTitle={heroWorks[1].title}
                      className="h-full min-h-[240px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center lg:col-span-5">
              <h2 className="font-script text-4xl font-bold text-[#d1588f]">
                Meet the maker
              </h2>
              <h3 className="mt-2 font-display text-2xl font-semibold leading-snug text-[#3d2c4d] sm:text-3xl">
                Every stitch is chosen for keepsakes that last
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#3d2c4d]/80 sm:text-base">
                I’m <strong>{BUSINESS.maker}</strong>, crafting customised crochet pieces by hand in{' '}
                {BUSINESS.location}. Whether it’s a tiny name keychain for a friend, a bouquet that
                never wilts, or a festive poshak for Laddu Gopal, every piece is crocheted slowly
                with soft cotton yarn and tailored to your favourite colours.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={generalWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#6f9a6a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#5e8759] whitespace-nowrap"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
                <a
                  href={BUSINESS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#3d2c4d]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 whitespace-nowrap"
                >
                  <InstagramIcon className="h-4 w-4 text-[#d1588f]" />
                  @{BUSINESS.instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Order Form Section */}
        <section id="order" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-8 text-center">
            <h2 className="font-script text-4xl font-bold text-[#d1588f] sm:text-[2.75rem]">
              Order a custom piece
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#3d2c4d]/78 sm:text-base">
              Share what you have in mind, your preferred colours, and when you need it. We’ll save
              your enquiry and help you confirm everything on WhatsApp.
            </p>
          </div>

          <OrderForm
            selectedWork={selectedOrderWork}
            onClearSelectedWork={() => setSelectedOrderWork(null)}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#3d2c4d]/10 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 text-center sm:flex-row sm:px-6 sm:text-left">
          <div>
            <p className="font-script text-2xl font-bold text-[#d1588f]">{BUSINESS.name}</p>
            <p className="mt-1 text-xs text-[#3d2c4d]/68">
              {BUSINESS.tagline} · {BUSINESS.location}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm font-semibold text-[#3d2c4d]/78">
            <a
              href={generalWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#6f9a6a]"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#6f9a6a]" />
              WhatsApp
            </a>
            <a
              href={BUSINESS.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#d1588f]"
            >
              <InstagramIcon className="h-4 w-4 text-[#d1588f]" />
              Instagram
            </a>
            <Link to="/admin" className="transition-colors hover:text-[#d1588f]">
              Admin
            </Link>
          </div>
        </div>
        <div className="border-t border-[#3d2c4d]/6 px-4 py-4 text-center text-xs text-[#3d2c4d]/55">
          © {new Date().getFullYear()} {BUSINESS.name} by {BUSINESS.maker}
        </div>
      </footer>

      {/* Lightbox Modal */}
      <Lightbox
        work={lightboxWork}
        onClose={() => setLightboxWork(null)}
        onOrder={handleOrderFromLightbox}
      />

      {/* Floating WhatsApp Button */}
      <a
        href={generalWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message Threaded Dreams on WhatsApp"
        className="fixed bottom-5 right-5 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[#6f9a6a] text-white shadow-lg shadow-[#3d2c4d]/20 transition-transform hover:scale-105 hover:bg-[#5e8759]"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>
    </div>
  );
}
