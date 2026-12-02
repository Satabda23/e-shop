import { Request, Response } from "express";
import crypto from "crypto";
import axios from "axios";
import httpError from "http-errors";
import sequelize from "../../config/sequelize";
import Order from "../../models/order.model";
import OrderItem from "../../models/order-item.model";
import Payment from "../../models/payment.model";
import Inventory from "../../models/inventory.model";
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
} from "../../helpers/constants/constants";

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || "";
const RAZORPAY_KEY_SECRET =
  process.env.RAZORPAY_KEY_SECRET || "dev_razorpay_secret_key";
const RAZORPAY_WEBHOOK_SECRET =
  process.env.RAZORPAY_WEBHOOK_SECRET || "dev_webhook_secret";

async function settleOrderPayment(
  orderId: number,
  providerOrderId: string,
  providerPaymentId: string,
  providerSignature: string | null,
  rawResponse: any,
) {
  return await sequelize.transaction(async (t) => {
    const order: any = await Order.findByPk(orderId, {
      include: [{ model: OrderItem, as: "items" }],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!order) {
      throw httpError.NotFound("Order not found");
    }

    // Idempotency Check: If already paid, do not double-deduct stock!
    if (order.payment_status === PAYMENT_STATUS.PAID) {
      return order;
    }

    const payment: any = await Payment.findOne({
      where: { provider_order_id: providerOrderId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (payment) {
      await payment.update(
        {
          provider_payment_id: providerPaymentId,
          provider_signature: providerSignature,
          status: PAYMENT_STATUS.PAID,
          raw_response: rawResponse,
        },
        { transaction: t },
      );
    }

    // Update Order Status -> CONFIRMED and Payment Status -> PAID
    await order.update(
      {
        payment_status: PAYMENT_STATUS.PAID,
        status: ORDER_STATUS.CONFIRMED,
      },
      { transaction: t },
    );

    // Finalize Inventory: convert reserved_quantity into physical quantity deduction
    for (const item of order.items) {
      const inventory: any = await Inventory.findOne({
        where: { variant_id: item.variant_id },
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (inventory) {
        await inventory.update(
          {
            quantity: Math.max(0, inventory.quantity - item.quantity),
            reserved_quantity: Math.max(
              0,
              inventory.reserved_quantity - item.quantity,
            ),
          },
          { transaction: t },
        );
      }
    }

    return order;
  });
}

export default {
  createPaymentOrder: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { order_id } = req.body || {};

      if (!order_id) {
        throw httpError.BadRequest("order_id is required");
      }

      const order: any = await Order.findOne({
        where: { id: Number(order_id), user_id: userId },
      });

      if (!order) {
        throw httpError.NotFound("Order not found");
      }

      if (order.payment_status === PAYMENT_STATUS.PAID) {
        throw httpError.BadRequest("This order has already been paid for");
      }

      if (order.status === ORDER_STATUS.CANCELLED) {
        throw httpError.BadRequest("Cannot pay for a cancelled order");
      }

      const amountInPaise = Math.round(Number(order.total_amount) * 100);
      let razorpayOrderData: any;

      if (RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
        // Live / Test Razorpay API call via Basic Auth
        const auth = Buffer.from(
          `${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`,
        ).toString("base64");
        const rzpResponse = await axios.post(
          "https://api.razorpay.com/v1/orders",
          {
            amount: amountInPaise,
            currency: "INR",
            receipt: order.order_number,
          },
          {
            headers: {
              Authorization: `Basic ${auth}`,
              "Content-Type": "application/json",
            },
          },
        );
        razorpayOrderData = rzpResponse.data;
      } else {
        // Dev Sandbox Mock Fallback when Razorpay keys are not set in .env
        const mockOrderId = `order_mock_${Date.now()}`;
        razorpayOrderData = {
          id: mockOrderId,
          amount: amountInPaise,
          currency: "INR",
          receipt: order.order_number,
          status: "created",
          dev_mode: true,
        };
        console.log(
          `\n[DEV PAYMENT SANDBOX] Created Mock Razorpay Order: ${mockOrderId}\n`,
        );
      }

      // Save Payment Ledger row
      const payment = await Payment.create({
        order_id: order.id,
        user_id: userId,
        provider: "razorpay",
        provider_order_id: razorpayOrderData.id,
        amount: order.total_amount,
        currency: "INR",
        status: PAYMENT_STATUS.PENDING,
        raw_response: razorpayOrderData,
      });

      return res.status(201).json({
        status: true,
        message: "Payment order initiated",
        data: {
          payment_id: payment.getDataValue("id"),
          razorpay_order_id: razorpayOrderData.id,
          amount: amountInPaise,
          currency: "INR",
          key_id: RAZORPAY_KEY_ID || "rzp_test_mock_key",
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message:
          error.response?.data?.error?.description ||
          error.message ||
          "Payment initiation failed",
      });
    }
  },

  verifyPayment: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
        req.body || {};

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        throw httpError.BadRequest(
          "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
        );
      }

      // 1. Lookup Payment record
      const payment: any = await Payment.findOne({
        where: { provider_order_id: razorpay_order_id, user_id: userId },
      });

      if (!payment) {
        throw httpError.NotFound("Payment record not found");
      }

      // 2. Cryptographic Signature Verification
      const expectedSignature = crypto
        .createHmac("sha256", RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      const sigBuffer = Buffer.from(String(razorpay_signature), "utf8");
      const expectedBuffer = Buffer.from(expectedSignature, "utf8");
      const isSignatureValid =
        sigBuffer.length === expectedBuffer.length &&
        crypto.timingSafeEqual(sigBuffer, expectedBuffer);

      if (!isSignatureValid) {
        await payment.update({ status: PAYMENT_STATUS.FAILED });
        throw httpError.BadRequest(
          "Payment verification failed: Invalid cryptographic signature",
        );
      }

      // 3. Settle Order & Deduct Stock Atomically
      const confirmedOrder = await settleOrderPayment(
        payment.order_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        req.body,
      );

      return res.status(200).json({
        status: true,
        message: "Payment verified and order confirmed successfully",
        data: confirmedOrder,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Payment verification failed",
      });
    }
  },

  handleWebhook: async (req: Request, res: Response) => {
    try {
      const signature = req.headers["x-razorpay-signature"] as string;
      if (!signature) {
        throw httpError.BadRequest("Missing webhook signature");
      }

      const expectedSignature = crypto
        .createHmac("sha256", RAZORPAY_WEBHOOK_SECRET)
        .update(JSON.stringify(req.body))
        .digest("hex");

      if (signature !== expectedSignature) {
        throw httpError.Unauthorized("Invalid webhook signature");
      }

      const event = req.body.event;
      if (event === "payment.captured") {
        const paymentEntity = req.body.payload?.payment?.entity;
        const providerOrderId = paymentEntity?.order_id;
        const providerPaymentId = paymentEntity?.id;

        const payment: any = await Payment.findOne({
          where: { provider_order_id: providerOrderId },
        });

        if (payment) {
          await settleOrderPayment(
            payment.order_id,
            providerOrderId,
            providerPaymentId,
            signature,
            req.body,
          );
        }
      }

      return res.status(200).json({ status: true, received: true });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message,
      });
    }
  },
};
