const { DataTypes }     = require('sequelize');
const { sequelize }     = require('../config/db');
const InfluencerDetails = sequelize.define('InfluencerDetails', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    },
    language_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
        references: {
            model: 'languages',
            key: 'id'
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
        comment: 'Primary content language'
    },
    content_preferences: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Array of category IDs'
    },
    profile_completed: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
        comment: '0=incomplete, 1=complete'
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false
    },
    created_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false
    },
    updated_by: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    status: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
        comment: '1=active, 0=inactive'
    }
}, {
    tableName: 'influencer_details',
    timestamps: false,
    charset: 'utf8mb4',
    collate: 'utf8mb4_general_ci'
});
module.exports = InfluencerDetails;