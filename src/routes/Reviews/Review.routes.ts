import express from "express";
import ReviewController from "../../controllers/reviews/ReviewController";
import jwt from "../../middleware/jwt";

const router = express.Router();


router.get("/products/:productId", ReviewController.getProductReviews);
router.post("/products/:productId", jwt.verifyAccessToken, ReviewController.createReview);
router.delete("/:id", jwt.verifyAccessToken, ReviewController.deleteReview);

export default router;