export interface ProductVariantAttributes {
  id?: number;
  product_id: number;
  sku: string;
  color: string; 
  color_code?: string; 
  size: string; 
  price_override?: number | null; 
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface ProductImageAttributes {
  id?: number;
  product_id: number;
  color?: string; 
  image_url: string;
  alt_text?: string;
  is_primary: boolean; 
  display_order: number; 
  created_at?: Date;
  updated_at?: Date;
}

export interface InventoryAttributes {
  id?: number;
  variant_id: number;
  quantity: number; 
  reserved_quantity: number; 
  low_stock_threshold: number; 
  created_at?: Date;
  updated_at?: Date;
}