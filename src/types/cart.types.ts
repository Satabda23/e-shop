export interface CartAttributes {
  id?: number;
  user_id: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface CartItemAttributes {
  id?: number;
  cart_id: number;
  variant_id: number;
  quantity: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface WishlistItemAttributes {
  id?: number;
  user_id: number;
  product_id: number;
  created_at?: Date;
  updated_at?: Date;
}