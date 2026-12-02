import { ADDRESS_TYPES } from "../helpers/constants/constants";

export type AddressType = (typeof ADDRESS_TYPES)[keyof typeof ADDRESS_TYPES];

export interface AddressAttributes {
  id?: number;
  user_id: number;
  address_type: AddressType;
  recipient_name: string;
  phone: string;
  street_address: string;
  apartment?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at?: Date;
  updated_at?: Date;
}