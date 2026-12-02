import express from "express";
import CartController from "../../controllers/cart/CartController";
import jwt from "../../middleware/jwt";
import { validateBody } from "../../middleware/validate";
import { addToCartSchema } from "../../validations/order.validation";

const router = express.Router();

router.use(jwt.verifyAccessToken);

router.get("/", CartController.getCart);
router.post("/items", validateBody(addToCartSchema), CartController.addItem);
router.patch("/items/:id", CartController.updateItemQuantity);
router.delete("/items/:id", CartController.removeItem);

export default router;
