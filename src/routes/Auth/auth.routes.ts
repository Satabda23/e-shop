import express from "express";
import AuthController from "../../controllers/auth/AuthController";
import jwt from "../../middleware/jwt";
import { validateBody } from "../../middleware/validate";
import {
  sendOtpSchema,
  verifyOtpSchema,
} from "../../validations/auth.validation";

const router = express.Router();

router.post(
  "/login/send-otp",
  validateBody(sendOtpSchema),
  AuthController.loginSendOtp,
);
router.post(
  "/login/verify-otp",
  validateBody(verifyOtpSchema),
  AuthController.loginVerifyOtp,
);

router.get("/me", jwt.verifyAccessToken, AuthController.getMe);
router.post("/refresh", AuthController.refreshToken);
router.post("/logout", jwt.verifyAccessToken, AuthController.logout);

export default router;
