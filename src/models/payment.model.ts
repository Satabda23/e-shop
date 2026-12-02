import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Order from "./order.model";
import User from "./user.model";
import { PAYMENT_STATUS } from "../helpers/constants/constants";

const Payment = sequelize.define(
  "payment",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "orders",
        key: "id",
      },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    },
    provider: {
      type: DataTypes.STRING(50),
      defaultValue: "razorpay",
      allowNull: false,
    },
    provider_order_id: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true, 
    },
    provider_payment_id: {
      type: DataTypes.STRING(150),
      allowNull: true,
      unique: true, 
    },
    provider_signature: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: "INR",
      allowNull: false,
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: PAYMENT_STATUS.PENDING,
      allowNull: false,
    },
    raw_response: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "payments",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["provider_order_id"],
      },
      {
        fields: ["order_id"],
      },
    ],
  }
);


Order.hasMany(Payment, {
  foreignKey: "order_id",
  as: "payments",
});

Payment.belongsTo(Order, {
  foreignKey: "order_id",
  as: "order",
});

User.hasMany(Payment, {
  foreignKey: "user_id",
  as: "payments",
});

Payment.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

export default Payment;