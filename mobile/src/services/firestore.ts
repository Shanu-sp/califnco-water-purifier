import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}
import { auth, db } from '@/src/config/firebase';
import {
  AppNotification,
  Order,
  PaymentMethod,
  Product,
  ServiceBooking,
  ServiceType,
  ShippingAddress,
} from '@/src/types';

function getApiBaseUrl(): string {
  const url = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
  if (!url) {
    throw new Error(
      'API server URL (EXPO_PUBLIC_API_BASE_URL) is not configured yet. Deploy Admin to Vercel or run local API.'
    );
  }
  return url;
}

async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in first.');
  return user.getIdToken();
}

export async function fetchActiveProducts(): Promise<Product[]> {
  const q = query(collection(db, 'products'), where('isActive', '==', true));
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  return items.sort((a, b) => a.id.localeCompare(b.id));
}

export function subscribeUserOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
) {
  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeUserBookings(
  userId: string,
  onData: (bookings: ServiceBooking[]) => void,
  onError: (err: Error) => void
) {
  const q = query(collection(db, 'serviceBookings'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceBooking, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeUserNotifications(
  userId: string,
  onData: (notifs: AppNotification[]) => void
) {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  return onSnapshot(q, (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    onData(list);
  });
}

export async function markNotificationRead(notifId: string) {
  await updateDoc(doc(db, 'notifications', notifId), { read: true });
}

export async function createServiceBooking(input: {
  userId: string;
  userName: string;
  phone: string;
  productName: string;
  serviceType: ServiceType;
  preferredDate: string;
  address: string;
  notes?: string;
}): Promise<string> {
  const docRef = await addDoc(collection(db, 'serviceBookings'), {
    ...input,
    status: 'requested',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export interface CreateOrderPayload {
  items: { productId: string; quantity: number }[];
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  cashfreeOrderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export async function createTrustedOrder(payload: CreateOrderPayload): Promise<{
  orderId: string;
  orderNumber: string;
  totalAmount: number;
}> {
  const baseUrl = getApiBaseUrl();
  const token = await getIdTokenOrThrow();

  const res = await fetch(`${baseUrl}/api/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Order creation failed');
  }
  return data;
}

export async function createRazorpayTestOrder(items: { productId: string; quantity: number }[]): Promise<{
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}> {
  const baseUrl = getApiBaseUrl();
  const token = await getIdTokenOrThrow();

  const res = await fetch(`${baseUrl}/api/create-razorpay-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to initiate Razorpay test order');
  }
  return data;
}

export async function createCashfreeTestOrder(
  items: { productId: string; quantity: number }[],
  phone: string
): Promise<{
  cfOrderId: string;
  paymentSessionId: string;
  checkoutUrl: string;
}> {
  const baseUrl = getApiBaseUrl();
  const token = await getIdTokenOrThrow();

  const res = await fetch(`${baseUrl}/api/create-cashfree-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items, phone }),
  });

  const data = await res.json();
  if (!res.ok || !data.paymentSessionId) {
    throw new Error(data?.error || 'Failed to initiate Cashfree sandbox order');
  }
  return {
    cfOrderId: data.cfOrderId,
    paymentSessionId: data.paymentSessionId,
    checkoutUrl: `${baseUrl}/api/cashfree-checkout?session_id=${encodeURIComponent(data.paymentSessionId)}`,
  };
}
