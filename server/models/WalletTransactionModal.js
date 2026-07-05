const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const WalletTransaction = sequelize.define("WalletTransaction", {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },

  user_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: "users",
      key: "id"
    }
  },

  amount: {
    type: DataTypes.DECIMAL(14,2),
    allowNull: false
  },

  type: {
    type: DataTypes.ENUM("CREDIT","DEBIT"),
    allowNull: false
  },

  source: {
    type: DataTypes.ENUM(
      "REFERRAL",
      "CAMPAIGN",
      "WITHDRAWAL",
      "ADMIN",
      "BONUS",
      "CASHBACK"
    ),
    allowNull: false
  },

  balance_before: {
    type: DataTypes.DECIMAL(14,2),
    allowNull: false
  },

  balance_after: {
    type: DataTypes.DECIMAL(14,2),
    allowNull: false
  },

  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }

},{
  tableName: "wallet_transactions",
  timestamps: false,
  indexes: [
    { fields: ["user_id"] },
    { fields: ["user_id","created_at"] }
  ]
});
module.exports = WalletTransaction;