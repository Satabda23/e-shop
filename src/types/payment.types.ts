import { PaymentStatus } from "./order.types";

export interface PaymentAttributes {
  id?: number;
  order_id: number;
  user_id: number;
  provider: string; 
  provider_order_id: string; 
  provider_payment_id?: string | null; 
  provider_signature?: string | null;
  amount: number; 
  currency: string; 
  status: PaymentStatus;
  raw_response?: any; 
  created_at?: Date;
  updated_at?: Date;
}