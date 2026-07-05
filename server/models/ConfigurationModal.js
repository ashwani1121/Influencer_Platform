const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");
const Configuration = sequelize.define("Configuration", {
	id: {
		type: DataTypes.BIGINT,
		primaryKey: true,
		autoIncrement: true,
	},
	role: {
		type: DataTypes.ENUM("influencer", "advertiser"),
		allowNull: false,
		comment: "Configuration role (influencer or advertiser)"
	},
	referred_id_amount: {
		type: DataTypes.DECIMAL(14,2),
		defaultValue: 0,
		comment: "Amount credited to the user who referred someone"
	},
	referred_user_id_amount: {
		type: DataTypes.DECIMAL(14,2),
		defaultValue: 0,
		comment: "Amount given to the newly registered user"
	},
	banner_images: {
		type: DataTypes.JSON,
		allowNull: true,
		comment: "Stores hero banners"
	},
	privacy_policy: {
		type: DataTypes.TEXT("long"),
		allowNull: true,
		comment: "Role based privacy policy"
	},
	terms_and_conditions: {
		type: DataTypes.TEXT("long"),
		allowNull: true,
		comment: "Role based terms and conditions"
	},
	data_deletion_policy: {
		type: DataTypes.TEXT("long"),
		allowNull: true,
		comment: "Role based terms and conditions"
	},
	created_at: {
		type: DataTypes.DATE,
		allowNull: true,
	},
	updated_at: {
		type: DataTypes.DATE,
		allowNull: true,
	}
},{
	tableName: "configurations",
	timestamps: false
});
module.exports = Configuration;