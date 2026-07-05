const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Referral = sequelize.define("Referrals", {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },

  referrer_id: {
    type: DataTypes.BIGINT,
    allowNull: false
  },

  referred_user_id: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  amount: DataTypes.DECIMAL(10,2),

  status: {
    type: DataTypes.STRING,
    defaultValue: "completed"
  },

  created_at: {
    type: DataTypes.DATE,
    allowNull: false
  }

},{
  tableName: "referrals",
  timestamps: false
});

module.exports = Referral;