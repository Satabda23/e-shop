import express from "express";
import CategoryController from "../../controllers/categories/CategoryController";
import jwt from "../../middleware/jwt";
import { checkRole } from "../../middleware/permissions";
import { USER_ROLES } from "../../helpers/constants/constants";

const router = express.Router();

// Public Storefront Endpoints
router.get("/", CategoryController.getCategoryTree);
router.get("/:slug", CategoryController.getCategoryBySlug);

// Admin-Protected Endpoints (Only store admins can create/update categories)
router.post(
  "/",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  CategoryController.createCategory
);

router.patch(
  "/:id",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  CategoryController.updateCategory
);

export default router;