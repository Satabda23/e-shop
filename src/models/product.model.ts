import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import Category from "./category.model";
import { PRODUCT_GENDER } from "../helpers/constants/constants";

const Product = sequelize.define(
  "product",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true, // For clean SEO URLs: /products/nike-air-max-90
    },
    subtitle: {
      type: DataTypes.STRING(150),
      allowNull: true, // e.g. "Men's Road Running Shoes"
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    base_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    sale_price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true, // NULL if not on sale
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "categories",
        key: "id",
      },
      onDelete: "RESTRICT", // Prevents deleting a category that still contains products
      onUpdate: "CASCADE",
    },
    gender: {
      type: DataTypes.TINYINT,
      defaultValue: PRODUCT_GENDER.UNISEX,
      allowNull: false,
    },
    is_featured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false, // For the Nike App home hero feed
      allowNull: false,
    },
    is_new_drop: {
      type: DataTypes.BOOLEAN,
      defaultValue: false, // Badged as "Just In" or "Upcoming Drop"
      allowNull: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
  },
  {
    tableName: "products",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["slug"], 
      },
      {
        fields: ["category_id", "is_active"], 
      },
      {
        fields: ["gender", "is_active"],
      },
      {
        fields: ["base_price"], 
      },
    ],
  }
);

Category.hasMany(Product, {
  foreignKey: "category_id",
  as: "products",
});

Product.belongsTo(Category, {
  foreignKey: "category_id",
  as: "category",
});

export default Product;