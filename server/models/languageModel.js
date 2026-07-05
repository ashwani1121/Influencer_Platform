const { DataTypes }   = require('sequelize');
const { sequelize }   = require('../config/db');
const Language        = sequelize.define('Language', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    language_name: {
        type: DataTypes.STRING(100),
        allowNull: false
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
    tableName: 'languages',
    timestamps: false,
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci'
});
module.exports = Language;