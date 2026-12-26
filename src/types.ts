import type { Timestamp } from 'firebase/firestore';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'in progress'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface WorkItem {
  id: string;
  title: string;
  category: string;
  price: number | null;
  priceIsFrom: boolean;
  description: string;
  images: string[];
  soldOut: boolean;
  hidden: boolean;
  createdAt?: Timestamp | null;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  active: boolean;
  createdAt?: Timestamp | null;
}

export interface OrderItem {
  id: string;
  name: string;
  phone: string;
  item: string;
  workId: string;
  quantity: number;
  colours: string;
  neededBy: string;
  city: string;
  details: string;
  status: OrderStatus;
  createdAt?: Timestamp | null;
}
