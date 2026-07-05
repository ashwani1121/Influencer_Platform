const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Wallet = sequelize.define("Wallet", {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },

  user_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    unique: true
  },

  balance: {
    type: DataTypes.DECIMAL(14,2),
    defaultValue: 0
  },

  currency: {
    type: DataTypes.STRING(10),
    defaultValue: "INR"
  },

  status: {
    type: DataTypes.TINYINT,
    defaultValue: 1
  },

  created_at: DataTypes.DATE,
  updated_at: DataTypes.DATE

},{
  tableName: "wallets",
  timestamps: false
});

module.exports = Wallet;