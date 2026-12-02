import express from "express";
import AdminController from "../../controllers/Admin/AdminController";
import UploadController from "../../controllers/Admin/UploadController";
import { uploadProductImages } from "../../middleware/uploads";
import jwt from "../../middleware/jwt";
import { checkRole } from "../../middleware/permissions";
import { USER_ROLES } from "../../helpers/constants/constants";

const router = express.Router();

router.use(jwt.verifyAccessToken, checkRole([USER_ROLES.ADMIN]));
router.get("/dashboard", AdminController.getDashboardStats);
router.get("/orders", AdminController.getAllOrders);
router.patch("/orders/:id/status", AdminController.updateOrderStatus);
router.get("/customers", AdminController.getCustomers);
router.patch("/customers/:id/status", AdminController.updateCustomerStatus);
router.post(
  "/upload",
  uploadProductImages.array("images", 5),
  UploadController.uploadImages
);

export default router;