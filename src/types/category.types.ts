export interface CategoryAttributes {
  id?: number;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  parent_id?: number | null;
  // 0 = Root (Men/Women), 1 = Section (Shoes/Clothing), 2 = Sub (Running/Lifestyle)
  level: number; 
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}