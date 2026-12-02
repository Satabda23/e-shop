import express from "express";
import OrderController from "../../controllers/order/OrderController";
import jwt from "../../middleware/jwt";

const router = express.Router();

router.use(jwt.verifyAccessToken);

router.post("/", OrderController.createOrder);
router.get("/", OrderController.getOrders);
router.get("/:id", OrderController.getOrderById);
router.post("/:id/cancel", OrderController.cancelOrder);

export default router;