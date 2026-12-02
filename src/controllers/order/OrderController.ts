import { Request, Response } from "express";
import httpError from "http-errors";
import sequelize from "../../config/sequelize";
import Order from "../../models/order.model";
import OrderItem from "../../models/order-item.model";
import Cart from "../../models/cart.model";
import CartItem from "../../models/cart-item.model";
import Address from "../../models/address.model";
import ProductVariant from "../../models/product-variant.model";
import Product from "../../models/product.model";
import ProductImage from "../../models/product-image.model";
import Inventory from "../../models/inventory.model";
import {
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from "../../helpers/constants/constants";

export default {

  createOrder: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const {
        address_id,
        payment_method = PAYMENT_METHODS.ONLINE,
        idempotency_key,
        notes,
      } = req.body || {};

      if (!address_id) {
        throw httpError.BadRequest("address_id is required to place an order");
      }

      // 1. Idempotency Check: If client retried on flaky mobile network, return existing order
      if (idempotency_key) {
        const existingOrder = await Order.findOne({
          where: { idempotency_key: String(idempotency_key), user_id: userId },
          include: [{ model: OrderItem, as: "items" }],
        });
        if (existingOrder) {
          return res.status(200).json({
            status: true,
            message: "Order already processed",
            data: existingOrder,
          });
        }
      }

      // 2. Verify Address Ownership & Create Immutable Address Snapshot
      const address: any = await Address.findOne({
        where: { id: Number(address_id), user_id: userId },
      });

      if (!address) {
        throw httpError.NotFound("Selected delivery address was not found");
      }

      const addressSnapshot = {
        recipient_name: address.recipient_name,
        phone: address.phone,
        street_address: address.street_address,
        apartment: address.apartment,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country,
      };

      // 3. Fetch Customer's Cart & Items
      const cart: any = await Cart.findOne({ where: { user_id: userId } });
      if (!cart) {
        throw httpError.BadRequest("Your shopping bag is empty");
      }

      const cartItems: any[] = await CartItem.findAll({
        where: { cart_id: cart.id },
        include: [
          {
            model: ProductVariant,
            as: "variant",
            include: [
              {
                model: Product,
                as: "product",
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
            ],
          },
        ],
      });

      if (!cartItems || cartItems.length === 0) {
        throw httpError.BadRequest("Your shopping bag is empty");
      }

      // 4. Execute Checkout Inside an Atomic Database Transaction
      const createdOrder = await sequelize.transaction(async (t) => {
        let subtotal = 0;
        const orderItemsPayload: any[] = [];

        // Sort items by variant_id to prevent deadlocks when multiple users lock multiple rows
        const sortedCartItems = [...cartItems].sort(
          (a, b) => a.variant_id - b.variant_id
        );

        for (const item of sortedCartItems) {
          const variant = item.variant;
          const product = variant?.product;

          if (!variant || !variant.is_active || !product || !product.is_active) {
            throw httpError.BadRequest(
              `Item '${product?.name || item.variant_id}' is no longer available`
            );
          }

          // Acquire Pessimistic Row Lock (SELECT ... FOR UPDATE) on Inventory
          const inventory: any = await Inventory.findOne({
            where: { variant_id: variant.id },
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (!inventory) {
            throw httpError.BadRequest(
              `Inventory record missing for ${product.name} (${variant.size})`
            );
          }

          const availableStock = inventory.quantity - inventory.reserved_quantity;
          if (item.quantity > availableStock) {
            throw httpError.BadRequest(
              availableStock <= 0
                ? `Sorry, ${product.name} (${variant.size}) just sold out`
                : `Only ${availableStock} left for ${product.name} (${variant.size})`
            );
          }

          // Deduct/Reserve stock inside the transaction
          if (Number(payment_method) === PAYMENT_METHODS.COD) {
            await inventory.update(
              { quantity: inventory.quantity - item.quantity },
              { transaction: t }
            );
          } else {
            // For Online Payment, reserve stock until Razorpay payment confirmation
            await inventory.update(
              { reserved_quantity: inventory.reserved_quantity + item.quantity },
              { transaction: t }
            );
          }

          // Server-side authoritative pricing
          const unitPrice = Number(
            variant.price_override ?? product.sale_price ?? product.base_price
          );
          const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
          subtotal += lineTotal;

          // Prepare frozen immutable OrderItem snapshot
          orderItemsPayload.push({
            variant_id: variant.id,
            product_name: product.name,
            sku: variant.sku,
            color: variant.color,
            size: variant.size,
            image_url: product.images?.[0]?.image_url || null,
            unit_price: unitPrice,
            quantity: item.quantity,
            line_total: lineTotal,
          });
        }

        // 5. Compute Shipping & Total (Nike India: Free delivery over ₹14,000)
        const shippingFee = subtotal >= 14000 ? 0 : 750;
        const discountAmount = 0; // Coupons will plug in here later
        const totalAmount = Number((subtotal + shippingFee - discountAmount).toFixed(2));
        const orderNumber = `SHP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const order: any = await Order.create(
          {
            order_number: orderNumber,
            user_id: userId,
            idempotency_key: idempotency_key ? String(idempotency_key) : null,
            status:
              Number(payment_method) === PAYMENT_METHODS.COD
                ? ORDER_STATUS.CONFIRMED
                : ORDER_STATUS.PENDING,
            payment_status: PAYMENT_STATUS.PENDING,
            payment_method: Number(payment_method),
            subtotal: Number(subtotal.toFixed(2)),
            shipping_fee: shippingFee,
            discount_amount: discountAmount,
            total_amount: totalAmount,
            shipping_address: addressSnapshot,
            notes: notes ? String(notes).trim() : null,
          },
          { transaction: t }
        );

        // 7. Attach order_id and Batch Insert OrderItems in 1 SQL Query
        const itemsWithOrderId = orderItemsPayload.map((oi) => ({
          ...oi,
          order_id: order.id,
        }));
        const createdItems = await OrderItem.bulkCreate(itemsWithOrderId, {
          transaction: t,
        });

        // 8. Clear the customer's shopping bag inside the same transaction
        await CartItem.destroy({
          where: { cart_id: cart.id },
          transaction: t,
        });

        return {
          ...order.toJSON(),
          items: createdItems,
        };
      });

      return res.status(201).json({
        status: true,
        message: "Order placed successfully",
        data: createdOrder,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Checkout failed",
      });
    }
  },

  getOrders: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
      const offset = (page - 1) * limit;
      const { count, rows } = await Order.findAndCountAll({
        where: { user_id: userId },
        include: [{ model: OrderItem, as: "items" }],
        order: [["created_at", "DESC"]],
        limit,
        offset,
        distinct: true,
      });

      return res.status(200).json({
        status: true,
        data: rows,
        pagination: {
          total_items: count,
          total_pages: Math.ceil(count / limit),
          current_page: page,
          limit,
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch orders",
      });
    }
  },

  getOrderById: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const orderId = Number(req.params.id);
      const order = await Order.findOne({
        where: { id: orderId, user_id: userId },
        include: [{ model: OrderItem, as: "items" }],
      });

      if (!order) {
        throw httpError.NotFound("Order not found");
      }

      return res.status(200).json({
        status: true,
        data: order,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch order",
      });
    }
  },

  cancelOrder: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const orderId = Number(req.params.id);

      const cancelledOrder = await sequelize.transaction(async (t) => {
        const order: any = await Order.findOne({
          where: { id: orderId, user_id: userId },
          include: [{ model: OrderItem, as: "items" }],
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (!order) {
          throw httpError.NotFound("Order not found");
        }

        // State Machine Guard: Only allow cancelling if not yet shipped
        if (
          order.status !== ORDER_STATUS.PENDING &&
          order.status !== ORDER_STATUS.CONFIRMED
        ) {
          throw httpError.BadRequest(
            "Order cannot be cancelled because it is already being processed or shipped"
          );
        }

        // Restore Inventory for each item
        for (const item of order.items) {
          const inventory: any = await Inventory.findOne({
            where: { variant_id: item.variant_id },
            lock: t.LOCK.UPDATE,
            transaction: t,
          });

          if (inventory) {
            if (order.payment_method === PAYMENT_METHODS.COD) {
              await inventory.update(
                { quantity: inventory.quantity + item.quantity },
                { transaction: t }
              );
            } else {
              await inventory.update(
                {
                  reserved_quantity: Math.max(
                    0,
                    inventory.reserved_quantity - item.quantity
                  ),
                },
                { transaction: t }
              );
            }
          }
        }

        await order.update({ status: ORDER_STATUS.CANCELLED }, { transaction: t });
        return order;
      });

      return res.status(200).json({
        status: true,
        message: "Order cancelled and stock restored successfully",
        data: cancelledOrder,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to cancel order",
      });
    }
  },
};