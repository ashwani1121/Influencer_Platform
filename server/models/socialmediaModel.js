const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Socialmedia   = sequelize.define('Socialmedia', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    icon: {
        type: DataTypes.STRING(255),
        allowNull: true,
        comment: 'Path to icon image'
    },
    platform_icon: {
        type: DataTypes.STRING(255),
        allowNull: true,
        comment: 'Path to platform icon image'
    },
    guide_image: {
        type: DataTypes.STRING(255),
        allowNull: true,
        comment: 'Path to guide image'
    },
    guide_description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    created_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    updated_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    status: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
        comment: '1=active, 0=inactive'
    }
}, {
    tableName: 'socialmedia',
    timestamps: false,
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci'
});
module.exports = Socialmedia;