import express from "express";
import authRoutes from "./Auth/auth.routes";
import userRoutes from "../routes/User/User.routes";
import addressRoutes from "../routes/Address/Address.routes";
import categoryRoutes from "../routes/Categories/Category.routes";
import productRoutes from "../routes/Products/Product.routes";
import variantRoutes from "../routes/inventory/variant.routes";
import cartRoutes from "./cart/cart.routes";
import wishlistRoutes from "./wishlist/wishlist.routes";
import orderRoutes from "./order/order.routes";
import paymentRoutes from "./payment/payment.routes";
import shipmentRoutes from "./Shipping/Shipment.routes";
import reviewRoutes from "./Reviews/Review.routes";
import adminRoutes from "./Admin/admin.routes";

const router = express.Router();

router.use("/auth",authRoutes);
router.use("/users", userRoutes);
router.use("/admin", adminRoutes);
router.use("/variants", variantRoutes);
router.use("/addresses", addressRoutes);
router.use("/categories", categoryRoutes);
router.use("/products", productRoutes);
router.use("/carts", cartRoutes);
router.use("/wishlists", wishlistRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/shipping", shipmentRoutes);
router.use("/reviews", reviewRoutes);

export default router;