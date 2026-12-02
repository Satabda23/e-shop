import express from "express";
import ProductController from "../../controllers/products/ProductController";
import jwt from "../../middleware/jwt";
import { checkRole } from "../../middleware/permissions";
import { USER_ROLES } from "../../helpers/constants/constants";

const router = express.Router();

// Public 
router.get("/", ProductController.getProducts);
router.get("/:slug", ProductController.getProductBySlug);

// Admin-Protected Product Management
router.post(
  "/",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  ProductController.createProduct
);

router.patch(
  "/:id",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  ProductController.updateProduct
);

export default router;