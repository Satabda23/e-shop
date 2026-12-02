import express from "express";
import OrderController from "../../controllers/order/OrderController";
import jwt from "../../middleware/jwt";
import { validateBody } from "../../middleware/validate";
import { createOrderSchema } from "../../validations/order.validation";

const router = express.Router();

router.use(jwt.verifyAccessToken);

router.post("/", validateBody(createOrderSchema), OrderController.createOrder);
router.get("/", OrderController.getOrders);
router.get("/:id", OrderController.getOrderById);
router.post("/:id/cancel", OrderController.cancelOrder);

export default router;