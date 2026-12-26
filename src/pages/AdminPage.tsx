import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { ArrowLeft, Loader2, LogOut } from 'lucide-react';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { BUSINESS, isSafeHttpUrl } from '../lib/constants';
import type { AnnouncementItem, OrderItem, OrderStatus, WorkItem } from '../types';
import { SetupBanner } from '../components/SetupBanner';
import { OrdersTab } from '../components/admin/OrdersTab';
import { WorkFormTab } from '../components/admin/WorkFormTab';
import { MyWorkTab } from '../components/admin/MyWorkTab';
import { AnnouncementsTab } from '../components/admin/AnnouncementsTab';

type AdminTab = 'orders' | 'add' | 'works' | 'announcements';

function getMillis(ts?: { toMillis?: () => number; seconds?: number } | null): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

export function AdminPage() {
  const [authChecking, setAuthChecking] = useState(isFirebaseConfigured);
  const [adminUser, setAdminUser] = useState<User | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [editingWork, setEditingWork] = useState<WorkItem | null>(null);

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const [works, setWorks] = useState<WorkItem[]>([]);
  const [worksLoading, setWorksLoading] = useState(false);
  const [worksError, setWorksError] = useState('');

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [annLoading, setAnnLoading] = useState(false);
  const [annError, setAnnError] = useState('');

  // Verify existing Firebase session against admins/{uid}
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthChecking(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAdminUser(null);
        setAuthChecking(false);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db!, 'admins', user.uid));
        if (adminSnap.exists()) {
          setAdminUser(user);
        } else {
          await signOut(auth!);
          setAdminUser(null);
          setLoginError('This account does not have admin access.');
        }
      } catch {
        await signOut(auth!);
        setAdminUser(null);
        setLoginError('Could not verify admin access. Please try signing in again.');
      } finally {
        setAuthChecking(false);
      }
    });

    return () => unsub();
  }, []);

  // Subscribe to live Firestore collections once verified as admin
  useEffect(() => {
    if (!adminUser || !db) {
      setOrders([]);
      setWorks([]);
      setAnnouncements([]);
      return;
    }

    setOrdersLoading(true);
    setWorksLoading(true);
    setAnnLoading(true);

    const unsubOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list: OrderItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: typeof data.name === 'string' ? data.name : '',
              phone: typeof data.phone === 'string' ? data.phone : '',
              item: typeof data.item === 'string' ? data.item : '',
              workId: typeof data.workId === 'string' ? data.workId : '',
              quantity: typeof data.quantity === 'number' ? data.quantity : 1,
              colours: typeof data.colours === 'string' ? data.colours : '',
              neededBy: typeof data.neededBy === 'string' ? data.neededBy : '',
              city: typeof data.city === 'string' ? data.city : '',
              details: typeof data.details === 'string' ? data.details : '',
              status: (typeof data.status === 'string' ? data.status : 'new') as OrderStatus,
              createdAt: data.createdAt ?? null,
            };
          })
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));

        setOrders(list);
        setOrdersError('');
        setOrdersLoading(false);
      },
      () => {
        setOrdersError('Could not load orders. Please verify Firestore rules.');
        setOrdersLoading(false);
      }
    );

    const unsubWorks = onSnapshot(
      collection(db, 'works'),
      (snap) => {
        const list: WorkItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: typeof data.title === 'string' ? data.title : 'Untitled',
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
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));

        setWorks(list);
        setWorksError('');
        setWorksLoading(false);
      },
      () => {
        setWorksError('Could not load your gallery items.');
        setWorksLoading(false);
      }
    );

    const unsubAnn = onSnapshot(
      collection(db, 'announcements'),
      (snap) => {
        const list: AnnouncementItem[] = snap.docs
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
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));

        setAnnouncements(list);
        setAnnError('');
        setAnnLoading(false);
      },
      () => {
        setAnnError('Could not load announcements.');
        setAnnLoading(false);
      }
    );

    return () => {
      unsubOrders();
      unsubWorks();
      unsubAnn();
    };
  }, [adminUser]);

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'new').length,
    [orders]
  );

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!isFirebaseConfigured || !auth || !db) {
      setLoginError('Firebase environment variables are not configured yet.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setLoginError('Please enter your email and password.');
      return;
    }

    setLoginLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const adminDoc = await getDoc(doc(db, 'admins', cred.user.uid));
      if (!adminDoc.exists()) {
        await signOut(auth);
        setAdminUser(null);
        setLoginError('Access denied: this account is not listed in admins.');
        return;
      }
      setAdminUser(cred.user);
      setPassword('');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setLoginError('Incorrect email or password.');
      } else if (code === 'auth/too-many-requests') {
        setLoginError('Too many failed attempts. Please wait a moment and try again.');
      } else {
        setLoginError('Sign in failed. Please check your details and try again.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth);
    setAdminUser(null);
    setEditingWork(null);
    setActiveTab('orders');
  };

  const handleStartEdit = (work: WorkItem) => {
    setEditingWork(work);
    setActiveTab('add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWorkSaved = () => {
    if (editingWork) {
      setEditingWork(null);
      setActiveTab('works');
    }
  };

  return (
    <div className="min-h-screen bg-[#fcf8fb] text-[#3d2c4d] watercolor-backdrop">
      <header className="sticky top-0 z-30 border-b border-[#3d2c4d]/8 bg-[#fcf8fb]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="font-script text-2xl font-bold leading-none text-[#d1588f] whitespace-nowrap shrink-0"
            >
              {BUSINESS.name}
            </Link>
            <span className="hidden text-sm font-semibold text-[#3d2c4d]/55 sm:inline">
              · Admin
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3d2c4d]/15 bg-white px-4 py-2 text-xs font-semibold text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              View shop
            </Link>
            {adminUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3d2c4d] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2f213c] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {!isFirebaseConfigured ? (
          <div className="space-y-6">
            <SetupBanner />
            <div className="mx-auto max-w-md rounded-3xl border border-[#3d2c4d]/10 bg-white/90 p-8 text-center shadow-sm">
              <h1 className="font-display text-2xl font-semibold text-[#3d2c4d]">Admin login</h1>
              <p className="mt-2 text-sm text-[#3d2c4d]/70">
                Add your Firebase and Cloudinary environment variables to unlock the admin studio.
              </p>
            </div>
          </div>
        ) : authChecking ? (
          <div className="flex min-h-[45vh] items-center justify-center">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#3d2c4d]/70">
              <Loader2 className="h-5 w-5 animate-spin text-[#d1588f]" aria-hidden="true" />
              Checking session...
            </div>
          </div>
        ) : !adminUser ? (
          <div className="mx-auto mt-6 max-w-md rounded-3xl border border-[#3d2c4d]/10 bg-white/95 p-7 shadow-sm sm:p-9">
            <h1 className="font-script text-4xl font-bold text-[#d1588f]">Welcome back</h1>
            <p className="mt-1 text-sm text-[#3d2c4d]/72">
              Sign in with your admin email and password to manage orders, creations, and studio notes.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-sm font-semibold text-[#3d2c4d]">
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-sm font-semibold text-[#3d2c4d]">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
                >
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full rounded-full bg-[#d1588f] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] disabled:opacity-60"
              >
                {loginLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="font-script text-4xl font-bold text-[#d1588f]">Studio dashboard</h1>
              <p className="mt-1 text-sm text-[#3d2c4d]/68">
                Signed in as {adminUser.email}
              </p>
            </div>

            {/* Admin Navigation Tabs */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'orders'}
                onClick={() => setActiveTab('orders')}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'orders'
                    ? 'bg-[#d1588f] text-white shadow-sm'
                    : 'border border-[#3d2c4d]/12 bg-white text-[#3d2c4d]/80 hover:border-[#b99be0]'
                }`}
              >
                <span>Orders</span>
                {newOrdersCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      activeTab === 'orders'
                        ? 'bg-white text-[#d1588f]'
                        : 'bg-[#d1588f] text-white'
                    }`}
                  >
                    {newOrdersCount} new
                  </span>
                )}
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'add'}
                onClick={() => setActiveTab('add')}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'add'
                    ? 'bg-[#d1588f] text-white shadow-sm'
                    : 'border border-[#3d2c4d]/12 bg-white text-[#3d2c4d]/80 hover:border-[#b99be0]'
                }`}
              >
                {editingWork ? 'Edit work' : 'Add work'}
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'works'}
                onClick={() => setActiveTab('works')}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'works'
                    ? 'bg-[#d1588f] text-white shadow-sm'
                    : 'border border-[#3d2c4d]/12 bg-white text-[#3d2c4d]/80 hover:border-[#b99be0]'
                }`}
              >
                My work
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'announcements'}
                onClick={() => setActiveTab('announcements')}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'announcements'
                    ? 'bg-[#d1588f] text-white shadow-sm'
                    : 'border border-[#3d2c4d]/12 bg-white text-[#3d2c4d]/80 hover:border-[#b99be0]'
                }`}
              >
                Announcements
              </button>
            </div>

            {activeTab === 'orders' && (
              <OrdersTab orders={orders} loading={ordersLoading} error={ordersError} />
            )}

            {activeTab === 'add' && (
              <WorkFormTab
                editingWork={editingWork}
                onCancelEdit={() => {
                  setEditingWork(null);
                  setActiveTab('works');
                }}
                onSaved={handleWorkSaved}
              />
            )}

            {activeTab === 'works' && (
              <MyWorkTab
                works={works}
                loading={worksLoading}
                error={worksError}
                onEdit={handleStartEdit}
              />
            )}

            {activeTab === 'announcements' && (
              <AnnouncementsTab
                announcements={announcements}
                loading={annLoading}
                error={annError}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
