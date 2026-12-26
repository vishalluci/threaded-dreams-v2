import { useMemo, useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Phone, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { BUSINESS, ORDER_STATUSES, buildWhatsAppLink, formatDate } from '../../lib/constants';
import type { OrderItem, OrderStatus } from '../../types';
import { WhatsAppIcon } from '../Icons';

interface OrdersTabProps {
  orders: OrderItem[];
  loading: boolean;
  error: string;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: 'bg-[#d1588f]/15 text-[#b13870] border-[#d1588f]/30',
  confirmed: 'bg-[#9fbaf0]/25 text-[#2d4e8d] border-[#9fbaf0]/45',
  'in progress': 'bg-[#b99be0]/25 text-[#543a7d] border-[#b99be0]/45',
  ready: 'bg-[#6f9a6a]/20 text-[#3c6538] border-[#6f9a6a]/40',
  delivered: 'bg-[#3d2c4d]/8 text-[#3d2c4d]/75 border-[#3d2c4d]/15',
  cancelled: 'bg-[#3d2c4d]/6 text-[#3d2c4d]/55 border-[#3d2c4d]/15',
};

export function OrdersTab({ orders, loading, error }: OrdersTabProps) {
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
  }, [orders, filter]);

  const openCount = useMemo(
    () => orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length,
    [orders]
  );

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (!db) return;
    setActionError('');
    setUpdatingId(orderId);
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: nextStatus });
    } catch {
      setActionError('Could not update order status. Please check your permissions and try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (orderId: string) => {
    if (!db) return;
    setActionError('');
    setUpdatingId(orderId);
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setConfirmDeleteId(null);
    } catch {
      setActionError('Could not delete this order. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl bg-white/75 border border-[#3d2c4d]/8" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white p-1 border border-[#3d2c4d]/10 shadow-sm">
          <button
            type="button"
            onClick={() => setFilter('open')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
              filter === 'open'
                ? 'bg-[#3d2c4d] text-white'
                : 'text-[#3d2c4d]/75 hover:text-[#3d2c4d]'
            }`}
          >
            Open ({openCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
              filter === 'all'
                ? 'bg-[#3d2c4d] text-white'
                : 'text-[#3d2c4d]/75 hover:text-[#3d2c4d]'
            }`}
          >
            All ({orders.length})
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
        >
          {error || actionError}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#3d2c4d]/10 bg-white/85 p-10 text-center text-sm text-[#3d2c4d]/75">
          {filter === 'open' ? 'No open orders right now.' : 'No orders received yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const replyMessage = `Hi ${order.name}! Thank you for reaching out to ${BUSINESS.name} about "${order.item}" (qty ${order.quantity}).`;
            const waHref = buildWhatsAppLink(replyMessage, order.phone);
            const cleanTel = order.phone.replace(/[^\d+]/g, '');
            const isBusy = updatingId === order.id;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-[#3d2c4d]/10 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#3d2c4d]/60">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-semibold capitalize ${
                          STATUS_STYLE[order.status] || STATUS_STYLE.new
                        }`}
                      >
                        {order.status}
                      </span>
                      {order.createdAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(order.createdAt)}</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-semibold text-[#3d2c4d]">
                      {order.item}
                    </h3>

                    <p className="text-sm font-semibold text-[#3d2c4d]/85">
                      {order.name} ·{' '}
                      <span className="tabular-nums font-medium text-[#3d2c4d]/75">
                        {order.phone}
                      </span>
                    </p>
                  </div>

                  <div className="shrink-0">
                    <label htmlFor={`status-${order.id}`} className="sr-only">
                      Order status for {order.name}
                    </label>
                    <select
                      id={`status-${order.id}`}
                      value={order.status}
                      disabled={isBusy}
                      onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className="rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-3 py-2 text-xs font-semibold capitalize text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20 disabled:opacity-60"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <dl className="mt-4 grid gap-x-6 gap-y-2 border-t border-[#3d2c4d]/8 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[#3d2c4d]/55">Quantity</dt>
                    <dd className="font-semibold tabular-nums text-[#3d2c4d]">{order.quantity}</dd>
                  </div>
                  {order.colours && (
                    <div>
                      <dt className="text-xs text-[#3d2c4d]/55">Colours</dt>
                      <dd className="font-medium text-[#3d2c4d]">{order.colours}</dd>
                    </div>
                  )}
                  {order.neededBy && (
                    <div>
                      <dt className="text-xs text-[#3d2c4d]/55">Needed by</dt>
                      <dd className="font-medium tabular-nums text-[#3d2c4d]">{order.neededBy}</dd>
                    </div>
                  )}
                  {order.city && (
                    <div>
                      <dt className="text-xs text-[#3d2c4d]/55">City</dt>
                      <dd className="font-medium text-[#3d2c4d]">{order.city}</dd>
                    </div>
                  )}
                </dl>

                {order.details && (
                  <p className="mt-3 whitespace-pre-line rounded-xl bg-[#fcf8fb] px-3.5 py-2.5 text-sm leading-relaxed text-[#3d2c4d]/82">
                    {order.details}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#3d2c4d]/8 pt-4">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#6f9a6a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5e8759] whitespace-nowrap"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    Reply on WhatsApp
                  </a>

                  {cleanTel && (
                    <a
                      href={`tel:${cleanTel}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3d2c4d]/15 bg-white px-4 py-2 text-xs font-semibold text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 whitespace-nowrap"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      Call
                    </a>
                  )}

                  <div className="ml-auto flex items-center gap-2">
                    {confirmDeleteId === order.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(order.id)}
                          className="rounded-full bg-[#b13870] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#952d5c] whitespace-nowrap"
                        >
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full border border-[#3d2c4d]/15 px-3 py-1.5 text-xs font-semibold text-[#3d2c4d]/80 hover:bg-[#fcf8fb] whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(order.id)}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#3d2c4d]/65 transition-colors hover:bg-[#d1588f]/10 hover:text-[#b13870] whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
