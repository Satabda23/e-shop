import express from "express";
import VariantController from "../../controllers/inventory/VariantController";
import jwt from "../../middleware/jwt";
import { checkRole } from "../../middleware/permissions";
import { USER_ROLES } from "../../helpers/constants/constants";

const router = express.Router();

// Admin-only endpoints for inventory and gallery management
router.use(jwt.verifyAccessToken, checkRole([USER_ROLES.ADMIN]));

router.post("/products/:id/variants", VariantController.createVariant);
router.post("/products/:id/images", VariantController.addImage);
router.patch("/inventory/:variantId", VariantController.updateStock);
router.delete("/images/:id", VariantController.deleteImage);

export default router;