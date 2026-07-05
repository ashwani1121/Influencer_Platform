const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const BankDetails = sequelize.define("BankDetails", {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },

  user_id: {
    type: DataTypes.BIGINT,
    allowNull: false
  },

  account_holder: {
    type: DataTypes.STRING(150),
    allowNull: false
  },

  account_number: {
    type: DataTypes.STRING(30),   // string safer than number
    allowNull: false
  },

  ifsc_code: {
    type: DataTypes.STRING(15),
    allowNull: false
  },

  upi_id: {
    type: DataTypes.STRING(100),
    allowNull: true
  },

  created_at: {
    type: DataTypes.DATE,
    allowNull: false
  },

  updated_at: {
    type: DataTypes.DATE,
    allowNull: false
  }

}, {
  tableName: "user_bank_details",
  timestamps: false
});

module.exports = BankDetails;