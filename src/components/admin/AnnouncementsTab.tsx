import { useState, type FormEvent } from 'react';
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { db } from '../../lib/firebase';
import { formatDate } from '../../lib/constants';
import type { AnnouncementItem } from '../../types';

interface AnnouncementsTabProps {
  announcements: AnnouncementItem[];
  loading: boolean;
  error: string;
}

export function AnnouncementsTab({ announcements, loading, error }: AnnouncementsTabProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const handlePost = async (e: FormEvent) => {
    e.preventDefault();
    setActionError('');

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle && !cleanBody) {
      setActionError('Please enter a title or message for the announcement.');
      return;
    }

    if (!db) return;
    setPosting(true);
    try {
      await addDoc(collection(db, 'announcements'), {
        title: cleanTitle,
        body: cleanBody,
        active: true,
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setBody('');
    } catch {
      setActionError('Could not post announcement. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const toggleActive = async (item: AnnouncementItem) => {
    if (!db) return;
    setActionError('');
    setBusyId(item.id);
    try {
      await updateDoc(doc(db, 'announcements', item.id), {
        active: !item.active,
      });
    } catch {
      setActionError('Could not update announcement visibility.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!db) return;
    setActionError('');
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'announcements', id));
      setConfirmDeleteId(null);
    } catch {
      setActionError('Could not delete announcement.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handlePost}
        className="rounded-3xl border border-[#3d2c4d]/10 bg-white p-6 shadow-sm sm:p-7"
        noValidate
      >
        <h2 className="font-display text-2xl font-semibold text-[#3d2c4d]">
          Post an announcement
        </h2>
        <p className="mt-0.5 text-sm text-[#3d2c4d]/65">
          The latest 3 visible notes appear near the top of your shop page.
        </p>

        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="ann-title" className="block text-sm font-semibold text-[#3d2c4d]">
              Heading
            </label>
            <input
              id="ann-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Rakhi orders now open!"
              className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ann-body" className="block text-sm font-semibold text-[#3d2c4d]">
              Message
            </label>
            <textarea
              id="ann-body"
              rows={3}
              maxLength={600}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share festive booking dates, lead times, or exhibition details..."
              className="w-full resize-y rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
            />
          </div>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
          >
            {error || actionError}
          </div>
        )}

        <button
          type="submit"
          disabled={posting}
          className="mt-5 inline-flex items-center justify-center rounded-full bg-[#d1588f] px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] disabled:opacity-60"
        >
          {posting ? 'Posting...' : 'Post announcement'}
        </button>
      </form>

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/75 border border-[#3d2c4d]/8" />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-[#3d2c4d]/10 bg-white/85 p-8 text-center text-sm text-[#3d2c4d]/70">
          No announcements posted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm ${
                  item.active ? 'border-[#3d2c4d]/10' : 'border-[#3d2c4d]/12 opacity-70'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#3d2c4d]/60">
                      <span className={item.active ? 'font-semibold text-[#6f9a6a]' : 'font-semibold'}>
                        {item.active ? 'Visible' : 'Hidden'}
                      </span>
                      {item.createdAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(item.createdAt)}</span>
                        </>
                      )}
                    </div>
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

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleActive(item)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#3d2c4d]/15 px-3 py-1.5 text-xs font-semibold text-[#3d2c4d]/80 hover:bg-[#fcf8fb] whitespace-nowrap"
                    >
                      {item.active ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Show
                        </>
                      )}
                    </button>

                    {confirmDeleteId === item.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item.id)}
                          className="rounded-full bg-[#b13870] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#952d5c] whitespace-nowrap"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full border border-[#3d2c4d]/15 px-2.5 py-1.5 text-xs font-semibold text-[#3d2c4d]/80"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#3d2c4d]/65 hover:bg-[#d1588f]/10 hover:text-[#b13870] whitespace-nowrap"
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
