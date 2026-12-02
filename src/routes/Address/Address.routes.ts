import express from "express";
import AddressController from "../../controllers/Address/AddressController";
import jwt from "../../middleware/jwt";

const router = express.Router();

router.use(jwt.verifyAccessToken);

router.get("/", AddressController.getAddresses);
router.post("/", AddressController.createAddress);
router.patch("/:id", AddressController.updateAddress);
router.delete("/:id", AddressController.deleteAddress);
router.patch("/:id/default", AddressController.setDefaultAddress);

export default router;