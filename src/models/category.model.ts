import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";

const Category = sequelize.define(
  "category",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true, 
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    image_url: {
      type: DataTypes.STRING(500),
      allowNull: true, 
    },
    parent_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // NULL means it's a top-level category (e.g., 'Men', 'Women')
      references: {
        model: "categories",
        key: "id",
      },
      onDelete: "SET NULL", // If a parent is deleted, children become root rather than corrupting
      onUpdate: "CASCADE",
    },
    level: {
      type: DataTypes.TINYINT,
      defaultValue: 0, // 0 = Root, 1 = Category, 2 = Collection
      allowNull: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true, 
      allowNull: false,
    },
  },
  {
    tableName: "categories",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["slug"], 
      },
      {
        fields: ["parent_id"], 
      },
      {
        fields: ["is_active"], 
      },
    ],
  }
);


// A category can have many child categories
Category.hasMany(Category, {
  foreignKey: "parent_id",
  as: "children",
});

// A category belongs to one parent category
Category.belongsTo(Category, {
  foreignKey: "parent_id",
  as: "parent",
});

export default Category;