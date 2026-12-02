import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } from "../helpers/constants/constants";

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];
export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];
export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export interface ShippingAddressSnapshot {
  recipient_name: string;
  phone: string;
  street_address: string;
  apartment?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderAttributes {
  id?: number;
  order_number: string; 
  user_id: number;
  idempotency_key?: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  shipping_address: ShippingAddressSnapshot;
  notes?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface OrderItemAttributes {
  id?: number;
  order_id: number;
  variant_id: number;
  product_name: string;
  sku: string;
  color: string;
  size: string;
  image_url?: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  created_at?: Date;
  updated_at?: Date;
}