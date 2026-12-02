import { Request, Response } from "express";
import httpError from "http-errors";
import sequelize from "../../config/sequelize";
import Order from "../../models/order.model";
import Shipment from "../../models/shipment.model";
import User from "../../models/user.model";
import { ORDER_STATUS, SHIPMENT_STATUS } from "../../helpers/constants/constants";
import { notificationQueue } from "../../queues/notification.queue";

export default {
 
  shipOrder: async (req: Request, res: Response) => {
    try {
      const orderId = Number(req.params.orderId);
      const { carrier, tracking_number, tracking_url, estimated_delivery_at } = req.body || {};

      if (!carrier || !tracking_number) {
        throw httpError.BadRequest("carrier and tracking_number are required");
      }

      const result = await sequelize.transaction(async (t) => {
        const order: any = await Order.findByPk(orderId, {
          include: [{ model: User, as: "user", attributes: ["id", "phone"] }],
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (!order) {
          throw httpError.NotFound("Order not found");
        }

        if (order.status === ORDER_STATUS.CANCELLED) {
          throw httpError.BadRequest("Cannot ship a cancelled order");
        }

        // Prevent duplicate shipments for the same order
        const existingShipment = await Shipment.findOne({
          where: { order_id: orderId },
          transaction: t,
        });

        if (existingShipment) {
          throw httpError.Conflict("Shipment already created for this order");
        }

        const shipment = await Shipment.create(
          {
            order_id: orderId,
            carrier: String(carrier).trim(),
            tracking_number: String(tracking_number).trim(),
            tracking_url: tracking_url ? String(tracking_url).trim() : null,
            status: SHIPMENT_STATUS.SHIPPED,
            shipped_at: new Date(),
            estimated_delivery_at: estimated_delivery_at ? new Date(estimated_delivery_at) : null,
          },
          { transaction: t }
        );

        await order.update({ status: ORDER_STATUS.SHIPPED }, { transaction: t });

        return { order, shipment };
      });

      // Push asynchronous customer notification job to BullMQ
      await notificationQueue.add("order.shipped", {
        type: "ORDER_SHIPPED",
        phone: result.order.user?.phone,
        order_number: result.order.order_number,
        carrier,
        tracking_number,
      });

      return res.status(201).json({
        status: true,
        message: "Order marked as shipped and customer notified",
        data: result.shipment,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to ship order",
      });
    }
  },

  updateShipmentStatus: async (req: Request, res: Response) => {
    try {
      const shipmentId = Number(req.params.id);
      const { status } = req.body || {};

      if (!status) {
        throw httpError.BadRequest("status is required");
      }

      const updatedShipment = await sequelize.transaction(async (t) => {
        const shipment: any = await Shipment.findByPk(shipmentId, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });

        if (!shipment) {
          throw httpError.NotFound("Shipment not found");
        }

        const updatePayload: any = { status: Number(status) };

        if (Number(status) === SHIPMENT_STATUS.DELIVERED) {
          updatePayload.delivered_at = new Date();
          await Order.update(
            { status: ORDER_STATUS.DELIVERED },
            { where: { id: shipment.order_id }, transaction: t }
          );
        }

        await shipment.update(updatePayload, { transaction: t });
        return shipment;
      });

      return res.status(200).json({
        status: true,
        message: "Shipment status updated",
        data: updatedShipment,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update shipment status",
      });
    }
  },


  getOrderTracking: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const orderId = Number(req.params.orderId);
      const order: any = await Order.findOne({
        where: { id: orderId, user_id: userId },
        include: [{ model: Shipment, as: "shipment" }],
      });

      if (!order) {
        throw httpError.NotFound("Order not found");
      }

      return res.status(200).json({
        status: true,
        data: {
          order_number: order.order_number,
          order_status: order.status,
          shipment: order.shipment || null,
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch tracking info",
      });
    }
  },
};