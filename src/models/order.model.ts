import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import User from "./user.model";
import {
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
} from "../helpers/constants/constants";

const Order = sequelize.define(
  "order",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    order_number: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true, 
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

    idempotency_key: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true, 
    },

    status: {
      type: DataTypes.TINYINT,
      defaultValue: ORDER_STATUS.PENDING,
      allowNull: false,
    },

    payment_status: {
      type: DataTypes.TINYINT,
      defaultValue: PAYMENT_STATUS.PENDING,
      allowNull: false,
    },

    payment_method: {
      type: DataTypes.TINYINT,
      defaultValue: PAYMENT_METHODS.ONLINE,
      allowNull: false,
    },

    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },

    shipping_fee: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.0,
      allowNull: false,
    },

    discount_amount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.0,
      allowNull: false,
    },

    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },

    shipping_address: {
      type: DataTypes.JSON, // Frozen address snapshot at purchase time
      allowNull: false,
    },
    
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "orders",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["order_number"],
      },
      {
        fields: ["user_id", "created_at"], 
      },
      {
        fields: ["status"], 
      },
    ],
  }
);

User.hasMany(Order, {
  foreignKey: "user_id",
  as: "orders",
});

Order.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

export default Order;