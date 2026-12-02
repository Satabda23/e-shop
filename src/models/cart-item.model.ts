import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Cart from "./cart.model";
import ProductVariant from "./product-variant.model";

const CartItem = sequelize.define(
  "cart_item",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    cart_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "carts",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },

    variant_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "product_variants",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },

    quantity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      validate: {
        min: 1, 
      },
    },
  },
  {
    tableName: "cart_items",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["cart_id", "variant_id"], // Prevents duplicate rows for the exact same size/color
      },
    ],
  }
);

Cart.hasMany(CartItem, {
  foreignKey: "cart_id",
  as: "items",
});

CartItem.belongsTo(Cart, {
  foreignKey: "cart_id",
  as: "cart",
});

ProductVariant.hasMany(CartItem, {
  foreignKey: "variant_id",
  as: "cart_items",
});

CartItem.belongsTo(ProductVariant, {
  foreignKey: "variant_id",
  as: "variant",
});

export default CartItem;