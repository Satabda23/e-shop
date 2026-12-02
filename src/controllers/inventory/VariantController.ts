import { Request, Response } from "express";
import httpError from "http-errors";
import sequelize from "../../config/sequelize";
import Product from "../../models/product.model";
import ProductVariant from "../../models/product-variant.model";
import ProductImage from "../../models/product-image.model";
import Inventory from "../../models/inventory.model";

export default {

  createVariant: async (req: Request, res: Response) => {
    try {
      const productId = Number(req.params.id);
      const product = await Product.findByPk(productId);

      if (!product) {
        throw httpError.NotFound("Product not found");
      }

      const {
        sku,
        color,
        color_code,
        size,
        price_override,
        initial_quantity = 0,
        low_stock_threshold = 5,
      } = req.body || {};

      if (!sku || !color || !size) {
        throw httpError.BadRequest("sku, color, and size are required fields");
      }

      // Check for SKU uniqueness
      const existingSku = await ProductVariant.findOne({
        where: { sku: String(sku).trim().toUpperCase() },
      });

      if (existingSku) {
        throw httpError.Conflict(`SKU '${sku}' is already assigned to another variant`);
      }

      const result = await sequelize.transaction(async (t) => {
        const variant: any = await ProductVariant.create(
          {
            product_id: productId,
            sku: String(sku).trim().toUpperCase(),
            color: color.trim(),
            color_code: color_code ? color_code.trim() : null,
            size: size.trim(),
            price_override: price_override ? Number(price_override) : null,
          },
          { transaction: t }
        );

        const inventory = await Inventory.create(
          {
            variant_id: variant.id,
            quantity: Math.max(0, Number(initial_quantity)),
            reserved_quantity: 0,
            low_stock_threshold: Number(low_stock_threshold),
          },
          { transaction: t }
        );

        return { variant, inventory };
      });

      return res.status(201).json({
        status: true,
        message: "Variant and inventory created successfully",
        data: result,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to create variant",
      });
    }
  },

  updateStock: async (req: Request, res: Response) => {
    try {
      const variantId = Number(req.params.variantId);
      const inventory: any = await Inventory.findOne({
        where: { variant_id: variantId },
      });

      if (!inventory) {
        throw httpError.NotFound("Inventory record for this variant not found");
      }

      const { quantity, low_stock_threshold } = req.body || {};

      if (quantity !== undefined && Number(quantity) < inventory.reserved_quantity) {
        throw httpError.BadRequest(
          `Cannot reduce stock below currently reserved quantity (${inventory.reserved_quantity})`
        );
      }

      await inventory.update({
        ...(quantity !== undefined && { quantity: Number(quantity) }),
        ...(low_stock_threshold !== undefined && {
          low_stock_threshold: Number(low_stock_threshold),
        }),
      });

      return res.status(200).json({
        status: true,
        message: "Inventory updated successfully",
        data: inventory,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update inventory",
      });
    }
  },

  addImage: async (req: Request, res: Response) => {
    try {
      const productId = Number(req.params.id);
      const product = await Product.findByPk(productId);

      if (!product) {
        throw httpError.NotFound("Product not found");
      }

      const { image_url, color, alt_text, is_primary = false, display_order = 0 } =
        req.body || {};

      if (!image_url) {
        throw httpError.BadRequest("image_url is required");
      }

      if (is_primary) {
        await ProductImage.update(
          { is_primary: false },
          { where: { product_id: productId } }
        );
      }

      const image = await ProductImage.create({
        product_id: productId,
        image_url: String(image_url).trim(),
        color: color ? String(color).trim() : null,
        alt_text: alt_text ? String(alt_text).trim() : null,
        is_primary: Boolean(is_primary),
        display_order: Number(display_order),
      });

      return res.status(201).json({
        status: true,
        message: "Image added successfully",
        data: image,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to add image",
      });
    }
  },

  deleteImage: async (req: Request, res: Response) => {
    try {
      const imageId = Number(req.params.id);
      const image = await ProductImage.findByPk(imageId);

      if (!image) {
        throw httpError.NotFound("Image not found");
      }

      await image.destroy();

      return res.status(200).json({
        status: true,
        message: "Image deleted successfully",
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to delete image",
      });
    }
  },
};