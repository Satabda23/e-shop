import { Request, Response } from "express";
import httpError from "http-errors";
import Address from "../../models/address.model";
import { ADDRESS_TYPES } from "../../helpers/constants/constants";

export default {
  getAddresses: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;

      const addresses = await Address.findAll({
        where: { user_id: userId },
        order: [
          ["is_default", "DESC"],
          ["created_at", "DESC"],
        ],
      });

      return res.status(200).json({
        status: true,
        data: addresses,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch addresses",
      });
    }
  },

  createAddress: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const {
        address_type = ADDRESS_TYPES.HOME,
        recipient_name,
        phone,
        street_address,
        apartment,
        city,
        state,
        postal_code,
        country = "India",
        is_default = false,
      } = req.body || {};

      if (
        !recipient_name ||
        !phone ||
        !street_address ||
        !city ||
        !state ||
        !postal_code
      ) {
        throw httpError.BadRequest(
          "recipient_name, phone, street_address, city, state, and postal_code are required",
        );
      }

      const addressCount = await Address.count({ where: { user_id: userId } });
      const shouldBeDefault = addressCount === 0 ? true : Boolean(is_default);

      if (shouldBeDefault) {
        await Address.update(
          { is_default: false },
          { where: { user_id: userId } },
        );
      }

      const newAddress = await Address.create({
        user_id: userId,
        address_type,
        recipient_name: recipient_name.trim(),
        phone: phone.trim(),
        street_address: street_address.trim(),
        apartment: apartment ? apartment.trim() : null,
        city: city.trim(),
        state: state.trim(),
        postal_code: postal_code.trim(),
        country: country.trim(),
        is_default: shouldBeDefault,
      });

      return res.status(201).json({
        status: true,
        message: "Address added successfully",
        data: newAddress,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to add address",
      });
    }
  },

  updateAddress: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const addressId = req.params.id;
      const address: any = await Address.findOne({
        where: { id: addressId, user_id: userId },
      });

      if (!address) {
        throw httpError.NotFound("Address not found or does not belong to you");
      }

      if (req.body.is_default === true) {
        await Address.update(
          { is_default: false },
          { where: { user_id: userId } },
        );
      }

      await address.update(req.body);

      return res.status(200).json({
        status: true,
        message: "Address updated successfully",
        data: address,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update address",
      });
    }
  },

  deleteAddress: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const addressId = req.params.id;
      const address = await Address.findOne({
        where: { id: addressId, user_id: userId },
      });

      if (!address) {
        throw httpError.NotFound("Address not found or does not belong to you");
      }

      await address.destroy();

      return res.status(200).json({
        status: true,
        message: "Address deleted successfully",
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to delete address",
      });
    }
  },

  setDefaultAddress: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const addressId = req.params.id;

      const address: any = await Address.findOne({
        where: { id: addressId, user_id: userId },
      });

      if (!address) {
        throw httpError.NotFound("Address not found");
      }

      await Address.update(
        { is_default: false },
        { where: { user_id: userId } },
      );

      await address.update({ is_default: true });

      return res.status(200).json({
        status: true,
        message: "Default address updated",
        data: address,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to set default address",
      });
    }
  },
};
