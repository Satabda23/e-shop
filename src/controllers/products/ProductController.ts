import { Request, Response } from "express";
import httpError from "http-errors";
import { Op } from "sequelize";
import Product from "../../models/product.model";
import ProductVariant from "../../models/product-variant.model";
import ProductImage from "../../models/product-image.model";
import Inventory from "../../models/inventory.model";
import Category from "../../models/category.model";
import { generateSlug } from "../../utils/slug";
import {
  getRedis,
  setRedis,
  clearRedisByPattern,
} from "../../services/storage/redis.service";
import { RedisKey, CACHE_TTL } from "../../helpers/redisKeys";

export default {
  getProducts: async (req: Request, res: Response) => {
    try {
      const sortedQuery =
        Object.keys(req.query)
          .sort()
          .map((k) => `${k}=${req.query[k]}`)
          .join("&") || "default";

      const cacheKey = RedisKey.productsList(sortedQuery);
      const cached: any = await getRedis(cacheKey);

      if (cached) {
        return res.status(200).json({
          status: true,
          cached: true,
          ...cached,
        });
      }

      const {
        page = 1,
        limit = 20,
        category,
        gender,
        search,
        sort = "newest",
        min_price,
        max_price,
        is_featured,
        is_new_drop,
      } = req.query;

      const pageNumber = Math.max(1, Number(page));
      const pageSize = Math.min(100, Math.max(1, Number(limit)));
      const offset = (pageNumber - 1) * pageSize;
      const whereClause: any = { is_active: true };

      if (gender) {
        whereClause.gender = Number(gender);
      }
      if (is_featured !== undefined) {
        whereClause.is_featured = is_featured === "true" || is_featured === "1";
      }
      if (is_new_drop !== undefined) {
        whereClause.is_new_drop = is_new_drop === "true" || is_new_drop === "1";
      }

      if (min_price || max_price) {
        whereClause.base_price = {};
        if (min_price) whereClause.base_price[Op.gte] = Number(min_price);
        if (max_price) whereClause.base_price[Op.lte] = Number(max_price);
      }

      if (search && String(search).trim() !== "") {
        const searchTerm = `%${String(search).trim()}%`;
        whereClause[Op.or] = [
          { name: { [Op.like]: searchTerm } },
          { subtitle: { [Op.like]: searchTerm } },
        ];
      }

      const categoryInclude: any = {
        model: Category,
        as: "category",
        attributes: ["id", "name", "slug"],
      };

      if (category) {
        if (!isNaN(Number(category))) {
          whereClause.category_id = Number(category);
        } else {
          categoryInclude.where = { slug: String(category) };
        }
      }

      let orderClause: any = [["created_at", "DESC"]];
      if (sort === "price_asc") {
        orderClause = [["base_price", "ASC"]];
      } else if (sort === "price_desc") {
        orderClause = [["base_price", "DESC"]];
      } else if (sort === "featured") {
        orderClause = [
          ["is_featured", "DESC"],
          ["created_at", "DESC"],
        ];
      }

      const { count, rows } = await Product.findAndCountAll({
        where: whereClause,
        include: [categoryInclude],
        limit: pageSize,
        offset,
        order: orderClause,
        distinct: true,
      });

      const totalPages = Math.ceil(count / pageSize);
      const responsePayload = {
        data: rows,
        pagination: {
          total_items: count,
          total_pages: totalPages,
          current_page: pageNumber,
          limit: pageSize,
          has_next: pageNumber < totalPages,
          has_prev: pageNumber > 1,
        },
      };

      await setRedis(cacheKey, responsePayload, CACHE_TTL.PRODUCTS_LIST);

      return res.status(200).json({
        status: true,
        cached: false,
        ...responsePayload,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch products",
      });
    }
  },

  getProductBySlug: async (req: Request, res: Response) => {
    try {
      const slug = String(req.params.slug);
      const cacheKey = RedisKey.productSlug(slug);
      const cached = await getRedis(cacheKey);

      if (cached) {
        return res.status(200).json({
          status: true,
          cached: true,
          data: cached,
        });
      }

      const product: any = await Product.findOne({
        where: { slug, is_active: true },
        include: [
          {
            model: Category,
            as: "category",
            attributes: ["id", "name", "slug"],
          },
          {
            model: ProductImage,
            as: "images",
            order: [["display_order", "ASC"]],
          },
          {
            model: ProductVariant,
            as: "variants",
            where: { is_active: true },
            required: false,
            include: [
              {
                model: Inventory,
                as: "inventory",
                attributes: ["quantity", "reserved_quantity", "low_stock_threshold"],
              },
            ],
          },
        ],
      });

      if (!product) {
        throw httpError.NotFound(`Product with slug '${slug}' was not found`);
      }

      const productJson = product.toJSON();

      if (productJson.variants) {
        productJson.variants = productJson.variants.map((v: any) => {
          const qty = v.inventory?.quantity || 0;
          const reserved = v.inventory?.reserved_quantity || 0;
          const available = Math.max(0, qty - reserved);

          return {
            ...v,
            available_stock: available,
            is_sold_out: available === 0,
            is_low_stock:
              available > 0 &&
              available <= (v.inventory?.low_stock_threshold || 5),
          };
        });
      }

      await setRedis(cacheKey, productJson, CACHE_TTL.PRODUCT_DETAIL);

      return res.status(200).json({
        status: true,
        cached: false,
        data: productJson,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch product",
      });
    }
  },

  createProduct: async (req: Request, res: Response) => {
    try {
      const {
        name,
        subtitle,
        description,
        base_price,
        sale_price,
        category_id,
        gender,
        is_featured = false,
        is_new_drop = false,
        is_active = true,
      } = req.body || {};

      if (!name || !description || base_price === undefined || !category_id) {
        throw httpError.BadRequest(
          "name, description, base_price, and category_id are required fields"
        );
      }

      const categoryExists = await Category.findByPk(Number(category_id));
      if (!categoryExists) {
        throw httpError.BadRequest("Specified category does not exist");
      }

      let baseSlug = generateSlug(name);
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (await Product.findOne({ where: { slug: uniqueSlug } })) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }

      const product = await Product.create({
        name: name.trim(),
        slug: uniqueSlug,
        subtitle: subtitle ? subtitle.trim() : null,
        description: description.trim(),
        base_price: Number(base_price),
        sale_price: sale_price ? Number(sale_price) : null,
        category_id: Number(category_id),
        gender: gender ? Number(gender) : 3,
        is_featured: Boolean(is_featured),
        is_new_drop: Boolean(is_new_drop),
        is_active: Boolean(is_active),
      });

      await clearRedisByPattern("cache:products:*");

      return res.status(201).json({
        status: true,
        message: "Product created successfully",
        data: product,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to create product",
      });
    }
  },

  updateProduct: async (req: Request, res: Response) => {
    try {
      const productId = Number(req.params.id);
      const product: any = await Product.findByPk(productId);
      if (!product) {
        throw httpError.NotFound("Product not found");
      }

      const { name, base_price, sale_price, category_id, ...otherFields } =
        req.body || {};

      if (category_id) {
        const categoryExists = await Category.findByPk(Number(category_id));
        if (!categoryExists) {
          throw httpError.BadRequest("Specified category does not exist");
        }
      }

      let slug = product.slug;
      if (name && name.trim() !== product.name) {
        slug = generateSlug(name);
      }

      await product.update({
        ...otherFields,
        ...(name && { name: name.trim(), slug }),
        ...(base_price !== undefined && { base_price: Number(base_price) }),
        ...(sale_price !== undefined && {
          sale_price: sale_price ? Number(sale_price) : null,
        }),
        ...(category_id && { category_id: Number(category_id) }),
      });

      await clearRedisByPattern("cache:products:*");

      return res.status(200).json({
        status: true,
        message: "Product updated successfully",
        data: product,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update product",
      });
    }
  },
};