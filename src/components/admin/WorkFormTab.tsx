import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react';
import { db } from '../../lib/firebase';
import { isCloudinaryConfigured } from '../../config.js';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import { CATEGORIES } from '../../lib/constants';
import type { WorkItem } from '../../types';
import { SafeImage } from '../SafeImage';

interface WorkFormTabProps {
  editingWork: WorkItem | null;
  onCancelEdit: () => void;
  onSaved: () => void;
}

export function WorkFormTab({ editingWork, onCancelEdit, onSaved }: WorkFormTabProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [price, setPrice] = useState('');
  const [priceIsFrom, setPriceIsFrom] = useState(false);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingWork) {
      setTitle(editingWork.title);
      setCategory(editingWork.category || CATEGORIES[0]);
      setPrice(editingWork.price !== null ? String(editingWork.price) : '');
      setPriceIsFrom(Boolean(editingWork.priceIsFrom));
      setDescription(editingWork.description || '');
      setImages(Array.isArray(editingWork.images) ? [...editingWork.images] : []);
      setError('');
      setSuccess('');
    } else {
      setTitle('');
      setCategory(CATEGORIES[0]);
      setPrice('');
      setPriceIsFrom(false);
      setDescription('');
      setImages([]);
      setError('');
    }
  }, [editingWork]);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setError('');
    setSuccess('');

    if (!isCloudinaryConfigured) {
      setError(
        'Cloudinary is not configured yet. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to upload photos.'
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i += 1) {
        setUploadStatus(`Resizing & uploading photo ${i + 1} of ${files.length}...`);
        const url = await uploadImageToCloudinary(files[i]);
        uploadedUrls.push(url);
        setImages((prev) => [...prev, url]);
      }
      setSuccess(`${uploadedUrls.length} ${uploadedUrls.length === 1 ? 'photo' : 'photos'} uploaded.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload one or more photos.');
    } finally {
      setUploading(false);
      setUploadStatus('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a title for this crochet piece.');
      return;
    }

    if (images.length === 0) {
      setError('Please upload at least one photo.');
      return;
    }

    let parsedPrice: number | null = null;
    if (price.trim() !== '') {
      const num = Number(price);
      if (Number.isNaN(num) || num < 0) {
        setError('Please enter a valid price, or leave it blank for custom quotes.');
        return;
      }
      parsedPrice = num;
    }

    if (!db) {
      setError('Firebase is not configured.');
      return;
    }

    setSaving(true);
    try {
      if (editingWork) {
        await updateDoc(doc(db, 'works', editingWork.id), {
          title: cleanTitle,
          category,
          price: parsedPrice,
          priceIsFrom,
          description: description.trim(),
          images,
        });
        setSuccess('Creation updated.');
      } else {
        await addDoc(collection(db, 'works'), {
          title: cleanTitle,
          category,
          price: parsedPrice,
          priceIsFrom,
          description: description.trim(),
          images,
          soldOut: false,
          hidden: false,
          createdAt: serverTimestamp(),
        });
        setTitle('');
        setCategory(CATEGORIES[0]);
        setPrice('');
        setPriceIsFrom(false);
        setDescription('');
        setImages([]);
        setSuccess('Published to your gallery!');
      }
      onSaved();
    } catch {
      setError('Could not save this piece. Please check your connection and permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#3d2c4d]/10 bg-white p-6 shadow-sm sm:p-8"
      noValidate
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#3d2c4d]">
            {editingWork ? 'Edit creation' : 'Add new creation'}
          </h2>
          <p className="mt-0.5 text-sm text-[#3d2c4d]/65">
            Photos are resized to 1600px JPEG automatically before uploading to Cloudinary.
          </p>
        </div>
        {editingWork && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-full border border-[#3d2c4d]/20 px-4 py-1.5 text-xs font-semibold text-[#3d2c4d] hover:bg-[#b99be0]/15"
          >
            Cancel edit
          </button>
        )}
      </div>

      {!isCloudinaryConfigured && (
        <div className="mb-5 rounded-xl border border-[#d1588f]/25 bg-[#d1588f]/8 px-4 py-3 text-sm text-[#3d2c4d]">
          Cloudinary environment variables are missing (<code className="font-mono text-xs">VITE_CLOUDINARY_CLOUD_NAME</code>, <code className="font-mono text-xs">VITE_CLOUDINARY_UPLOAD_PRESET</code>). Photo uploads will work once they are added.
        </div>
      )}

      {/* Multi-photo upload area */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-[#3d2c4d]">
          Photos <span className="text-[#d1588f]">*</span>
        </label>

        <div className="flex flex-wrap gap-3">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative h-28 w-28 overflow-hidden rounded-2xl border border-[#3d2c4d]/12 bg-[#f5eef3]"
            >
              <SafeImage src={url} alt={`Uploaded preview ${idx + 1}`} className="h-full w-full object-cover" />

              {idx === 0 && (
                <span className="absolute bottom-1 left-1 rounded-md bg-[#3d2c4d]/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Cover
                </span>
              )}

              <button
                type="button"
                onClick={() => removeImage(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#3d2c4d] shadow-sm hover:text-[#d1588f]"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              {images.length > 1 && (
                <div className="absolute bottom-1 right-1 flex gap-1">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      aria-label="Move photo left"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#3d2c4d] shadow-sm hover:text-[#d1588f]"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                  )}
                  {idx < images.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      aria-label="Move photo right"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#3d2c4d] shadow-sm hover:text-[#d1588f]"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          <label
            className={`flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#b99be0]/70 bg-[#fcf8fb] text-center text-xs font-semibold text-[#3d2c4d]/75 transition-colors hover:border-[#d1588f] hover:text-[#d1588f] ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#d1588f]" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{uploading ? 'Uploading...' : 'Add photos'}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>
        </div>

        {uploadStatus && (
          <p className="text-xs font-medium text-[#d1588f]">{uploadStatus}</p>
        )}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="work-title" className="block text-sm font-semibold text-[#3d2c4d]">
            Title <span className="text-[#d1588f]">*</span>
          </label>
          <input
            id="work-title"
            type="text"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Pastel Rose & Tulip Bouquet"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="work-category" className="block text-sm font-semibold text-[#3d2c4d]">
            Category
          </label>
          <select
            id="work-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="work-price" className="block text-sm font-semibold text-[#3d2c4d]">
            Price in ₹ (optional)
          </label>
          <input
            id="work-price"
            type="number"
            min={0}
            step="1"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Leave empty for custom quote"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm tabular-nums text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#3d2c4d]">
            <input
              type="checkbox"
              checked={priceIsFrom}
              onChange={(e) => setPriceIsFrom(e.target.checked)}
              className="h-4 w-4 rounded border-[#3d2c4d]/25 text-[#d1588f] focus:ring-[#d1588f]"
            />
            Show as starting price (e.g., “From ₹350”)
          </label>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="work-description" className="block text-sm font-semibold text-[#3d2c4d]">
            Description
          </label>
          <textarea
            id="work-description"
            rows={4}
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Yarn details, size, custom colour options, care notes..."
            className="w-full resize-y rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[#6f9a6a]/30 bg-[#6f9a6a]/12 px-4 py-3 text-sm text-[#3c6538]"
        >
          {success}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center justify-center rounded-full bg-[#d1588f] px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] disabled:opacity-60 whitespace-nowrap"
        >
          {saving ? 'Saving...' : editingWork ? 'Save changes' : 'Publish creation'}
        </button>
        {editingWork && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-full border border-[#3d2c4d]/20 px-6 py-3 text-sm font-semibold text-[#3d2c4d] hover:bg-[#b99be0]/15 whitespace-nowrap"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
