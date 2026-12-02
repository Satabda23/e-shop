import { z } from "zod";
import { PAYMENT_METHODS } from "../helpers/constants/constants";

export const addToCartSchema = z.object({
  variant_id: z.number().int().positive("variant_id must be a positive integer"),
  quantity: z
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(10, "Maximum 10 pairs allowed per item")
    .default(1),
});

export const createOrderSchema = z.object({
  address_id: z.number().int().positive("address_id must be a positive integer"),
  payment_method: z
    .union([z.literal(PAYMENT_METHODS.COD), z.literal(PAYMENT_METHODS.ONLINE)])
    .default(PAYMENT_METHODS.ONLINE),
  idempotency_key: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});