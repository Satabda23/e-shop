import { Request, Response } from "express";
import httpError from "http-errors";
import Cart from "../../models/cart.model";
import CartItem from "../../models/cart-item.model";
import ProductVariant from "../../models/product-variant.model";
import Product from "../../models/product.model";
import ProductImage from "../../models/product-image.model";
import Inventory from "../../models/inventory.model";

export default {
  getCart: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const [cart]: any = await Cart.findOrCreate({
        where: { user_id: userId },
      });

      const items: any[] = await CartItem.findAll({
        where: { cart_id: cart.id },
        include: [
          {
            model: ProductVariant,
            as: "variant",
            include: [
              {
                model: Product,
                as: "product",
                attributes: [
                  "id",
                  "name",
                  "slug",
                  "subtitle",
                  "base_price",
                  "sale_price",
                  "is_active",
                ],
                include: [
                  {
                    model: ProductImage,
                    as: "images",
                    where: { is_primary: true },
                    required: false,
                    limit: 1,
                  },
                ],
              },
              {
                model: Inventory,
                as: "inventory",
                attributes: ["quantity", "reserved_quantity"],
              },
            ],
          },
        ],
        order: [["created_at", "DESC"]],
      });

      let subtotal = 0;
      let totalItems = 0;

      const formattedItems = items.map((item) => {
        const variant = item.variant;
        const product = variant?.product;
        const inventory = variant?.inventory;
        const unitPrice = Number(
          variant?.price_override ??
            product?.sale_price ??
            product?.base_price ??
            0,
        );
        const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
        const availableStock = Math.max(
          0,
          (inventory?.quantity || 0) - (inventory?.reserved_quantity || 0),
        );
        const isAvailable =
          Boolean(variant?.is_active) &&
          Boolean(product?.is_active) &&
          availableStock >= item.quantity;

        if (isAvailable) {
          subtotal += lineTotal;
        }
        totalItems += item.quantity;

        return {
          id: item.id,
          variant_id: item.variant_id,
          quantity: item.quantity,
          unit_price: unitPrice,
          line_total: lineTotal,
          available_stock: availableStock,
          is_available: isAvailable,
          product: {
            id: product?.id,
            name: product?.name,
            slug: product?.slug,
            subtitle: product?.subtitle,
            image_url: product?.images?.[0]?.image_url || null,
          },
          variant: {
            sku: variant?.sku,
            color: variant?.color,
            color_code: variant?.color_code,
            size: variant?.size,
          },
        };
      });

      return res.status(200).json({
        status: true,
        data: {
          cart_id: cart.id,
          items: formattedItems,
          summary: {
            total_items: totalItems,
            subtotal: Number(subtotal.toFixed(2)),
          },
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch cart",
      });
    }
  },

  addItem: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { variant_id, quantity = 1 } = req.body || {};

      if (!variant_id || Number(quantity) < 1) {
        throw httpError.BadRequest(
          "Valid variant_id and quantity (>= 1) are required",
        );
      }

      const requestedQty = Number(quantity);
      const variant: any = await ProductVariant.findOne({
        where: { id: Number(variant_id), is_active: true },
        include: [
          { model: Product, as: "product", where: { is_active: true } },
          { model: Inventory, as: "inventory" },
        ],
      });

      if (!variant) {
        throw httpError.NotFound("Selected product variant is unavailable");
      }

      const availableStock = Math.max(
        0,
        (variant.inventory?.quantity || 0) -
          (variant.inventory?.reserved_quantity || 0),
      );

      const [cart]: any = await Cart.findOrCreate({
        where: { user_id: userId },
      });

      const existingItem: any = await CartItem.findOne({
        where: { cart_id: cart.id, variant_id: variant.id },
      });

      const finalQty = existingItem
        ? existingItem.quantity + requestedQty
        : requestedQty;

      if (finalQty > availableStock) {
        throw httpError.BadRequest(
          availableStock === 0
            ? "This size is currently sold out"
            : `Only ${availableStock} left in stock for this size`,
        );
      }

      let savedItem;
      if (existingItem) {
        savedItem = await existingItem.update({ quantity: finalQty });
      } else {
        savedItem = await CartItem.create({
          cart_id: cart.id,
          variant_id: variant.id,
          quantity: finalQty,
        });
      }

      return res.status(201).json({
        status: true,
        message: "Added to bag successfully",
        data: savedItem,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to add item to bag",
      });
    }
  },

  updateItemQuantity: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const itemId = Number(req.params.id);
      const { quantity } = req.body || {};

      if (quantity === undefined || Number(quantity) < 1) {
        throw httpError.BadRequest("Quantity must be at least 1");
      }

      const newQty = Number(quantity);
      const cartItem: any = await CartItem.findOne({
        where: { id: itemId },
        include: [
          {
            model: Cart,
            as: "cart",
            where: { user_id: userId },
          },
          {
            model: ProductVariant,
            as: "variant",
            include: [{ model: Inventory, as: "inventory" }],
          },
        ],
      });

      if (!cartItem) {
        throw httpError.NotFound("Cart item not found");
      }

      const availableStock = Math.max(
        0,
        (cartItem.variant?.inventory?.quantity || 0) -
          (cartItem.variant?.inventory?.reserved_quantity || 0),
      );

      if (newQty > availableStock) {
        throw httpError.BadRequest(`Only ${availableStock} available in stock`);
      }

      await cartItem.update({ quantity: newQty });

      return res.status(200).json({
        status: true,
        message: "Bag quantity updated",
        data: cartItem,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update bag item",
      });
    }
  },

  removeItem: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const itemId = Number(req.params.id);

      const cartItem = await CartItem.findOne({
        where: { id: itemId },
        include: [
          {
            model: Cart,
            as: "cart",
            where: { user_id: userId },
          },
        ],
      });

      if (!cartItem) {
        throw httpError.NotFound("Cart item not found");
      }

      await cartItem.destroy();

      return res.status(200).json({
        status: true,
        message: "Item removed from bag",
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to remove item",
      });
    }
  },
};
