const { DataTypes }      = require('sequelize');
const { sequelize }      = require('../config/db');
const CampaignInfluencer = sequelize.define('CampaignInfluencer', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    campaign_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        comment: 'Reference to campaigns table'
    },
    influencer_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        comment: 'Reference to users table (influencer)'
    },
    participation_status: {
        type: DataTypes.ENUM('invited', 'pending', 'accepted', 'rejected', 'completed', 'cancelled'),
        defaultValue: 'pending',
        comment: 'Status of influencer participation'
    },
    applied_at: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'When influencer applied/showed interest'
    },
    accepted_at: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'When campaign was accepted by influencer'
    },
    rejected_at: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'When campaign was rejected by influencer'
    },
    completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'When deliverables were completed'
    },
    selected_pricing_tier: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'The pricing tier selected by influencer'
    },
    submission_urls: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'URLs of submitted content'
    },
    influencer_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Notes from influencer'
    },
    admin_notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Notes from admin/advertiser'
    },
    payment_status: {
        type: DataTypes.ENUM('pending', 'processing', 'paid', 'failed'),
        defaultValue: 'pending',
        comment: 'Payment status for this campaign'
    },
    payment_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Agreed payment amount'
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
    tableName: 'campaign_influencers',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
module.exports = CampaignInfluencer;