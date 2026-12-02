import express from "express";
import UserController from "../../controllers/users/UserController";
import jwt from "../../middleware/jwt";

const router = express.Router();

router.get("/me", jwt.verifyAccessToken, UserController.getProfile);
router.patch("/me", jwt.verifyAccessToken, UserController.updateProfile);

export default router;