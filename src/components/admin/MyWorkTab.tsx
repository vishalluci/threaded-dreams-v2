import { useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { formatPrice } from '../../lib/constants';
import type { WorkItem } from '../../types';
import { SafeImage } from '../SafeImage';

interface MyWorkTabProps {
  works: WorkItem[];
  loading: boolean;
  error: string;
  onEdit: (work: WorkItem) => void;
}

export function MyWorkTab({ works, loading, error, onEdit }: MyWorkTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const toggleField = async (work: WorkItem, field: 'soldOut' | 'hidden') => {
    if (!db) return;
    setActionError('');
    setBusyId(work.id);
    try {
      await updateDoc(doc(db, 'works', work.id), {
        [field]: !work[field],
      });
    } catch {
      setActionError('Could not update this item. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!db) return;
    setActionError('');
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'works', id));
      setConfirmDeleteId(null);
    } catch {
      setActionError('Could not delete this creation. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-2xl bg-white/75 border border-[#3d2c4d]/8" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
        >
          {error || actionError}
        </div>
      )}

      {works.length === 0 ? (
        <div className="rounded-3xl border border-[#3d2c4d]/10 bg-white/85 p-10 text-center text-sm text-[#3d2c4d]/75">
          No creations yet. Use the <strong>Add work</strong> tab to publish your first piece.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {works.map((work) => {
            const isBusy = busyId === work.id;
            return (
              <article
                key={work.id}
                className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-opacity ${
                  work.hidden ? 'border-[#3d2c4d]/15 opacity-75' : 'border-[#3d2c4d]/10'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f5eef3]">
                  <SafeImage
                    src={work.images[0] || ''}
                    alt={work.title}
                    fallbackTitle={work.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#3d2c4d]/60">
                      <span>{work.category}</span>
                      {work.soldOut && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#d1588f]">Sold out</span>
                        </>
                      )}
                      {work.hidden && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#3d2c4d]/70">Hidden</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold leading-snug text-[#3d2c4d]">
                      {work.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-[#d1588f]">
                      {formatPrice(work.price, work.priceIsFrom)}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#3d2c4d]/8 pt-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onEdit(work)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#3d2c4d]/15 px-3 py-1.5 text-xs font-semibold text-[#3d2c4d] hover:bg-[#b99be0]/15 whitespace-nowrap"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleField(work, 'soldOut')}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          work.soldOut
                            ? 'border-[#d1588f]/40 bg-[#d1588f]/12 text-[#b13870]'
                            : 'border-[#3d2c4d]/15 text-[#3d2c4d]/80 hover:bg-[#fcf8fb]'
                        }`}
                      >
                        {work.soldOut ? 'Mark available' : 'Sold out'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleField(work, 'hidden')}
                        className="inline-flex items-center gap-1 rounded-full border border-[#3d2c4d]/15 px-3 py-1.5 text-xs font-semibold text-[#3d2c4d]/80 hover:bg-[#fcf8fb] whitespace-nowrap"
                      >
                        {work.hidden ? (
                          <>
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Show
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                            Hide
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex justify-end">
                      {confirmDeleteId === work.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(work.id)}
                            className="rounded-full bg-[#b13870] px-3 py-1 text-xs font-semibold text-white hover:bg-[#952d5c]"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full border border-[#3d2c4d]/15 px-2.5 py-1 text-xs font-semibold text-[#3d2c4d]/80"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(work.id)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#3d2c4d]/60 hover:bg-[#d1588f]/10 hover:text-[#b13870]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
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
