import type { OrderStatus } from '../types';

export const BUSINESS = {
  name: 'Threaded Dreams',
  maker: 'Sneha Purohit',
  location: 'Anand, Gujarat',
  tagline: 'Crafting happiness in every chain',
  whatsappNumber: '917043149204',
  instagramHandle: 'threaded_dreams_41',
  whatsappUrl: 'https://wa.me/917043149204',
  instagramUrl: 'https://instagram.com/threaded_dreams_41',
} as const;

export const CATEGORIES = [
  'Keychains',
  'Flowers & Bouquets',
  'Hanging Planters & Decor',
  'Laddu Gopal Dresses',
  'Thal Posh & Festive',
  'Baby & Kids',
  'Accessories',
  'Clothing',
  'Custom Orders',
] as const;

export type CategoryName = (typeof CATEGORIES)[number];

export interface QuickChip {
  label: string;
  category: CategoryName;
}

export const HERO_CHIPS: QuickChip[] = [
  { label: 'Name keychains', category: 'Keychains' },
  { label: 'Forever flowers', category: 'Flowers & Bouquets' },
  { label: 'Hanging planters', category: 'Hanging Planters & Decor' },
  { label: 'Laddu Gopal dresses', category: 'Laddu Gopal Dresses' },
  { label: 'Thal posh', category: 'Thal Posh & Festive' },
  { label: 'Baby socks', category: 'Baby & Kids' },
  { label: 'Hair clips and bandanas', category: 'Accessories' },
  { label: 'Custom gifts', category: 'Custom Orders' },
];

export const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'confirmed',
  'in progress',
  'ready',
  'delivered',
  'cancelled',
];

export function formatPrice(price: number | null, priceIsFrom: boolean): string {
  if (price === null || Number.isNaN(price)) {
    return 'Custom quote';
  }
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(price);
  return priceIsFrom ? `From ₹${formatted}` : `₹${formatted}`;
}

export function buildWhatsAppLink(message: string, phoneNumber?: string): string {
  const digits = (phoneNumber || BUSINESS.whatsappNumber).replace(/[^\d]/g, '');
  const cleanDigits = digits.length === 10 ? `91${digits}` : digits || BUSINESS.whatsappNumber;
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function formatDate(
  timestamp?: { toDate?: () => Date; seconds?: number } | null
): string {
  if (!timestamp) return '';
  let date: Date | null = null;
  if (typeof timestamp.toDate === 'function') {
    date = timestamp.toDate();
  } else if (typeof timestamp.seconds === 'number') {
    date = new Date(timestamp.seconds * 1000);
  }
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
