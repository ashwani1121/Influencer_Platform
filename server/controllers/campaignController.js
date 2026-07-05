const { Op }                        = require('sequelize');
const { sequelize }                 = require('../models');
const { User }                      = require('../models');
const { Role }                      = require('../models');
const { UserRole }                  = require('../models'); 
const { Socialmedia }               = require('../models');
const { SocialMediaAccount }        = require('../models');
const { Language }                  = require('../models');
const { ContentCategory }           = require('../models');
const { Campaign }                  = require('../models');
const { CampaignInfluencer }        = require('../models');
const { InfluencerDetails }         = require('../models');
const BASE_URL                      = process.env.BASE_URL || 'http://localhost:5000';
const { calculateCampaignBudget }   = require('../utils/budget');
const campaignsController           = {

    // GET AVAILABLE CAMPAIGNS
    getAvailableCampaigns: async (req, res) => {
        try{
            const userId = req.user.userId; 
            const{
                page     = 1,
                limit    = 10,
                social_media_platform_id,
                language_id,
                content_category_id,
                content_type,
                search,
                sort_by  = 'created_at',
                order    = 'DESC'
            } = req.query;
            const offset      = (page - 1) * limit;
            
            // Basic where clause - only active campaigns, NO user filtering
            const whereClause = { 
                status: 1,
                campaign_status: 'active' 
            };
            
            // Apply filters
            if(social_media_platform_id){
                whereClause[Op.and] = whereClause[Op.and] || [];
                whereClause[Op.and].push(
                    sequelize.where(
                        sequelize.fn('JSON_CONTAINS', 
                            sequelize.col('social_media_platforms'), 
                            JSON.stringify(parseInt(social_media_platform_id))
                        ),
                        1
                    )
                );
            }
            if(language_id){
                whereClause[Op.and] = whereClause[Op.and] || [];
                whereClause[Op.and].push(
                    sequelize.where(
                        sequelize.fn('JSON_CONTAINS', 
                            sequelize.col('languages'), 
                            JSON.stringify(parseInt(language_id))
                        ),
                        1
                    )
                );
            }
            if(content_category_id){
                whereClause.content_category_id = content_category_id;
            }
            if(content_type){
                whereClause.content_type = content_type;
            }
            if(search){
                whereClause[Op.or] = [
                    { title: { [Op.like]: `%${search}%` } },
                    { organization_name: { [Op.like]: `%${search}%` } },
                    { overview: { [Op.like]: `%${search}%` } }
                ];
            }
            // Check if campaigns are not full
            if(!whereClause[Op.and]) whereClause[Op.and] = [];
            whereClause[Op.and].push({
                [Op.or]: [
                    { max_influencers: null },
                    sequelize.where(
                        sequelize.col('current_participants'),
                        Op.lt,
                        sequelize.col('max_influencers')
                    )
                ]
            });
            const { count, rows: campaigns } = await Campaign.findAndCountAll({
                where: whereClause,
                attributes: [
                    'id',
                    'title',
                    'organization_name',
                    'content_type',
                    'duration',
                    'deadline',
                    'timeline_start',
                    'timeline_end',
                    'overview',
                    'attachments',
                    'deliverables',
                    'current_participants',
                    'max_influencers',
                    'social_media_platforms',
                    'languages',
                    'content_category_id',
                    'campaign_status'
                ],
                include: [
                    {
                        model: ContentCategory,
                        as: 'category',
                        attributes: ['id', 'category_name']
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [[sort_by, order]],
                distinct: true
            });
            console.log(campaigns,'hgvjgjbj')
            // Get user's participation status for these campaigns
            const campaignIds = campaigns.map(c => c.id);
            const participations = await CampaignInfluencer.findAll({
                where: {
                    campaign_id: { [Op.in]: campaignIds },
                    influencer_id: userId
                },
                attributes: ['campaign_id', 'participation_status', 'applied_at', 'selected_pricing_tier']
            });
            const participationMap = {};
            participations.forEach(p => {
                participationMap[p.campaign_id] = {
                    participation_status: p.participation_status,
                    applied_at: p.applied_at,
                    selected_pricing_tier: p.selected_pricing_tier
                };
            });
            // Get all platforms and languages for population
            const allPlatforms = await Socialmedia.findAll({
                attributes: ['id', 'name', 'icon']
            });
            const allLanguages = await Language.findAll({
                attributes: ['id', 'language_name']
            });
            const platformMap = {};
            allPlatforms.forEach(p => platformMap[p.id] = { id: p.id, name: p.name, icon: p.icon });
            const languageMap = {};
            allLanguages.forEach(l => languageMap[l.id] = { id: l.id, name: l.language_name });
            // Format campaigns using helper function
            const formattedCampaigns = campaigns.map(campaign => 
                formatCampaignResponse(campaign, {
                    platformMap,
                    languageMap,
                    participationStatus: participationMap[campaign.id] || null,
                    includeFullDetails: false
                })
            );
            return res.status(200).json({
                success                          : true,
                message                          : 'Available campaigns fetched successfully',
                data                             : {
                    campaigns                    : formattedCampaigns,
                    pagination                   : {
                        current_page             : parseInt(page),
                        per_page                 : parseInt(limit),
                        total_items              : count,
                        total_pages              : Math.ceil(count / limit),
                        has_next_page            : parseInt(page) < Math.ceil(count / limit),
                        has_previous_page        : parseInt(page) > 1
                    },
                    filters_applied: {
                        social_media_platform_id : social_media_platform_id || null,
                        language_id              : language_id || null,
                        content_category_id      : content_category_id || null,
                        content_type             : content_type || null,
                        search                   : search || null
                    }
                }
            });
        }catch(error){
            console.error('Get available campaigns error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch available campaigns',
                error: error.message
            });
        }
    },

    // GET BEST CAMPAIGNS FOR YOU
    getBestCampaignsForYou: async (req, res) => {
        try {
            const userId = req.user.userId; 
            const{
                page     = 1,
                limit    = 10,
                sort_by  = 'created_at',
                order    = 'DESC'
            } = req.query;
            const offset = (page - 1) * limit;
            // Get user's content preferences from influencer_details
            const influencerDetail = await InfluencerDetails.findOne({
                where: { user_id: userId },
                attributes: ['content_preferences']
            });
            if(!influencerDetail || !influencerDetail.content_preferences || influencerDetail.content_preferences.length === 0){
                return res.status(200).json({
                    success                   : true,
                    message                   : 'Please set your content preferences to see personalized campaigns',
                    data                      : {
                        campaigns             : [],
                        has_preferences       : false,
                        recommendation        : 'Update your profile with content preferences to get personalized campaign recommendations',
                        pagination            : {
                            current_page      : parseInt(page),
                            per_page          : parseInt(limit),
                            total_items       : 0,
                            total_pages       : 0,
                            has_next_page     : false,
                            has_previous_page : false
                        }
                    }
                });
            }
            // Parse content_preferences if it's a string
            let contentPreferences = influencerDetail.content_preferences;
            if(typeof contentPreferences === 'string'){
                try{
                    contentPreferences = JSON.parse(contentPreferences);
                }catch(e){
                    console.error('Error parsing content_preferences:', e);
                    contentPreferences = [];
                }
            }
            // Ensure it's an array
            if(!Array.isArray(contentPreferences) || contentPreferences.length === 0){
                return res.status(200).json({
                    success                   : true,
                    message                   : 'Please set your content preferences to see personalized campaigns',
                    data                      : {
                        campaigns             : [],
                        has_preferences       : false,
                        recommendation        : 'Update your profile with content preferences to get personalized campaign recommendations',
                        pagination            : {
                            current_page      : parseInt(page),
                            per_page          : parseInt(limit),
                            total_items       : 0,
                            total_pages       : 0,
                            has_next_page     : false,
                            has_previous_page : false
                        }
                    }
                });
            }
            const whereClause = {
                status: 1,
                campaign_status: 'active',
                content_category_id: { [Op.in]: contentPreferences }
            };
            // Check if campaigns are not full
            whereClause[Op.and] = [{
                [Op.or]: [
                    { max_influencers: null },
                    sequelize.where(
                        sequelize.col('current_participants'),
                        Op.lt,
                        sequelize.col('max_influencers')
                    )
                ]
            }];
            const { count, rows: campaigns } = await Campaign.findAndCountAll({
                where: whereClause,
                attributes: [
                    'id',
                    'title',
                    'organization_name',
                    'content_type',
                    'duration',
                    'deadline',
                    'timeline_start',
                    'timeline_end',
                    'overview',
                    'deliverables',
                    'current_participants',
                    'max_influencers',
                    'social_media_platforms',
                    'languages',
                    'content_category_id',
                    'campaign_status'
                ],
                include: [
                    {
                        model: ContentCategory,
                        as: 'category',
                        attributes: ['id', 'category_name']
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [[sort_by, order]],
                distinct: true
            });
            // Get user's participation status
            const campaignIds    = campaigns.map(c => c.id);
            const participations = await CampaignInfluencer.findAll({
                where: {
                    campaign_id: { [Op.in]: campaignIds },
                    influencer_id: userId
                },
                attributes: ['campaign_id', 'participation_status', 'applied_at', 'selected_pricing_tier']
            });
            const participationMap = {};
            participations.forEach(p => {
                participationMap[p.campaign_id] = {
                    participation_status: p.participation_status,
                    applied_at: p.applied_at,
                    selected_pricing_tier: p.selected_pricing_tier
                };
            });
            // Get all platforms and languages for population
            const allPlatforms = await Socialmedia.findAll({
                attributes: ['id', 'name', 'icon']
            });
            const allLanguages = await Language.findAll({
                attributes: ['id', 'language_name']
            });
            const platformMap = {};
            allPlatforms.forEach(p => platformMap[p.id] = { id: p.id, name: p.name, icon: p.icon });
            const languageMap = {};
            allLanguages.forEach(l => languageMap[l.id] = { id: l.id, name: l.language_name });
            // Format campaigns using helper function
            const formattedCampaigns   = campaigns.map(campaign => {
                const formatted        = formatCampaignResponse(campaign, {
                    platformMap,
                    languageMap,
                    participationStatus: participationMap[campaign.id] || null,
                    includeFullDetails: false
                });
                formatted.match_reason = 'Matches your content preferences';
                return formatted;
            });
            return res.status(200).json({
                success                   : true,
                message                   : 'Personalized campaigns fetched successfully',
                data                      : {
                    campaigns             : formattedCampaigns,
                    has_preferences       : true,
                    matched_categories    : contentPreferences,
                    pagination            : {
                        current_page      : parseInt(page),
                        per_page          : parseInt(limit),
                        total_items       : count,
                        total_pages       : Math.ceil(count / limit),
                        has_next_page     : parseInt(page) < Math.ceil(count / limit),
                        has_previous_page : parseInt(page) > 1
                    }
                }
            });
        }catch(error){
            console.error('Get best campaigns error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch personalized campaigns',
                error: error.message
            });
        }
    },

    // APPLY CAMPAIGN
    applyCampaign: async (req, res) => {
        try{
            const { id: campaignId }                 = req.params;
            const { platform_language_combinations } = req.body;
            const userId                             = req.user.userId; 
            // Validate input
            if(!platform_language_combinations || !Array.isArray(platform_language_combinations) || platform_language_combinations.length === 0){
                return res.status(400).json({
                    success: false,
                    message: 'Please select at least one platform-language combination'
                });
            }
            // Check if campaign exists and is active
            const campaign = await Campaign.findOne({
                where: { 
                    id: campaignId, 
                    status: 1,
                    campaign_status: 'active'
                }
            });
            if(!campaign){
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found or not active'
                });
            }
            // Check if campaign is full
            if(campaign.max_influencers && campaign.current_participants >= campaign.max_influencers){
                return res.status(400).json({
                    success: false,
                    message: 'This campaign has reached maximum participants'
                });
            }
            // Check if user has already applied
            const existingApplication = await CampaignInfluencer.findOne({
                where:{
                    campaign_id: campaignId,
                    influencer_id: userId
                }
            });
            if(existingApplication){
                return res.status(400).json({
                    success: false,
                    message: 'You have already applied to this campaign'
                });
            }
            // Parse campaign platforms and languages
            const campaignPlatforms = typeof campaign.social_media_platforms === 'string' 
                ? JSON.parse(campaign.social_media_platforms) 
                : campaign.social_media_platforms;
            const campaignLanguages = typeof campaign.languages === 'string' 
                ? JSON.parse(campaign.languages) 
                : campaign.languages;
            // Validate platform-language combinations against campaign requirements
            for(const combination of platform_language_combinations){
                const [platformId, languageId] = combination.split('_');
                // Check if platform exists in campaign
                if(!campaignPlatforms.includes(platformId) && !campaignPlatforms.includes(parseInt(platformId))){
                    return res.status(400).json({
                        success: false,
                        message: `Selected platform ${platformId} is not part of this campaign`
                    });
                }
                // Check if language exists in campaign
                if(!campaignLanguages.includes(languageId) && !campaignLanguages.includes(parseInt(languageId))){
                    return res.status(400).json({
                        success: false,
                        message: `Selected language ${languageId} is not part of this campaign`
                    });
                }
            }
            // Get user's social media accounts to verify they have the selected platforms
            const userAccounts = await SocialMediaAccount.findAll({
                where: {
                    user_id: userId,
                    status: 1
                },
                attributes: ['platform_id']
            });
            const userPlatformIds     = userAccounts.map(acc => acc.platform_id.toString());
            const selectedPlatformIds = [...new Set(platform_language_combinations.map(combo => combo.split('_')[0]))];
            // Check if user has accounts for all selected platforms
            const missingPlatforms = selectedPlatformIds.filter(pid => !userPlatformIds.includes(pid));
            if(missingPlatforms.length > 0){
                // Get platform names for better error message
                const platformDetails = await Socialmedia.findAll({
                    where: {
                        id: { [Op.in]: missingPlatforms }
                    },
                    attributes: ['name']
                });
                const platformNames = platformDetails.map(p => p.name).join(', ');
                return res.status(400).json({
                    success: false,
                    message: `You need to connect your ${platformNames} account(s) before applying for this campaign`
                });
            }
            // Create campaign application
            await CampaignInfluencer.create({
                campaign_id: campaignId,
                influencer_id: userId,
                participation_status: 'pending',
                applied_at: new Date(),
                selected_pricing_tier: JSON.stringify(platform_language_combinations)
            });
            res.status(201).json({
                success: true,
                message: 'Application submitted successfully! You will be notified once it is reviewed.',
                data: {
                    campaign_id: campaignId,
                    selected_combinations: platform_language_combinations,
                    status: 'pending'
                }
            });
        }catch(error){
            console.error('Error applying to campaign:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to submit application. Please try again later.',
                error: error.message
            });
        }
    },

    // GET MY CAMPAIGNS 
    getMyCampaigns: async (req, res) => {
        try{
            const userId = req.user.userId;
            const {
                page    = 1,
                limit   = 10,
                participation_status,
                sort_by = 'applied_at',
                order   = 'DESC'
            } = req.query;
            const offset = (page - 1) * limit;
            // Build where clause for campaign_influencers
            const whereClause = {
                influencer_id: userId,
                status: 1
            };
            if(participation_status){
                whereClause.participation_status = participation_status;
            }
            // Fetch user's campaign applications with campaign details
            const { count, rows: applications } = await CampaignInfluencer.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: Campaign,
                        as: 'campaign',
                        where: { status: 1 },
                        required: true,
                        include: [
                            {
                                model: ContentCategory,
                                as: 'category',
                                attributes: ['id', 'category_name']
                            }
                        ]
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [[sort_by, order]],
                distinct: true
            });
            // Get all platforms and languages for population
            const allPlatforms = await Socialmedia.findAll({
                attributes: ['id', 'name', 'icon']
            });
            const allLanguages = await Language.findAll({
                attributes: ['id', 'language_name']
            });
            const platformMap = {};
            allPlatforms.forEach(p => platformMap[p.id] = { id: p.id, name: p.name, icon: p.icon });
            const languageMap = {};
            allLanguages.forEach(l => languageMap[l.id] = { id: l.id, name: l.language_name });
            // Format campaigns with participation details
            const formattedCampaigns = applications.map(application => {
                const campaign = application.campaign;
                const participationStatus = {
                    participation_status: application.participation_status,
                    applied_at: application.applied_at,
                    selected_pricing_tier: application.selected_pricing_tier,
                    accepted_at: application.accepted_at,
                    rejected_at: application.rejected_at,
                    completed_at: application.completed_at,
                    payment_status: application.payment_status,
                    payment_amount: application.payment_amount
                };
                return formatCampaignResponse(campaign, {
                    platformMap,
                    languageMap,
                    participationStatus,
                    includeFullDetails: false
                });
            });
            return res.status(200).json({
                success: true,
                message: 'My campaigns fetched successfully',
                data: {
                    campaigns: formattedCampaigns,
                    pagination: {
                        current_page: parseInt(page),
                        per_page: parseInt(limit),
                        total_items: count,
                        total_pages: Math.ceil(count / limit),
                        has_next_page: parseInt(page) < Math.ceil(count / limit),
                        has_previous_page: parseInt(page) > 1
                    },
                    filters_applied: {
                        participation_status: participation_status || null
                    }
                }
            });
        }catch(error){
            console.error('Get my campaigns error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch my campaigns',
                error: error.message
            });
        }
    },

    // GET ALL CAMPAIGNS 
    getCampaigns: async (req, res) => {
        try {
            const userId = req.user.userId;
            const {
                page     = 1,
                limit    = 10,
                campaign_status,
                social_media_platform_id,
                language_id,
                content_category_id,
                search,
                sort_by  = 'created_at',
                order    = 'DESC'
            } = req.query;
            const offset        = (page - 1) * limit;
            const whereClause   = { status: 1 };
            // Get user's roles to check if superadmin
            const userWithRoles = await User.findOne({
                where: { id: userId },
                include: [{
                    model: UserRole,
                    as: 'userRoles',
                    include: [{
                        model: Role,
                        as: 'role',
                        attributes: ['id', 'role_name']
                    }]
                }]
            });
            // Apply filters
            if(campaign_status){
                whereClause.campaign_status = campaign_status;
            }
            if(social_media_platform_id){
                whereClause[Op.and] = whereClause[Op.and] || [];
                whereClause[Op.and].push(
                    sequelize.where(
                        sequelize.fn('JSON_CONTAINS', 
                            sequelize.col('social_media_platforms'), 
                            JSON.stringify(parseInt(social_media_platform_id))
                        ),
                        1
                    )
                );
            }
            if(language_id){
                whereClause[Op.and] = whereClause[Op.and] || [];
                whereClause[Op.and].push(
                    sequelize.where(
                        sequelize.fn('JSON_CONTAINS', 
                            sequelize.col('languages'), 
                            JSON.stringify(parseInt(language_id))
                        ),
                        1
                    )
                );
            }
            if(content_category_id){
                whereClause.content_category_id = content_category_id;
            }
            if(search){
                whereClause[Op.or] = [
                    { title: { [Op.like]: `%${search}%` } },
                    { organization_name: { [Op.like]: `%${search}%` } },
                    { overview: { [Op.like]: `%${search}%` } }
                ];
            }
            // Fetch campaigns
            const { count, rows: campaigns } = await Campaign.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: ContentCategory,
                        as: 'category',
                        attributes: ['id', 'category_name']
                    },
                    {
                        model: User,
                        as: 'creator',
                        attributes: ['id', 'name', 'email']
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [[sort_by, order]],
                distinct: true
            });
            // Get all platforms and languages for population
            const allPlatforms = await Socialmedia.findAll({
                attributes: ['id', 'name', 'icon']
            });
            const allLanguages = await Language.findAll({
                attributes: ['id', 'language_name']
            });
            const platformMap  = {};
            allPlatforms.forEach(p => platformMap[p.id] = { id: p.id, name: p.name, icon: p.icon });
            const languageMap  = {};
            allLanguages.forEach(l => languageMap[l.id] = { id: l.id, name: l.language_name });
            const campaignsWithDetails = campaigns.map(campaign => {
                const campaignData     = campaign.toJSON();
                // Parse platforms
                let platformIds = [];
                if(campaignData.social_media_platforms){
                    platformIds = typeof campaignData.social_media_platforms === "string" ? JSON.parse(campaignData.social_media_platforms) : campaignData.social_media_platforms;
                }
                campaignData.platforms = Array.isArray(platformIds) ? platformIds.map(id => platformMap[id]).filter(Boolean) : [];
                // Parse languages
                let languageIds = [];
                if(campaignData.languages){
                    languageIds = typeof campaignData.languages === "string" ? JSON.parse(campaignData.languages) : campaignData.languages;
                }
                campaignData.language_details = Array.isArray(languageIds) ? languageIds.map(id => languageMap[id]).filter(Boolean) : [];
                return campaignData;
            });
            return res.status(200).json({
                success                     : true,
                message                     : 'Campaigns fetched successfully',
                data                        : {
                    campaigns               : campaignsWithDetails,
                    pagination              : {
                        current_page        : parseInt(page),
                        per_page            : parseInt(limit),
                        total_items         : count,
                        total_pages         : Math.ceil(count / limit),
                        has_next_page       : parseInt(page) < Math.ceil(count / limit),
                        has_previous_page   : parseInt(page) > 1
                    }
                }
            });
        }catch(error){
            console.error('Get campaigns error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch campaigns',
                error: error.message
            });
        }
    },

    // GET CAMPAIGN BY ID 
    getCampaignById: async (req, res) => {
        try{
            const { id }   = req.params;
            const userId   = req.user.userId;
            const campaign = await Campaign.findOne({
                where: { 
                    id, 
                    status: 1,
                    campaign_status: 'active'
                },
                include: [
                    {
                        model: ContentCategory,
                        as: 'category',
                        attributes: ['id', 'category_name']
                    },
                    {
                        model: User,
                        as: 'creator',
                        attributes: ['id', 'name', 'email', 'mobile', 'country_code']
                    }
                ]
            });
            if(!campaign){
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found or not active',
                    data: null
                });
            }
            // Get user's roles
            const userWithRoles = await User.findOne({
                where: { id: userId },
                include: [{
                    model: UserRole,
                    as: 'userRoles',
                    include: [{
                        model: Role,
                        as: 'role',
                        attributes: ['id', 'role_name']
                    }]
                }]
            });
            const isSuperAdmin = userWithRoles?.userRoles?.some(
                ur => ur.role.role_name === 'superadmin'
            );
            const isCreator    = campaign.created_by === userId;
            const isInfluencer = userWithRoles?.userRoles?.some(
                ur => ur.role.role_name === 'influencer'
            );
            // Authorization check
            if(!isSuperAdmin && !isCreator && !isInfluencer){
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission to view this campaign',
                    data: null
                });
            }
            // Get participation status for influencers
            let participationStatus = null;
            if(isInfluencer){
                const participation = await CampaignInfluencer.findOne({
                    where: {
                        campaign_id: id,
                        influencer_id: userId
                    },
                    attributes: ['participation_status', 'applied_at', 'selected_pricing_tier']
                });
                participationStatus = participation ? {
                    participation_status: participation.participation_status,
                    applied_at: participation.applied_at,
                    selected_pricing_tier: participation.selected_pricing_tier
                } : null;
            }
            // Get all platforms and languages for population
            const allPlatforms = await Socialmedia.findAll({
                attributes: ['id', 'name', 'icon']
            });
            const allLanguages = await Language.findAll({
                attributes: ['id', 'language_name']
            });
            const platformMap  = {};
            allPlatforms.forEach(p => platformMap[p.id] = { id: p.id, name: p.name, icon: p.icon });
            const languageMap  = {};
            allLanguages.forEach(l => languageMap[l.id] = { id: l.id, name: l.language_name });
            // Format campaign with full details
            const formattedCampaign = formatCampaignResponse(campaign, {
                platformMap,
                languageMap,
                participationStatus,
                includeFullDetails: true
            });
            return res.status(200).json({
                success: true,
                message: 'Campaign details fetched successfully',
                data: formattedCampaign
            });
        }catch(error){
            console.error('Get campaign by ID error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch campaign details',
                error: error.message,
                data: null
            });
        }
    },

    // CREATE CAMPAIGN
    createCampaign: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const userId  = req.user.userId;
            const{
                title,
                organization_name,
                social_media_platforms,
                content_type,
                duration,
                timeline_start,
                timeline_end,
                deadline,
                languages,
                pricing_tiers,
                overview,
                deliverables,
                guidelines,
                content_category_id,
                target_audience,
                budget,
                max_influencers,
                campaign_status,
                inside_india
            } = req.body;
            
            // Parse JSON fields
            let parsedPlatforms        = social_media_platforms;
            let parsedLanguages        = languages;
            let parsedPricingTiers     = pricing_tiers;
            let parsedDeliverables     = deliverables;
            let parsedGuidelines       = guidelines;
            let parsedTargetAudience   = target_audience;
            
            if(typeof social_media_platforms === 'string'){
                parsedPlatforms        = JSON.parse(social_media_platforms);
            }
            console.log(parsedPlatforms);
            if(typeof languages === 'string'){
                parsedLanguages        = JSON.parse(languages);
            }
            if(typeof pricing_tiers === 'string'){
                parsedPricingTiers     = JSON.parse(pricing_tiers);
            }
            if(typeof deliverables === 'string'){
                parsedDeliverables     = JSON.parse(deliverables);
            }
            if(typeof guidelines === 'string'){
                parsedGuidelines       = JSON.parse(guidelines);
            }
            if(typeof target_audience === 'string'){
                parsedTargetAudience   = JSON.parse(target_audience);
            }
            
            // Validate pricing tiers structure with platform-language combinations
            if(parsedPricingTiers && typeof parsedPricingTiers === 'object'){
                Object.keys(parsedPricingTiers).forEach(compositeKey => {
                    // Parse the composite key (platformId_languageId or just platformId)
                    const keyParts = compositeKey.split('_');
                    const platformId = keyParts[0];
                    const languageId = keyParts[1] || null;
                    
                    if(!Array.isArray(parsedPricingTiers[compositeKey])){
                        throw new Error(`Invalid pricing tiers format for ${compositeKey}`);
                    }
                    
                    // Validate that platformId exists in selected platforms
                    if(parsedPlatforms && !parsedPlatforms.includes(platformId) && !parsedPlatforms.includes(parseInt(platformId))){
                        throw new Error(`Platform ${platformId} in pricing tiers is not in selected platforms`);
                    }
                    
                    // Validate that languageId exists in selected languages (if specified)
                    if(languageId && parsedLanguages){
                        const languageExists = parsedLanguages.includes(languageId) || parsedLanguages.includes(parseInt(languageId));
                        if(!languageExists){
                            throw new Error(`Language ${languageId} in pricing tiers is not in selected languages`);
                        }
                    }
                    
                    // Validate each tier has required fields
                    parsedPricingTiers[compositeKey].forEach((tier, index) => {
                        if(!tier.views || tier.payment === undefined || tier.payment === null){
                            throw new Error(`Tier ${index + 1} for ${compositeKey} is missing views or payment`);
                        }
                        if(isNaN(parseFloat(tier.payment))){
                            throw new Error(`Invalid payment amount in tier ${index + 1} for ${compositeKey}`);
                        }
                    });
                });
            }
            
            // CALCULATE BUDGET FROM PRICING TIERS (use frontend calculated value or recalculate)
            const budgetValidation = calculateCampaignBudget(
                parsedPricingTiers, 
                max_influencers ? parseInt(max_influencers) : null
            );
            
            // Use calculated budget (ignore any manually entered value)
            const calculatedBudget = budgetValidation.totalBudget;
            const platformBudgets  = budgetValidation.platformBudgets;
            const languageBudgets  = budgetValidation.languageBudgets;
            const platformLanguageBudgets = budgetValidation.platformLanguageBudgets;
            
            // Handle file attachments
            const attachments = [];
            if(req.files){
                if(req.files.pdf_files){
                    req.files.pdf_files.forEach((file) => {
                        attachments.push({
                            type    : 'pdf',
                            label   : 'Design reference',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
                if(req.files.video_files){
                    req.files.video_files.forEach((file) => {
                        attachments.push({
                            type    : 'video',
                            label   : 'Design reference',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
                if(req.files.image_files){
                    req.files.image_files.forEach((file) => {
                        attachments.push({
                            type    : 'image',
                            label   : '',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
            }
            
            // Handle URL attachments
            if(req.body.attachment_urls){
                try{
                    const urls      = JSON.parse(req.body.attachment_urls);
                    const urlLabels = req.body.attachment_url_labels ? JSON.parse(req.body.attachment_url_labels) : [];
                    urls.forEach((url, index) => {
                        if(url && url.trim()){
                            attachments.push({
                                type : 'link',
                                label: urlLabels[index] || 'Reference',
                                url  : url
                            });
                        }
                    });
                }catch(e){
                    console.error('Error parsing attachment URLs:', e);
                }
            }
            
            // Create campaign with calculated budget
            const newCampaign = await Campaign.create({
                title,
                organization_name,
                social_media_platforms  : parsedPlatforms,
                content_type,
                duration,
                timeline_start,
                timeline_end,
                deadline,
                languages               : parsedLanguages,
                pricing_tiers           : parsedPricingTiers,
                overview,
                deliverables            : parsedDeliverables,
                attachments             : attachments.length > 0 ? attachments : null,
                guidelines              : parsedGuidelines,
                content_category_id     : content_category_id || null,
                target_audience         : parsedTargetAudience || null,
                budget                  : calculatedBudget,
                platform_budgets        : platformBudgets,
                language_budgets        : languageBudgets,
                max_influencers         : max_influencers || null,
                current_participants    : 0,
                campaign_status         : campaign_status || 'draft',
                inside_india            : inside_india || 0,
                created_by              : userId,
                status                  : 1
            }, { transaction });
            
            await transaction.commit();
            
            return res.status(201).json({
                success                 : true,
                message                 : 'Campaign created successfully',
                data                    : {
                    campaign            : newCampaign,
                    budgetBreakdown     : {
                        totalBudget     : calculatedBudget,
                        platformBudgets : platformBudgets,
                        languageBudgets : languageBudgets,
                        platformLanguageBudgets: platformLanguageBudgets,
                        perInfluencer   : budgetValidation.perInfluencerBudget
                    }
                }
            });
        }catch(error){
            await transaction.rollback();
            console.error('Create campaign error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to create campaign',
                error: error.message
            });
        }
    },

    // UPDATE CAMPAIGN
    updateCampaign: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const userId   = req.user.userId;
            const campaign = await Campaign.findOne({
                where: { id, status: 1 }
            });
            console.log(req.body,'updateCampaign')
            
            if(!campaign){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found'
                });
            }
            
            const{
                title,
                organization_name,
                social_media_platforms,
                content_type,
                duration,
                timeline_start,
                timeline_end,
                deadline,
                languages,
                pricing_tiers,
                overview,
                deliverables,
                guidelines,
                content_category_id,
                target_audience,
                budget,
                max_influencers,
                campaign_status,
                inside_india
            } = req.body;
            
            const updateData = {
                updated_by: userId
            };
            
            // Parse and assign fields
            if(title !== undefined) updateData.title                             = title;
            if(organization_name !== undefined) updateData.organization_name     = organization_name;
            if(content_type !== undefined) updateData.content_type               = content_type;
            if(duration !== undefined) updateData.duration                       = duration;
            if(timeline_start !== undefined) updateData.timeline_start           = timeline_start;
            if(timeline_end !== undefined) updateData.timeline_end               = timeline_end;
            if(deadline !== undefined) updateData.deadline                       = deadline;
            if(overview !== undefined) updateData.overview                       = overview;
            if(content_category_id !== undefined) updateData.content_category_id = content_category_id;
            if(campaign_status !== undefined) updateData.campaign_status         = campaign_status;
            if(inside_india !== undefined) updateData.inside_india               = inside_india;
            
            let parsedPlatforms = null;
            if(social_media_platforms !== undefined){
                parsedPlatforms = typeof social_media_platforms === 'string' ? JSON.parse(social_media_platforms) : social_media_platforms;
                updateData.social_media_platforms = parsedPlatforms;
            }
            
            let parsedLanguages = null;
            if(languages !== undefined){
                parsedLanguages = typeof languages === 'string' ? JSON.parse(languages) : languages;
                updateData.languages = parsedLanguages;
            }
            
            let parsedPricingTiers         = null;
            if(pricing_tiers !== undefined){
                parsedPricingTiers         = typeof pricing_tiers === 'string' ? JSON.parse(pricing_tiers) : pricing_tiers;
                
                // Validate pricing tiers structure with platform-language combinations
                if(parsedPricingTiers && typeof parsedPricingTiers === 'object'){
                    const platformsToValidate = parsedPlatforms || campaign.social_media_platforms;
                    const languagesToValidate = parsedLanguages || campaign.languages;
                    
                    Object.keys(parsedPricingTiers).forEach(compositeKey => {
                        // Parse the composite key (platformId_languageId or just platformId)
                        const keyParts = compositeKey.split('_');
                        const platformId = keyParts[0];
                        const languageId = keyParts[1] || null;
                        
                        if(!Array.isArray(parsedPricingTiers[compositeKey])){
                            throw new Error(`Invalid pricing tiers format for ${compositeKey}`);
                        }
                        
                        // Validate that platformId exists in selected platforms
                        let parsedPlatformsArray = platformsToValidate;
                        if(typeof platformsToValidate === 'string'){
                            parsedPlatformsArray = JSON.parse(platformsToValidate);
                        }
                        if(parsedPlatformsArray && !parsedPlatformsArray.includes(platformId) && !parsedPlatformsArray.includes(parseInt(platformId))){
                            throw new Error(`Platform ${platformId} in pricing tiers is not in selected platforms`);
                        }
                        
                        // Validate that languageId exists in selected languages (if specified)
                        if(languageId && languagesToValidate){
                            let parsedLanguagesArray = languagesToValidate;
                            if(typeof languagesToValidate === 'string'){
                                parsedLanguagesArray = JSON.parse(languagesToValidate);
                            }
                            const languageExists = parsedLanguagesArray.includes(languageId) || parsedLanguagesArray.includes(parseInt(languageId));
                            if(!languageExists){
                                throw new Error(`Language ${languageId} in pricing tiers is not in selected languages`);
                            }
                        }
                        
                        // Validate each tier has required fields
                        parsedPricingTiers[compositeKey].forEach((tier, index) => {
                            if(!tier.views || tier.payment === undefined || tier.payment === null){
                                throw new Error(`Tier ${index + 1} for ${compositeKey} is missing views or payment`);
                            }
                            if(isNaN(parseFloat(tier.payment))){
                                throw new Error(`Invalid payment amount in tier ${index + 1} for ${compositeKey}`);
                            }
                        });
                    });
                }
                
                updateData.pricing_tiers   = parsedPricingTiers;
            }
            
            if(deliverables !== undefined){
                updateData.deliverables    = typeof deliverables === 'string' ? JSON.parse(deliverables) : deliverables;
            }
            if(guidelines !== undefined){
                updateData.guidelines      = typeof guidelines === 'string' ? JSON.parse(guidelines) : guidelines;
            }
            if(target_audience !== undefined){
                updateData.target_audience = typeof target_audience === 'string' ? JSON.parse(target_audience) : target_audience;
            }
            
            // RECALCULATE BUDGET IF PRICING TIERS OR MAX INFLUENCERS CHANGED
            const pricingChanged           = pricing_tiers !== undefined;
            const maxInfluencersChanged    = max_influencers !== undefined;
            const platformsChanged         = social_media_platforms !== undefined;
            const languagesChanged         = languages !== undefined;
            
            if(pricingChanged || maxInfluencersChanged || platformsChanged || languagesChanged){
                const tiersToUse           = parsedPricingTiers || campaign.pricing_tiers;
                const maxInflToUse         = max_influencers !== undefined ? (max_influencers ? parseInt(max_influencers) : null) : campaign.max_influencers;
                
                const budgetCalculation    = calculateCampaignBudget(
                    tiersToUse,
                    maxInflToUse
                );
                
                updateData.budget          = budgetCalculation.totalBudget;
                updateData.platform_budgets = budgetCalculation.platformBudgets;
                updateData.language_budgets = budgetCalculation.languageBudgets;
                
                if(max_influencers !== undefined){
                    updateData.max_influencers = max_influencers || null;
                }
            }
            
            // Handle file attachments 
            let newAttachments = [];
            
            // First, add existing files that should be kept
            if(req.body.existing_file_attachments){
                try{
                    const existingFiles = JSON.parse(req.body.existing_file_attachments);
                    newAttachments      = existingFiles;
                }catch(e){
                    console.error('Error parsing existing file attachments:', e);
                }
            }
            
            // New uploaded files
            if(req.files){
                if(req.files.pdf_files){
                    req.files.pdf_files.forEach((file) => {
                        newAttachments.push({
                            type    : 'pdf',
                            label   : 'Design reference',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
                if(req.files.video_files){
                    req.files.video_files.forEach((file) => {
                        newAttachments.push({
                            type    : 'video',
                            label   : 'Design reference',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
                if(req.files.image_files){
                    req.files.image_files.forEach((file) => {
                        newAttachments.push({
                            type    : 'image',
                            label   : '',
                            filename: file.filename,
                            size    : file.size
                        });
                    });
                }
            }
            
            // Handle URL attachments
            if(req.body.attachment_urls){
                try{
                    const urls      = JSON.parse(req.body.attachment_urls);
                    const urlLabels = req.body.attachment_url_labels ? JSON.parse(req.body.attachment_url_labels) : [];
                    urls.forEach((url, index) => {
                        if(url && url.trim()){
                            newAttachments.push({
                                type: 'link',
                                label: urlLabels[index] || 'Reference',
                                url: url
                            });
                        }
                    });
                }catch(e){
                    console.error('Error parsing attachment URLs:', e);
                }
            }
            
            if(req.files || req.body.attachment_urls || req.body.existing_file_attachments){
                updateData.attachments = newAttachments;
            }
            
            await campaign.update(updateData, { transaction });
            
            await transaction.commit();
            
            return res.status(200).json({
                success: true,
                message: 'Campaign updated successfully',
                data: {
                    budgetRecalculated: pricingChanged || maxInfluencersChanged || platformsChanged || languagesChanged,
                    newBudget: updateData.budget,
                    budgetBreakdown: updateData.budget ? {
                        totalBudget: updateData.budget,
                        platformBudgets: updateData.platform_budgets,
                        languageBudgets: updateData.language_budgets
                    } : null
                }
            });
        }catch(error){
            await transaction.rollback();
            console.error('Update campaign error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to update campaign',
                error: error.message
            });
        }
    },

    // DELETE CAMPAIGN 
    deleteCampaign: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const userId   = req.user.userId;
            const campaign = await Campaign.findOne({
                where: { id, status: 1 }
            });
            if(!campaign){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found'
                });
            }
            await campaign.update({
                status: 0,
                updated_by: userId
            }, { transaction });
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Campaign deleted successfully'
            });
        }catch(error){
            await transaction.rollback();
            console.error('Delete campaign error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to delete campaign',
                error: error.message
            });
        }
    }
};

// HELPER FUNCTION TO PARSE AND FORMAT CAMPAIGN DATA CONSISTENTLY
const formatCampaignResponse = (campaign, options = {}) => {
    const{
        platformMap         = {},
        languageMap         = {},
        participationStatus = null,
        includeFullDetails  = false
    } = options;
    
    const campaignData  = campaign.toJSON();
    
    // Parse social media platforms
    let platformIds     = [];
    if(campaignData.social_media_platforms){
        platformIds     = typeof campaignData.social_media_platforms === "string" ? JSON.parse(campaignData.social_media_platforms) : campaignData.social_media_platforms;
    }
    const platforms     = Array.isArray(platformIds) ? platformIds.map(id => {
        const platform  = platformMap[id];
        if(!platform) return null;
        return{
            ...platform,
            icon_url: platform.icon ? `${BASE_URL}/uploads/socialmedia/${platform.icon}` : null
        };
    }).filter(Boolean) : [];
    
    // Parse languages
    let languageIds     = [];
    if(campaignData.languages){
        languageIds     = typeof campaignData.languages === "string" ? JSON.parse(campaignData.languages) : campaignData.languages;
    }
    const languages     = Array.isArray(languageIds) ? languageIds.map(id => languageMap[id]).filter(Boolean) : [];
    
    // Parse deliverables
    let deliverables    = [];
    if(campaignData.deliverables){
        deliverables    = typeof campaignData.deliverables === "string" ? JSON.parse(campaignData.deliverables) : campaignData.deliverables;
    }
    deliverables        = Array.isArray(deliverables) ? deliverables : [];
    
    // Parse guidelines
    let guidelines      = [];
    if(campaignData.guidelines){
        guidelines      = typeof campaignData.guidelines === "string" ? JSON.parse(campaignData.guidelines) : campaignData.guidelines;
    }
    guidelines          = Array.isArray(guidelines) ? guidelines : [];
    
    // Parse target audience
    let targetAudience  = null;
    if(campaignData.target_audience){
        targetAudience  = typeof campaignData.target_audience === "string" ? JSON.parse(campaignData.target_audience) : campaignData.target_audience;
    }
    
    // Parse pricing tiers - NOW SUPPORTS PLATFORM-LANGUAGE COMBINATIONS
    let pricingTiers    = {};
    if(campaignData.pricing_tiers){
        pricingTiers    = typeof campaignData.pricing_tiers === "string" ? JSON.parse(campaignData.pricing_tiers) : campaignData.pricing_tiers;
    }
    
    // Format pricing tiers for display with platform and language names
    const formattedPricingTiers = {};
    if(pricingTiers && typeof pricingTiers === 'object'){
        Object.keys(pricingTiers).forEach(compositeKey => {
            const keyParts = compositeKey.split('_');
            const platformId = keyParts[0];
            const languageId = keyParts[1] || null;
            
            const platform = platformMap[platformId];
            const language = languageId ? languageMap[languageId] : null;
            
            formattedPricingTiers[compositeKey] = {
                platform: platform ? {
                    id: platform.id,
                    name: platform.name,
                    icon_url: platform.icon ? `${BASE_URL}/uploads/platforms/${platform.icon}` : null
                } : null,
                language: language ? {
                    id: language.id,
                    name: language.name
                } : null,
                tiers: pricingTiers[compositeKey]
            };
        });
    }
    // Parse platform budgets
    let platformBudgets = {};
    if(campaignData.platform_budgets){
        platformBudgets = typeof campaignData.platform_budgets === "string"? JSON.parse(campaignData.platform_budgets) : campaignData.platform_budgets;
    }
    // Format platform budgets with platform details
    const formattedPlatformBudgets = {};
    if(platformBudgets && typeof platformBudgets === 'object'){
        Object.keys(platformBudgets).forEach(platformId => {
            const platform = platformMap[platformId];
            formattedPlatformBudgets[platformId] = {
                platform: platform ? {
                    id: platform.id,
                    name: platform.name,
                    icon_url: platform.icon ? `${BASE_URL}/uploads/platforms/${platform.icon}` : null
                } : null,
                ...platformBudgets[platformId]
            };
        });
    }
    // Parse attachments and add full URLs
    let attachments     = [];
    if(campaignData.attachments){
        attachments     = typeof campaignData.attachments === "string" ? JSON.parse(campaignData.attachments) : campaignData.attachments;
    }
    attachments         = Array.isArray(attachments) ? attachments.map(att => {
        if(att.type === 'link'){
            return att;
        }
        return{
            ...att,
            url: att.filename ? `${BASE_URL}/uploads/campaigns/${att.filename}` : null
        };
    }) : [];
    const isFull                  = campaignData.max_influencers && campaignData.current_participants >= campaignData.max_influencers;
    const acceptanceRatio         = campaignData.max_influencers ? `${campaignData.current_participants}/${campaignData.max_influencers}` : `${campaignData.current_participants}`;
    const deadline                = campaignData.deadline ? new Date(campaignData.deadline) : null;
    const formattedDeadline       = deadline ? deadline.toLocaleDateString('en-US', {
        month                     : 'short',
        day                       : 'numeric',
        year                      : 'numeric'
    }) : null;
    const response                = {
        id                        : campaignData.id,
        title                     : campaignData.title,
        organization_name         : campaignData.organization_name,
        content_type              : campaignData.content_type,
        duration                  : campaignData.duration,
        timeline                  : {
            start                 : campaignData.timeline_start,
            end                   : campaignData.timeline_end,
            deadline              : campaignData.deadline,
            deadline_formatted    : formattedDeadline
        },
        campaign_status           : campaignData.campaign_status,
        is_full                   : isFull,
        participants              : {
            current               : campaignData.current_participants || 0,
            max                   : campaignData.max_influencers,
            acceptance_ratio      : acceptanceRatio,
            slots_remaining       : campaignData.max_influencers ? campaignData.max_influencers - (campaignData.current_participants || 0) : null
        },
        overview                  : includeFullDetails ? campaignData.overview : (campaignData.overview && campaignData.overview.length > 3000 ? campaignData.overview.substring(0, 120) + '...' : campaignData.overview),
        attachments               : campaignData.attachments || null,
        category                  : campaignData.category || null,
        platforms                 : platforms,
        languages                 : languages,
        deliverables              : {
            items                 : deliverables,
            count                 : deliverables.length
        }
    };
    if(participationStatus !== null){
        response.my_participation = {
            status                : participationStatus.participation_status || null,
            applied_at            : participationStatus.applied_at || null,
            selected_pricing_tier : participationStatus.selected_pricing_tier || null
        };
    }else{
        response.my_participation = null;
    }
    if(includeFullDetails){
        response.budget           = {
            total                 : campaignData.budget ? parseFloat(campaignData.budget) : null,
            platform_budgets      : formattedPlatformBudgets,
            currency              : 'INR' 
        };
        // Include formatted pricing tiers with platform and language details
        response.pricing_tiers    = {
            raw: pricingTiers,
            formatted: formattedPricingTiers
        };
        response.guidelines       = guidelines;
        response.target_audience  = targetAudience;
        response.attachments      = attachments;
        if(campaignData.creator){
            response.creator      = {
                id                : campaignData.creator.id,
                name              : campaignData.creator.name,
                email             : campaignData.creator.email,
                mobile            : campaignData.creator.mobile || null,
                country_code      : campaignData.creator.country_code || null
            };
        }
        response.metadata         = {
            created_at            : campaignData.created_at,
            updated_at            : campaignData.updated_at,
            created_by            : campaignData.created_by,
            updated_by            : campaignData.updated_by
        };
    }
    return response;
};

module.exports = campaignsController;