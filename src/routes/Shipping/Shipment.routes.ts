import express from "express";
import ShipmentController from "../../controllers/shipping/ShippingController";
import jwt from "../../middleware/jwt";
import { checkRole } from "../../middleware/permissions";
import { USER_ROLES } from "../../helpers/constants/constants";

const router = express.Router();

router.get(
  "/orders/:orderId",
  jwt.verifyAccessToken,
  ShipmentController.getOrderTracking,
);

router.post(
  "/orders/:orderId/ship",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  ShipmentController.shipOrder,
);
router.patch(
  "/:id/status",
  jwt.verifyAccessToken,
  checkRole([USER_ROLES.ADMIN]),
  ShipmentController.updateShipmentStatus,
);

export default router;
