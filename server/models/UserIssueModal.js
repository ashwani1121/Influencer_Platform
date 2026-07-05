const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const UserIssue = sequelize.define(
  "UserIssue",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    issue_type_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "issue_types",
        key: "id",
      },
    },
    ticket_number: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("open", "in_progress", "resolved", "closed"),
      defaultValue: "open",
    },
    solved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "user_issues",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = UserIssue;