const { DataTypes }      = require('sequelize');
const { sequelize }      = require('../config/db');
const SocialMediaAccount = sequelize.define('SocialMediaAccount', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: DataTypes.BIGINT,
        allowNull: false
    },
    platform_id: {
        type: DataTypes.BIGINT,
        allowNull: false
    },
    platform_user_id: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    platform_username: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    access_token: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    refresh_token: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    token_expires_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    is_verified: {
        type: DataTypes.TINYINT,
        defaultValue: 1
    },
    is_primary: {
        type: DataTypes.TINYINT,
        defaultValue: 0
    },
    verified_at: {
        type: DataTypes.DATE,
        allowNull: false
    },
    metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Stores platform-specific metrics and data'
    },
    created_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    updated_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    status: {
        type: DataTypes.TINYINT,
        defaultValue: 1
    }
}, {
    tableName: 'social_media_accounts',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
});
module.exports = SocialMediaAccount;