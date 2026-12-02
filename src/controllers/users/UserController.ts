import { Request, Response } from "express";
import httpError from "http-errors";
import { Op } from "sequelize";
import User from "../../models/user.model";
import Address from "../../models/address.model";

export default {
  getProfile: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const user = await User.findByPk(userId, {
        attributes: { exclude: ["password"] },
        include: [
          {
            model: Address,
            as: "addresses",
            required: false,
          },
        ],
      });

      if (!user) {
        throw httpError.NotFound("User not found");
      }
      return res.status(200).json({
        status: true,
        data: user,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to fetch profile",
      });
    }
  },

  updateProfile: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const { first_name, last_name, email } = req.body || {};

      if (email && email.trim() !== "") {
        const emailLower = email.trim().toLowerCase();
        const existingEmailUser = await User.findOne({
          where: {
            email: emailLower,
            id: { [Op.ne]: userId },
          },
        });

        if (existingEmailUser) {
          throw httpError.Conflict(
            "This email is already in use by another account",
          );
        }
      }

      await User.update(
        {
          ...(first_name !== undefined && { first_name: first_name.trim() }),
          ...(last_name !== undefined && { last_name: last_name.trim() }),
          ...(email !== undefined && { email: email.trim().toLowerCase() }),
        },
        { where: { id: userId } },
      );

      const updatedUser = await User.findByPk(userId, {
        attributes: { exclude: ["password"] },
      });

      return res.status(200).json({
        status: true,
        message: "Profile updated successfully",
        data: updatedUser,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "Failed to update profile",
      });
    }
  },
};
