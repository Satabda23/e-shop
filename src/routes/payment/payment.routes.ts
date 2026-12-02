import express from "express";
import PaymentController from "../../controllers/payments/PaymentController";
import jwt from "../../middleware/jwt";

const router = express.Router();

router.post("/webhook", PaymentController.handleWebhook);
router.post("/create", jwt.verifyAccessToken, PaymentController.createPaymentOrder);
router.post("/verify", jwt.verifyAccessToken, PaymentController.verifyPayment);

export default router;