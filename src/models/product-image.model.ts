import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Product from "./product.model";

const ProductImage = sequelize.define(
  "product_image",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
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
    color: {
      type: DataTypes.STRING(100),
      allowNull: true, 
    },
    image_url: {
      type: DataTypes.STRING(1000),
      allowNull: false,
    },
    alt_text: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
  },
  {
    tableName: "product_images",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["product_id", "color"], 
      },
    ],
  }
);


Product.hasMany(ProductImage, {
  foreignKey: "product_id",
  as: "images",
});

ProductImage.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product",
});

export default ProductImage;