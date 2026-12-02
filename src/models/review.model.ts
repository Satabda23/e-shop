import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import User from "./user.model";
import Product from "./product.model";

const Review = sequelize.define(
  "review",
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
    rating: {
      type: DataTypes.TINYINT,
      allowNull: false,
      validate: {
        min: 1,
        max: 5,
      },
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_verified_purchase: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
  },
  {
    tableName: "reviews",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["user_id", "product_id"], // Prevents duplicate/spam reviews from the same user
      },
      {
        fields: ["product_id", "created_at"], // Fast pagination of newest reviews on Product Detail Page
      },
    ],
  }
);

User.hasMany(Review, {
  foreignKey: "user_id",
  as: "reviews",
});

Review.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

Product.hasMany(Review, {
  foreignKey: "product_id",
  as: "reviews",
});

Review.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product",
});

export default Review;