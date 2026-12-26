import { useEffect, useState, type FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { BUSINESS, buildWhatsAppLink } from '../lib/constants';
import { WhatsAppIcon } from './Icons';

export interface SelectedOrderWork {
  id: string;
  title: string;
}

interface OrderFormProps {
  selectedWork: SelectedOrderWork | null;
  onClearSelectedWork: () => void;
}

interface SubmittedSummary {
  name: string;
  phone: string;
  item: string;
  quantity: number;
  colours: string;
  neededBy: string;
  city: string;
  details: string;
}

export function OrderForm({ selectedWork, onClearSelectedWork }: OrderFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [item, setItem] = useState('');
  const [workId, setWorkId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [colours, setColours] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [city, setCity] = useState('');
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);

  useEffect(() => {
    if (selectedWork) {
      setItem(selectedWork.title);
      setWorkId(selectedWork.id);
      setSubmitted(null);
    }
  }, [selectedWork]);

  const handleClearSelection = () => {
    setWorkId('');
    onClearSelectedWork();
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setItem('');
    setWorkId('');
    setQuantity('1');
    setColours('');
    setNeededBy('');
    setCity('');
    setDetails('');
    setHoneypot('');
    setError('');
    setSubmitted(null);
    onClearSelectedWork();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanItem = item.trim();
    const parsedQty = Number.parseInt(quantity, 10);

    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/[^\d]/g, '').length < 8) {
      setError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!cleanItem) {
      setError('Please tell us which crochet piece you would like.');
      return;
    }
    if (Number.isNaN(parsedQty) || parsedQty < 1 || parsedQty > 500) {
      setError('Quantity must be a whole number between 1 and 500.');
      return;
    }

    const summary: SubmittedSummary = {
      name: cleanName,
      phone: cleanPhone,
      item: cleanItem,
      quantity: parsedQty,
      colours: colours.trim(),
      neededBy: neededBy.trim(),
      city: city.trim(),
      details: details.trim(),
    };

    // Spam honeypot: silently succeed without saving to Firestore
    if (honeypot.trim() !== '') {
      setSubmitted(summary);
      return;
    }

    if (!isFirebaseConfigured || !db) {
      setError(
        'Order saving is currently unavailable because Firebase is not configured yet. Please message us directly on WhatsApp.'
      );
      return;
    }

    setSubmitting(true);
    try {
      // Send ONLY the exact allowed Firestore order fields
      await addDoc(collection(db, 'orders'), {
        name: summary.name,
        phone: summary.phone,
        item: summary.item,
        workId: workId.trim(),
        quantity: summary.quantity,
        colours: summary.colours,
        neededBy: summary.neededBy,
        city: summary.city,
        details: summary.details,
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSubmitted(summary);
    } catch {
      setError(
        'Could not save your order right now. Please try again or reach us directly on WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const waLines = [
      `Hi Sneha! I just placed an order enquiry on ${BUSINESS.name}:`,
      `Item: ${submitted.item}`,
      `Quantity: ${submitted.quantity}`,
      submitted.colours ? `Colours: ${submitted.colours}` : '',
      submitted.neededBy ? `Needed by: ${submitted.neededBy}` : '',
      submitted.city ? `City: ${submitted.city}` : '',
      submitted.details ? `Details: ${submitted.details}` : '',
      `Name: ${submitted.name}`,
      `Phone: ${submitted.phone}`,
    ].filter(Boolean);

    const waHref = buildWhatsAppLink(waLines.join('\n'));

    return (
      <div className="rounded-3xl border border-[#6f9a6a]/30 bg-white/90 p-7 text-center shadow-sm sm:p-10">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#6f9a6a]/15 text-[#6f9a6a]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="font-display text-2xl font-semibold text-[#3d2c4d]">
          Thank you, {submitted.name}!
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#3d2c4d]/78">
          Your enquiry for <span className="font-semibold text-[#3d2c4d]">{submitted.item}</span>{' '}
          (qty {submitted.quantity}) has been saved. Tap below to confirm colours and timeline with Sneha on WhatsApp.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#6f9a6a] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#5f885a] sm:w-auto whitespace-nowrap"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Send on WhatsApp
          </a>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex w-full items-center justify-center rounded-full border border-[#3d2c4d]/20 px-6 py-3 text-sm font-semibold text-[#3d2c4d] transition-colors hover:bg-[#b99be0]/15 sm:w-auto whitespace-nowrap"
          >
            Place another order
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#3d2c4d]/10 bg-white/90 p-6 shadow-sm sm:p-9"
      noValidate
    >
      {/* Hidden spam honeypot — never sent to Firestore */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
        }}
      >
        <label htmlFor="order-website">Website</label>
        <input
          id="order-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {selectedWork && workId && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-[#b99be0]/15 px-4 py-2.5 text-sm text-[#3d2c4d]">
          <span className="truncate">
            Ordering: <strong className="font-semibold">{selectedWork.title}</strong>
          </span>
          <button
            type="button"
            onClick={handleClearSelection}
            aria-label="Clear selected design"
            className="shrink-0 rounded-full p-1 text-[#3d2c4d]/65 transition-colors hover:bg-white/80 hover:text-[#d1588f]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="order-name" className="block text-sm font-semibold text-[#3d2c4d]">
            Your name <span className="text-[#d1588f]">*</span>
          </label>
          <input
            id="order-name"
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Priya Patel"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="order-phone" className="block text-sm font-semibold text-[#3d2c4d]">
            Phone / WhatsApp <span className="text-[#d1588f]">*</span>
          </label>
          <input
            id="order-phone"
            type="tel"
            required
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., 9876543210"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="order-item" className="block text-sm font-semibold text-[#3d2c4d]">
            What would you like made? <span className="text-[#d1588f]">*</span>
          </label>
          <input
            id="order-item"
            type="text"
            required
            maxLength={180}
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="e.g., Pastel tulip bouquet, name keychain, Laddu Gopal poshak"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="order-qty" className="block text-sm font-semibold text-[#3d2c4d]">
            Quantity (1–500)
          </label>
          <input
            id="order-qty"
            type="number"
            min={1}
            max={500}
            step={1}
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm tabular-nums text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="order-colours" className="block text-sm font-semibold text-[#3d2c4d]">
            Preferred colours
          </label>
          <input
            id="order-colours"
            type="text"
            maxLength={140}
            value={colours}
            onChange={(e) => setColours(e.target.value)}
            placeholder="e.g., Blush pink, lilac, cream"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="order-needed" className="block text-sm font-semibold text-[#3d2c4d]">
            Needed by
          </label>
          <input
            id="order-needed"
            type="date"
            value={neededBy}
            onChange={(e) => setNeededBy(e.target.value)}
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="order-city" className="block text-sm font-semibold text-[#3d2c4d]">
            City / Town
          </label>
          <input
            id="order-city"
            type="text"
            maxLength={100}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Anand, Gujarat"
            className="w-full rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="order-details" className="block text-sm font-semibold text-[#3d2c4d]">
            Customisation details
          </label>
          <textarea
            id="order-details"
            rows={4}
            maxLength={1200}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Name to crochet, size, gift note, or any inspiration you have in mind..."
            className="w-full resize-y rounded-xl border border-[#3d2c4d]/15 bg-[#fcf8fb] px-4 py-2.5 text-sm text-[#3d2c4d] placeholder:text-[#3d2c4d]/40 focus:border-[#d1588f] focus:outline-none focus:ring-2 focus:ring-[#d1588f]/20"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#d1588f]/30 bg-[#d1588f]/10 px-4 py-3 text-sm text-[#3d2c4d]"
        >
          {error}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-full bg-[#d1588f] px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#be497e] disabled:opacity-60 whitespace-nowrap"
        >
          {submitting ? 'Sending enquiry...' : 'Send order enquiry'}
        </button>

        <a
          href={buildWhatsAppLink(`Hi Sneha! I would like to enquire about a custom crochet order from ${BUSINESS.name}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#6f9a6a] transition-colors hover:text-[#567f52] whitespace-nowrap"
        >
          <WhatsAppIcon className="h-4 w-4" />
          Or chat directly on WhatsApp
        </a>
      </div>
    </form>
  );
}
