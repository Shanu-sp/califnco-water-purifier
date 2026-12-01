import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type {
  DealerStatus,
  Order,
  OrderStatus,
  Product,
  ServiceBooking,
  ServiceStatus,
  UserProfile,
} from '../types';

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeAllOrders(
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeDealers(
  onData: (dealers: UserProfile[]) => void,
  onError: (err: Error) => void
) {
  const q = query(collection(db, 'users'), where('role', '==', 'dealer'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeAllServiceBookings(
  onData: (bookings: ServiceBooking[]) => void,
  onError: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'serviceBookings'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceBooking, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeAllProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
) {
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
        .sort((a, b) => a.id.localeCompare(b.id));
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function updateOrderStatus(order: Order, nextStatus: OrderStatus) {
  await updateDoc(doc(db, 'orders', order.id), {
    orderStatus: nextStatus,
    updatedAt: serverTimestamp(),
  });
  await addDoc(collection(db, 'notifications'), {
    userId: order.userId,
    title: `Order ${order.orderNumber} ${nextStatus.toUpperCase()}`,
    body: `Your Califnco order status is now "${nextStatus}".`,
    type: 'order',
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function updateDealerApproval(dealer: UserProfile, status: DealerStatus) {
  await updateDoc(doc(db, 'users', dealer.uid), {
    dealerStatus: status,
    updatedAt: serverTimestamp(),
  });
  await addDoc(collection(db, 'notifications'), {
    userId: dealer.uid,
    title: `Dealer Application ${status.toUpperCase()}`,
    body:
      status === 'approved'
        ? 'Congratulations! Wholesale dealer pricing & bulk ordering are now unlocked.'
        : 'Your dealer application status was updated by Admin.',
    type: 'dealer',
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function updateServiceStatus(booking: ServiceBooking, status: ServiceStatus) {
  await updateDoc(doc(db, 'serviceBookings', booking.id), {
    status,
    updatedAt: serverTimestamp(),
  });
  await addDoc(collection(db, 'notifications'), {
    userId: booking.userId,
    title: `Service Request ${status.toUpperCase()}`,
    body: `Your ${booking.serviceType.replace(/_/g, ' ')} request for ${booking.productName} is ${status}.`,
    type: 'service',
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function saveProduct(product: Omit<Product, 'createdAt'>) {
  await setDoc(
    doc(db, 'products', product.id),
    {
      ...product,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function updateProductQuick(
  id: string,
  patch: Partial<Pick<Product, 'retailPrice' | 'wholesalePrice' | 'stock' | 'isActive'>>
) {
  await updateDoc(doc(db, 'products', id), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}
