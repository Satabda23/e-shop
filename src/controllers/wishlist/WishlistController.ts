import { Request, Response } from "express";
import httpError from "http-errors";
import WishlistItem from "../../models/wishlist-item.model";
import Product from "../../models/product.model";
import ProductImage from "../../models/product-image.model";

export default {
  getWishlist: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const items = await WishlistItem.findAll({
        where: { user_id: userId },
        include: [
          {
            model: Product,
            as: "product",
            where: { is_active: true },
            attributes: [
              "id",
              "name",
              "slug",
              "subtitle",
              "base_price",
              "sale_price",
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
        ],
        order: [["created_at", "DESC"]],
      });

      return res.status(200).json({
        status: true,
        data: items,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch favorites",
      });
    }
  },

  addToWishlist: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { product_id } = req.body || {};

      if (!product_id) {
        throw httpError.BadRequest("product_id is required");
      }

      const product = await Product.findOne({
        where: { id: Number(product_id), is_active: true },
      });

      if (!product) {
        throw httpError.NotFound("Product not found");
      }

      const [wishlistItem, created] = await WishlistItem.findOrCreate({
        where: {
          user_id: userId,
          product_id: Number(product_id),
        },
      });

      return res.status(created ? 201 : 200).json({
        status: true,
        message: created ? "Saved to Favorites" : "Already in Favorites",
        data: wishlistItem,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to save to Favorites",
      });
    }
  },

  removeFromWishlist: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const productId = Number(req.params.productId);

      const deletedCount = await WishlistItem.destroy({
        where: {
          user_id: userId,
          product_id: productId,
        },
      });

      if (deletedCount === 0) {
        throw httpError.NotFound("Product was not found in your Favorites");
      }

      return res.status(200).json({
        status: true,
        message: "Removed from Favorites",
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to remove from Favorites",
      });
    }
  },
};
