import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Order from "./order.model";
import { SHIPMENT_STATUS } from "../helpers/constants/constants";

const Shipment = sequelize.define(
  "shipment",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true, // 1-to-1 shipment per order
      references: {
        model: "orders",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    carrier: {
      type: DataTypes.STRING(100),
      allowNull: false, // e.g. "BlueDart", "Delhivery"
    },
    tracking_number: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    tracking_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: SHIPMENT_STATUS.PREPARING,
      allowNull: false,
    },
    shipped_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    estimated_delivery_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    delivered_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "shipments",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["order_id"],
      },
      {
        fields: ["tracking_number"], 
      },
    ],
  }
);

// Associations
Order.hasOne(Shipment, {
  foreignKey: "order_id",
  as: "shipment",
});

Shipment.belongsTo(Order, {
  foreignKey: "order_id",
  as: "order",
});

export default Shipment;