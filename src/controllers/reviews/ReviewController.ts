import { Request, Response } from "express";
import httpError from "http-errors";
import sequelize from "../../config/sequelize";
import Review from "../../models/review.model";
import Product from "../../models/product.model";
import ProductVariant from "../../models/product-variant.model";
import Order from "../../models/order.model";
import OrderItem from "../../models/order-item.model";
import User from "../../models/user.model";
import { ORDER_STATUS } from "../../helpers/constants/constants";

export default {

  getProductReviews: async (req: Request, res: Response) => {
    try {
      const productId = Number(req.params.productId);
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
      const offset = (page - 1) * limit;
      const stats: any = await Review.findOne({
        where: { product_id: productId },
        attributes: [
          [sequelize.fn("AVG", sequelize.col("rating")), "average_rating"],
          [sequelize.fn("COUNT", sequelize.col("id")), "total_reviews"],
        ],
        raw: true,
      });
      const { count, rows } = await Review.findAndCountAll({
        where: { product_id: productId },
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "first_name", "last_name"],
          },
        ],
        order: [["created_at", "DESC"]],
        limit,
        offset,
      });

      return res.status(200).json({
        status: true,
        summary: {
          average_rating: stats?.average_rating
            ? Number(Number(stats.average_rating).toFixed(1))
            : 0,
          total_reviews: Number(stats?.total_reviews || 0),
        },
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
        message: error.message || "Failed to fetch reviews",
      });
    }
  },

  createReview: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const productId = Number(req.params.productId);
      const { rating, title, comment } = req.body || {};

      if (!rating || Number(rating) < 1 || Number(rating) > 5) {
        throw httpError.BadRequest("Rating must be between 1 and 5");
      }

      const product = await Product.findByPk(productId);
      if (!product) {
        throw httpError.NotFound("Product not found");
      }

      const existingReview = await Review.findOne({
        where: { user_id: userId, product_id: productId },
      });
      if (existingReview) {
        throw httpError.Conflict("You have already reviewed this product");
      }

      const deliveredPurchase = await OrderItem.findOne({
        include: [
          {
            model: Order,
            as: "order",
            where: {
              user_id: userId,
              status: ORDER_STATUS.DELIVERED,
            },
          },
          {
            model: ProductVariant,
            as: "variant",
            where: { product_id: productId },
          },
        ],
      });

      const review = await Review.create({
        user_id: userId,
        product_id: productId,
        rating: Number(rating),
        title: title ? String(title).trim() : null,
        comment: comment ? String(comment).trim() : null,
        is_verified_purchase: Boolean(deliveredPurchase),
      });

      return res.status(201).json({
        status: true,
        message: "Review submitted successfully",
        data: review,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to submit review",
      });
    }
  },

  deleteReview: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const reviewId = Number(req.params.id);

      const deleted = await Review.destroy({
        where: { id: reviewId, user_id: userId },
      });

      if (deleted === 0) {
        throw httpError.NotFound("Review not found or unauthorized");
      }

      return res.status(200).json({
        status: true,
        message: "Review deleted successfully",
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to delete review",
      });
    }
  },
};