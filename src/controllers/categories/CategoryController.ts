import { Request, Response } from "express";
import httpError from "http-errors";
import Category from "../../models/category.model";
import { generateSlug } from "../../utils/slug";
import {
  getRedis,
  setRedis,
  clearRedisByPattern,
} from "../../services/storage/redis.service";
import { RedisKey, CACHE_TTL } from "../../helpers/redisKeys";

export default {
  getCategoryTree: async (req: Request, res: Response) => {
    try {
      const cacheKey = RedisKey.categoryTree();
      const cached = await getRedis(cacheKey);
      if (cached) {
        return res.status(200).json({
          status: true,
          cached: true,
          data: cached,
        });
      }

      const categories = await Category.findAll({
        where: {
          parent_id: null,
          is_active: true,
        },
        include: [
          {
            model: Category,
            as: "children",
            where: { is_active: true },
            required: false,
            include: [
              {
                model: Category,
                as: "children",
                where: { is_active: true },
                required: false,
              },
            ],
          },
        ],
        order: [
          ["id", "ASC"],
          [{ model: Category, as: "children" }, "id", "ASC"],
        ],
      });

      await setRedis(cacheKey, categories, CACHE_TTL.CATEGORIES);

      return res.status(200).json({
        status: true,
        cached: false,
        data: categories,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch categories",
      });
    }
  },

  getCategoryBySlug: async (req: Request, res: Response) => {
    try {
      const slug = String(req.params.slug);
      const cacheKey = RedisKey.categorySlug(slug);
      const cached = await getRedis(cacheKey);

      if (cached) {
        return res.status(200).json({
          status: true,
          cached: true,
          data: cached,
        });
      }

      const category = await Category.findOne({
        where: { slug, is_active: true },
        include: [
          {
            model: Category,
            as: "parent",
          },
          {
            model: Category,
            as: "children",
            where: { is_active: true },
            required: false,
          },
        ],
      });

      if (!category) {
        throw httpError.NotFound(`Category with slug '${slug}' not found`);
      }

      await setRedis(cacheKey, category, CACHE_TTL.CATEGORIES);

      return res.status(200).json({
        status: true,
        cached: false,
        data: category,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch category",
      });
    }
  },

  createCategory: async (req: Request, res: Response) => {
    try {
      const {
        name,
        parent_id = null,
        description,
        image_url,
        is_active = true,
      } = req.body || {};

      if (!name || name.trim() === "") {
        throw httpError.BadRequest("Category name is required");
      }

      let level = 0;
      if (parent_id) {
        const parentCategory: any = await Category.findByPk(Number(parent_id));
        if (!parentCategory) {
          throw httpError.BadRequest("Specified parent category does not exist");
        }
        level = parentCategory.level + 1;
      }

      let baseSlug = generateSlug(name);
      let uniqueSlug = baseSlug;
      let counter = 1;

      while (await Category.findOne({ where: { slug: uniqueSlug } })) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter++;
      }

      const newCategory = await Category.create({
        name: name.trim(),
        slug: uniqueSlug,
        description: description ? description.trim() : null,
        image_url: image_url ? image_url.trim() : null,
        parent_id: parent_id ? Number(parent_id) : null,
        level,
        is_active: Boolean(is_active),
      });

      await clearRedisByPattern("cache:categories:*");

      return res.status(201).json({
        status: true,
        message: "Category created successfully",
        data: newCategory,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to create category",
      });
    }
  },

  updateCategory: async (req: Request, res: Response) => {
    try {
      const categoryId = Number(req.params.id);
      const category: any = await Category.findByPk(categoryId);

      if (!category) {
        throw httpError.NotFound("Category not found");
      }

      const { name, description, image_url, is_active } = req.body || {};

      let slug = category.slug;
      if (name && name.trim() !== category.name) {
        slug = generateSlug(name);
      }

      await category.update({
        ...(name && { name: name.trim() }),
        ...(slug && { slug }),
        ...(description !== undefined && { description }),
        ...(image_url !== undefined && { image_url }),
        ...(is_active !== undefined && { is_active: Boolean(is_active) }),
      });

      await clearRedisByPattern("cache:categories:*");

      return res.status(200).json({
        status: true,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update category",
      });
    }
  },
};