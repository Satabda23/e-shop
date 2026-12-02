import express from "express";
import WishlistController from "../../controllers/wishlist/WishlistController";
import jwt from "../../middleware/jwt";

const router = express.Router();

router.use(jwt.verifyAccessToken);

router.get("/", WishlistController.getWishlist);
router.post("/items", WishlistController.addToWishlist);
router.delete("/items/:productId", WishlistController.removeFromWishlist);

export default router;