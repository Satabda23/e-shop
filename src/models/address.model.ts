import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize";
import { ADDRESS_TYPES } from "../helpers/constants/constants";
import User from "./user.model";

const Address = sequelize.define(
  "address",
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
    address_type: {
      type: DataTypes.TINYINT,
      defaultValue: ADDRESS_TYPES.HOME,
      allowNull: false,
    },
    recipient_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    street_address: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    apartment: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    postal_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    country: {
      type: DataTypes.STRING(100),
      defaultValue: "India",
      allowNull: false,
    },
    is_default: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
  },
  {
    tableName: "addresses",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["user_id"],
      },
    ],
  }
);

User.hasMany(Address, { foreignKey: "user_id", as: "addresses" });
Address.belongsTo(User, { foreignKey: "user_id", as: "user" });

export default Address;