import { PRODUCT_GENDER } from "../helpers/constants/constants";

export type ProductGender =
  (typeof PRODUCT_GENDER)[keyof typeof PRODUCT_GENDER];

export interface ProductAttributes {
  id?: number;
  name: string;
  slug: string;
  subtitle?: string;
  description: string;
  base_price: number;
  sale_price?: number | null;
  category_id: number;
  gender: ProductGender;
  is_featured: boolean;
  is_new_drop: boolean;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}