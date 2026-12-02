export type UserRole = 'customer' | 'dealer' | 'admin';
export type DealerStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type ProductCategory =
  | 'RO Purifiers'
  | 'Water Dispensers'
  | 'Booster Pumps'
  | 'Filters & Membranes'
  | 'Spare Parts';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'RO Purifiers',
  'Water Dispensers',
  'Booster Pumps',
  'Filters & Membranes',
  'Spare Parts',
];

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  dealerStatus: DealerStatus;
  businessName?: string;
  gstNumber?: string;
  address?: string;
  referralCode?: string;
  referredBy?: string;
  expoPushToken?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  specs: Record<string, string>;
  retailPrice: number;
  wholesalePrice: number;
  minBulkQty: number;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cashfree_sandbox' | 'razorpay_test' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: 'customer' | 'dealer';
  items: OrderItem[];
  totalAmount: number;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashfreeOrderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderStatus: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ServiceType = 'installation' | 'filter_change' | 'repair' | 'amc';
export type ServiceStatus = 'requested' | 'scheduled' | 'completed' | 'cancelled';

export interface ServiceBooking {
  id: string;
  userId: string;
  userName: string;
  phone: string;
  productName: string;
  serviceType: ServiceType;
  preferredDate: string;
  address: string;
  notes?: string;
  status: ServiceStatus;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order' | 'dealer' | 'service' | 'promo';
  read: boolean;
  createdAt?: unknown;
}
