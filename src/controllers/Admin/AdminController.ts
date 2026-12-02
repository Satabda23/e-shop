import { Request, Response } from "express";
import httpError from "http-errors";
import { Op } from "sequelize";
import sequelize from "../../config/sequelize";
import Order from "../../models/order.model";
import OrderItem from "../../models/order-item.model";
import User from "../../models/user.model";
import Inventory from "../../models/inventory.model";
import ProductVariant from "../../models/product-variant.model";
import Product from "../../models/product.model";
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  USER_ROLES,
  USER_STATUS,
} from "../../helpers/constants/constants";

export default {
  
  getDashboardStats: async (req: Request, res: Response) => {
    try {
      const [revenueResult, ordersByStatus, totalCustomers, lowStockItems] =
        await Promise.all([
          Order.findOne({
            where: { payment_status: PAYMENT_STATUS.PAID },
            attributes: [
              [sequelize.fn("SUM", sequelize.col("total_amount")), "total_revenue"],
              [sequelize.fn("COUNT", sequelize.col("id")), "paid_orders_count"],
            ],
            raw: true,
          }) as Promise<any>,

          Order.findAll({
            attributes: [
              "status",
              [sequelize.fn("COUNT", sequelize.col("id")), "count"],
            ],
            group: ["status"],
            raw: true,
          }),

          User.count({
            where: { role: USER_ROLES.CUSTOMER },
          }),

          Inventory.findAll({
            where: sequelize.literal(
              "(quantity - reserved_quantity) <= low_stock_threshold"
            ),
            include: [
              {
                model: ProductVariant,
                as: "variant",
                attributes: ["id", "sku", "color", "size"],
                include: [
                  {
                    model: Product,
                    as: "product",
                    attributes: ["id", "name", "slug"],
                  },
                ],
              },
            ],
            limit: 20,
          }),
        ]);

      return res.status(200).json({
        status: true,
        data: {
          revenue: {
            total_revenue: Number(revenueResult?.total_revenue || 0),
            paid_orders_count: Number(revenueResult?.paid_orders_count || 0),
          },
          orders_by_status: ordersByStatus,
          total_customers: totalCustomers,
          low_stock_alerts: lowStockItems,
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to load dashboard metrics",
      });
    }
  },

  getAllOrders: async (req: Request, res: Response) => {
    try {
      const { page = 1, limit = 20, status, payment_status, search } = req.query;
      const pageNumber = Math.max(1, Number(page));
      const pageSize = Math.min(100, Math.max(1, Number(limit)));
      const offset = (pageNumber - 1) * pageSize;
      const whereClause: any = {};
      if (status) whereClause.status = Number(status);
      if (payment_status) whereClause.payment_status = Number(payment_status);
      if (search && String(search).trim() !== "") {
        whereClause.order_number = {
          [Op.like]: `%${String(search).trim()}%`,
        };
      }

      const { count, rows } = await Order.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "first_name", "last_name", "phone", "email"],
          },
          {
            model: OrderItem,
            as: "items",
          },
        ],
        order: [["created_at", "DESC"]],
        limit: pageSize,
        offset,
        distinct: true,
      });

      return res.status(200).json({
        status: true,
        data: rows,
        pagination: {
          total_items: count,
          total_pages: Math.ceil(count / pageSize),
          current_page: pageNumber,
          limit: pageSize,
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch orders",
      });
    }
  },

  updateOrderStatus: async (req: Request, res: Response) => {
    try {
      const orderId = Number(req.params.id);
      const { status } = req.body || {};
      const validStatuses = Object.values(ORDER_STATUS) as number[];
      if (!status || !validStatuses.includes(Number(status))) {
        throw httpError.BadRequest("A valid order status is required");
      }
      const order: any = await Order.findByPk(orderId);
      if (!order) {
        throw httpError.NotFound("Order not found");
      }

      await order.update({ status: Number(status) });

      return res.status(200).json({
        status: true,
        message: "Order status updated successfully",
        data: order,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update order status",
      });
    }
  },

  getCustomers: async (req: Request, res: Response) => {
    try {
      const { page = 1, limit = 20, search } = req.query;
      const pageNumber = Math.max(1, Number(page));
      const pageSize = Math.min(100, Math.max(1, Number(limit)));
      const offset = (pageNumber - 1) * pageSize;
      const whereClause: any = { role: USER_ROLES.CUSTOMER };
      if (search && String(search).trim() !== "") {
        const term = `%${String(search).trim()}%`;
        whereClause[Op.or] = [
          { phone: { [Op.like]: term } },
          { first_name: { [Op.like]: term } },
          { last_name: { [Op.like]: term } },
          { email: { [Op.like]: term } },
        ];
      }

      const { count, rows } = await User.findAndCountAll({
        where: whereClause,
        attributes: { exclude: ["password"] },
        order: [["created_at", "DESC"]],
        limit: pageSize,
        offset,
      });

      return res.status(200).json({
        status: true,
        data: rows,
        pagination: {
          total_items: count,
          total_pages: Math.ceil(count / pageSize),
          current_page: pageNumber,
          limit: pageSize,
        },
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch customers",
      });
    }
  },

  updateCustomerStatus: async (req: Request, res: Response) => {
    try {
      const customerId = Number(req.params.id);
      const { is_active, status } = req.body || {};
      const customer: any = await User.findOne({
        where: { id: customerId, role: USER_ROLES.CUSTOMER },
      });

      if (!customer) {
        throw httpError.NotFound("Customer not found");
      }

      await customer.update({
        ...(is_active !== undefined && { is_active: Boolean(is_active) }),
        ...(status !== undefined && { status: Number(status) }),
      });

      return res.status(200).json({
        status: true,
        message: "Customer account status updated",
        data: customer,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update customer status",
      });
    }
  },
};