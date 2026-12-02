import { SHIPMENT_STATUS } from "../helpers/constants/constants";

export type ShipmentStatus =
  (typeof SHIPMENT_STATUS)[keyof typeof SHIPMENT_STATUS];

export interface ShipmentAttributes {
  id?: number;
  order_id: number;
  carrier: string; 
  tracking_number: string;
  tracking_url?: string | null;
  status: ShipmentStatus;
  shipped_at?: Date | null;
  estimated_delivery_at?: Date | null;
  delivered_at?: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface ReviewAttributes {
  id?: number;
  user_id: number;
  product_id: number;
  rating: number; // 1 to 5
  title?: string | null;
  comment?: string | null;
  is_verified_purchase: boolean;
  created_at?: Date;
  updated_at?: Date;
}