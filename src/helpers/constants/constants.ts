import crypto from "crypto";

export const USER_ROLES = {
  ADMIN: 1,
  CUSTOMER: 2,
} as const;

export const ACCOUNT_STATUS = {
  ACTIVE: 1,
  SUSPENDED: 2,
} as const;

export const USER_ROLE_LABELS = {
  [USER_ROLES.ADMIN]: "Admin",
  [USER_ROLES.CUSTOMER]: "Customer",
} as const;

export const USER_STATUS = {
  INACTIVE: 0,
  ACTIVE: 1,
  SUSPENDED: 2,
} as const;

export const USER_STATUS_LABELS = {
  [USER_STATUS.INACTIVE]: "Inactive",
  [USER_STATUS.ACTIVE]: "Active",
  [USER_STATUS.SUSPENDED]: "Suspended",
} as const;

export function generateOtp(): number {
  return crypto.randomInt(100000, 999999);
}

export const ADDRESS_TYPES = {
  HOME: 1,
  WORK: 2,
  OTHER: 3,
} as const;

export const ADDRESS_TYPE_LABELS = {
  [ADDRESS_TYPES.HOME]: "Home",
  [ADDRESS_TYPES.WORK]: "Work",
  [ADDRESS_TYPES.OTHER]: "Other",
} as const;

export const PRODUCT_GENDER = {
  MEN: 1,
  WOMEN: 2,
  UNISEX: 3,
  KIDS: 4,
} as const;

export const PRODUCT_GENDER_LABELS = {
  [PRODUCT_GENDER.MEN]: "Men",
  [PRODUCT_GENDER.WOMEN]: "Women",
  [PRODUCT_GENDER.UNISEX]: "Unisex",
  [PRODUCT_GENDER.KIDS]: "Kids",
} as const;

export const ORDER_STATUS = {
  PENDING: 1,
  CONFIRMED: 2,
  PROCESSING: 3,
  SHIPPED: 4,
  DELIVERED: 5,
  CANCELLED: 6,
} as const;

export const ORDER_STATUS_LABELS = {
  [ORDER_STATUS.PENDING]: "Pending",
  [ORDER_STATUS.CONFIRMED]: "Confirmed",
  [ORDER_STATUS.PROCESSING]: "Processing",
  [ORDER_STATUS.SHIPPED]: "Shipped",
  [ORDER_STATUS.DELIVERED]: "Delivered",
  [ORDER_STATUS.CANCELLED]: "Cancelled",
} as const;

export const PAYMENT_STATUS = {
  PENDING: 1,
  PAID: 2,
  FAILED: 3,
  REFUNDED: 4,
} as const;

export const PAYMENT_METHODS = {
  COD: 1,      
  ONLINE: 2,   
} as const;

export const SHIPMENT_STATUS = {
  PREPARING: 1,
  SHIPPED: 2,
  IN_TRANSIT: 3,
  OUT_FOR_DELIVERY: 4,
  DELIVERED: 5,
  RETURNED: 6,
} as const;

export const SHIPMENT_STATUS_LABELS = {
  [SHIPMENT_STATUS.PREPARING]: "Preparing for Dispatch",
  [SHIPMENT_STATUS.SHIPPED]: "Shipped",
  [SHIPMENT_STATUS.IN_TRANSIT]: "In Transit",
  [SHIPMENT_STATUS.OUT_FOR_DELIVERY]: "Out for Delivery",
  [SHIPMENT_STATUS.DELIVERED]: "Delivered",
  [SHIPMENT_STATUS.RETURNED]: "Returned",
} as const;
