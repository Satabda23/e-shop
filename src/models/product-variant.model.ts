import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Product from "./product.model";

const ProductVariant = sequelize.define(
  "product_variant",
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
    sku: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true, 
    },
    color: {
      type: DataTypes.STRING(100),
      allowNull: false, 
    },
    color_code: {
      type: DataTypes.STRING(20),
      allowNull: true, 
    },
    size: {
      type: DataTypes.STRING(20),
      allowNull: false, 
    },
    price_override: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
  },
  {
    tableName: "product_variants",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["sku"], 
      },
      {
        fields: ["product_id", "color"], 
      },
    ],
  }
);

Product.hasMany(ProductVariant, {
  foreignKey: "product_id",
  as: "variants",
});

ProductVariant.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product",
});

export default ProductVariant;