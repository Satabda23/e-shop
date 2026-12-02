import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import ProductVariant from "./product-variant.model";

const Inventory = sequelize.define(
  "inventory",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    variant_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: "product_variants",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    reserved_quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    low_stock_threshold: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
    },
  },
  {
    tableName: "inventory",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["variant_id"],
      },
    ],
  }
);

ProductVariant.hasOne(Inventory, {
  foreignKey: "variant_id",
  as: "inventory",
});

Inventory.belongsTo(ProductVariant, {
  foreignKey: "variant_id",
  as: "variant",
});

export default Inventory;