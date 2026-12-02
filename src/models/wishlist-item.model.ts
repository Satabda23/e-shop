import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import User from "./user.model";
import Product from "./product.model";

const WishlistItem = sequelize.define(
  "wishlist_item",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },

    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  },
  
  {
    tableName: "wishlist_items",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["user_id", "product_id"], // A customer can favorite a specific shoe only once
      },
    ],
  }
);

User.hasMany(WishlistItem, {
  foreignKey: "user_id",
  as: "wishlist_items",
});

WishlistItem.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

Product.hasMany(WishlistItem, {
  foreignKey: "product_id",
  as: "wishlisted_by",
});

WishlistItem.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product",
});

export default WishlistItem;