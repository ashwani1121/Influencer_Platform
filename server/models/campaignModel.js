const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Campaign      = sequelize.define('Campaign', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        comment: 'Campaign title (e.g., "Weekend food haul")'
    },
    organization_name: {
        type: DataTypes.STRING(200),
        allowNull: false,
        comment: 'Name of the organization/advertiser'
    },
    social_media_platform_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
        comment: 'Deprecated: Use social_media_platforms array instead'
    },
    social_media_platforms: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Array of social media platform IDs (e.g., [1, 2, 3])'
    },
    content_type: {
        type: DataTypes.ENUM('reel', 'video'),
        allowNull: false,
        defaultValue: 'video',
        comment: 'Type of content required'
    },
    inside_india: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
        comment: '1 = Yes, 0 = No'
    },
    duration: {
        type: DataTypes.STRING(50),
        allowNull: true,
        comment: 'Content duration (e.g., "30 sec", "1 min")'
    },
    timeline_start: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        comment: 'Campaign start date'
    },
    timeline_end: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        comment: 'Campaign end date'
    },
    deadline: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        comment: 'Submission deadline'
    },
    language_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
        comment: 'Deprecated: Use languages array instead'
    },
    languages: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Array of language IDs (e.g., [1, 2])'
    },
    pricing_tiers: {
        type: DataTypes.JSON,
        allowNull: false,
        comment: 'Platform-specific pricing tiers object { platformId: [{ views, payment }] }'
        // Example: {
        //   "1": [{ views: 100, payment: 100 }, { views: 200, payment: 500 }],
        //   "2": [{ views: 500, payment: 500 }]
        // }
    },
    overview: {
        type: DataTypes.TEXT,
        allowNull: false,
        comment: 'Campaign overview/description'
    },
    deliverables: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'List of deliverables required'
        // Example: [
        //   "1 YouTube Video (5-8 min)",
        //   "Community post"
        // ]
    },
    attachments: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Array of attachment objects with type, label, and path/url'
        // Example: [
        //   { type: 'pdf', label: 'Design reference', path: '/uploads/campaigns/file.pdf' },
        //   { type: 'video', label: 'Design reference', path: '/uploads/campaigns/video.mp4' },
        //   { type: 'link', label: 'Reference', url: 'https://www.google.com/search?' },
        //   { type: 'image', label: '', path: '/uploads/campaigns/image1.jpg' }
        // ]
    },
    guidelines: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Campaign technical guidelines'
        // Example: [
        //   { label: 'Video Type', value: 'Instagram Reels' },
        //   { label: 'Aspect Ratio', value: '1:1 (Square)' },
        //   { label: 'Minimum Resolution', value: '1080 × 1080 Px (Square)' },
        //   { label: 'Vertical format', value: '1080 × 1920 px' },
        //   { label: 'Frame rate', value: '30 fps (standard)' }
        // ]
    },
    content_category_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
        comment: 'Reference to content_categories table'
    },
    target_audience: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Target audience demographics and preferences'
    },
    budget: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        comment: 'Total campaign budget (auto-calculated from pricing_tiers)'
    },
    platform_budgets: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Budget breakdown by platform { platformId: { perInfluencer, total, tierCount } }'
        // Example: {
        //   "1": { perInfluencer: 600, total: 6000, tierCount: 2 },
        //   "2": { perInfluencer: 200, total: 2000, tierCount: 1 }
        // }
    },
    // ===== END NEW FIELD =====
    max_influencers: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Maximum number of influencers that can participate'
    },
    current_participants: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        comment: 'Current number of influencers who have accepted'
    },
    campaign_status: {
        type: DataTypes.ENUM('draft', 'active', 'paused', 'completed', 'cancelled'),
        defaultValue: 'draft',
        comment: 'Current status of the campaign'
    },
    created_by: {
        type: DataTypes.BIGINT,
        allowNull: false,
        comment: 'User ID who created the campaign (admin/advertiser)'
    },
    updated_by: {
        type: DataTypes.BIGINT,
        allowNull: true,
        comment: 'User ID who last updated the campaign'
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
    tableName: 'campaigns',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});
module.exports = Campaign;