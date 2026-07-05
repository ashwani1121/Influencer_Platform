const { Op }                        = require('sequelize');
const { sequelize }                 = require('../models');
const { User }                      = require('../models');
const { Role }                      = require('../models');
const { UserRole }                  = require('../models'); 
const { Socialmedia }               = require('../models');
const { SocialMediaAccount }        = require('../models');
const { ContentCategory }           = require('../models');
const { Campaign }                  = require('../models');
const { CampaignInfluencer }        = require('../models');
const { InfluencerDetails }         = require('../models');
const metaService                   = require('../services/meta');
const BASE_URL                      = process.env.BASE_URL || 'http://localhost:5000';
const campaignAppController         = {

    // GET ALL CAMPAIGNS WITH APPLICATIONS
    getCampaignsWithApplications: async (req, res) => {
        try{
            const userId = req.user.userId;
            const{
                page     = 1,
                limit    = 10,
                campaign_status,
                sort_by  = 'created_at',
                order    = 'DESC'
            } = req.query;
            const offset = (page - 1) * limit;
            // Check if user is superadmin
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
            // Build where clause for campaigns
            const whereClause = {
                status: 1
            };
            if(!isSuperAdmin){
                whereClause.created_by = userId;
            }
            if(campaign_status){
                whereClause.campaign_status = campaign_status;
            }
            // Fetch campaigns that HAVE applications 
            const { count, rows: campaigns } = await Campaign.findAndCountAll({
                where: whereClause,
                attributes: [
                    'id',
                    'title',
                    'organization_name',
                    'campaign_status',
                    'timeline_start',
                    'timeline_end',
                    'deadline',
                    'max_influencers',
                    'current_participants',
                    'created_at'
                ],
                include: [
                    {
                        model: CampaignInfluencer,
                        as: 'campaignInfluencers',
                        where: { status: 1 },
                        required: true,
                        attributes: ['id', 'participation_status']
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [[sort_by, order]],
                distinct: true,
                subQuery: false
            });
            const formattedCampaigns = campaigns.map(campaign => {
                const applications = campaign.campaignInfluencers || [];
                return {
                    campaign_id: campaign.id,
                    title: campaign.title,
                    organization_name: campaign.organization_name,
                    campaign_status: campaign.campaign_status,
                    timeline: {
                        start: campaign.timeline_start,
                        end: campaign.timeline_end,
                        deadline: campaign.deadline
                    },
                    max_influencers: campaign.max_influencers,
                    current_participants: campaign.current_participants,
                    slots_remaining: campaign.max_influencers 
                        ? campaign.max_influencers - campaign.current_participants 
                        : null,
                    applications_summary: {
                        total: applications.length,
                        pending: applications.filter(a => a.participation_status === 'pending').length,
                        accepted: applications.filter(a => a.participation_status === 'accepted').length,
                        rejected: applications.filter(a => a.participation_status === 'rejected').length,
                        completed: applications.filter(a => a.participation_status === 'completed').length
                    },
                    created_at: campaign.created_at
                };
            });
            return res.status(200).json({
                success: true,
                message: 'Campaigns with applications fetched successfully',
                data: {
                    campaigns: formattedCampaigns,
                    pagination: {
                        current_page: parseInt(page),
                        per_page: parseInt(limit),
                        total_items: count,
                        total_pages: Math.ceil(count / limit),
                        has_next_page: parseInt(page) < Math.ceil(count / limit),
                        has_previous_page: parseInt(page) > 1
                    }
                }
            });
        }catch(error){
            console.error('Get campaigns with applications error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch campaigns with applications',
                error: error.message
            });
        }
    },

    // GET CAMPAIGN APPLICATIONS WITH INFLUENCER DETAILS AND LIVE INSIGHTS
    getCampaignApplications: async (req, res) => {
        try{
            const { campaignId }    = req.params;
            const userId            = req.user.userId;
            const { fetch_insights  = 'true' } = req.query;
            // Check if user is superadmin or campaign owner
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
            // Verify campaign exists and user has access
            const campaignWhere = { id: campaignId, status: 1 };
            if(!isSuperAdmin){
                campaignWhere.created_by = userId;
            }
            const campaign = await Campaign.findOne({
                where: campaignWhere,
                attributes: ['id', 'title', 'organization_name', 'campaign_status', 'social_media_platforms']
            });
            if(!campaign){
                return res.status(404).json({
                    success: false,
                    message: 'Campaign not found or access denied'
                });
            }
            const campaignPlatforms = campaign.social_media_platforms ? JSON.parse(campaign.social_media_platforms) : [];
            const applications      = await CampaignInfluencer.findAll({
                where: { 
                    campaign_id: campaignId,
                    status: 1
                },
                include: [
                    {
                        model: User,
                        as: 'influencer',
                        attributes: ['id', 'name', 'email', 'mobile', 'country_code', 'profile'],
                        include: [
                            {
                                model: SocialMediaAccount,
                                as: 'socialAccounts',
                                where: { status: 1, is_verified: 1 },
                                required: false,
                                attributes: ['id', 'platform_id', 'platform_user_id', 'platform_username', 'access_token', 'metadata'],
                                include: [
                                    {
                                        model: Socialmedia,
                                        as: 'platform',
                                        attributes: ['id', 'name']
                                    }
                                ]
                            }
                        ]
                    }
                ],
                order: [['applied_at', 'DESC']]
            });
            // Fetch live insights for each influencer
            const formattedApplications    = await Promise.all(
                applications.map(async (app) => {
                    const socialAccounts   = app.influencer?.socialMediaAccounts || [];
                    // Filter accounts based on campaign platforms
                    const relevantAccounts = socialAccounts.filter(account => 
                        campaignPlatforms.includes(account.platform_id.toString())
                    );
                    let totalFollowers     = 0;
                    let totalEngagement    = 0;
                    let accountCount       = 0;
                    const platformInsights = [];
                    // Fetch live insights if enabled
                    if(fetch_insights === 'true'){
                        for(const account of relevantAccounts){
                            try{
                                const decryptedToken = metaService.decryptToken(account.access_token);
                                let insights         = null;
                                // Instagram (platform_id 2)
                                if(account.platform_id === 2){
                                    insights = await this.getInstagramLiveInsights(
                                        account.platform_user_id,
                                        decryptedToken
                                    );
                                }
                                // Facebook (platform_id 1)
                                else 
                                if(account.platform_id === 1){
                                    insights = await this.getFacebookLiveInsights(
                                        account.platform_user_id,
                                        decryptedToken
                                    );
                                }
                                if(insights){
                                    totalFollowers += insights.followers_count || 0;
                                    totalEngagement += insights.engagement_rate || 0;
                                    accountCount++;
                                    platformInsights.push({
                                        platform_id: account.platform_id,
                                        platform_name: account.platform?.name || 'Unknown',
                                        username: account.platform_username,
                                        ...insights
                                    });
                                }
                            }catch(error){
                                console.error(`Failed to fetch insights for account ${account.id}:`, error.message);
                                // Fallback to stored metadata
                                const metadata = typeof account.metadata === 'string' ? JSON.parse(account.metadata) : account.metadata;
                                if(metadata){
                                    platformInsights.push({
                                        platform_id: account.platform_id,
                                        platform_name: account.platform?.name || 'Unknown',
                                        username: account.platform_username,
                                        followers_count: metadata.followers_count || 0,
                                        engagement_rate: metadata.engagement_rate || 0,
                                        insights_status: 'cached',
                                        last_updated: account.updated_at
                                    });
                                    totalFollowers  += parseInt(metadata.followers_count) || 0;
                                    totalEngagement += parseFloat(metadata.engagement_rate) || 0;
                                    accountCount++;
                                }
                            }
                        }
                    }else{
                        // Use cached data from metadata
                        relevantAccounts.forEach(account => {
                            const metadata = typeof account.metadata === 'string' ? JSON.parse(account.metadata) : account.metadata;
                            if(metadata){
                                platformInsights.push({
                                    platform_id: account.platform_id,
                                    platform_name: account.platform?.name || 'Unknown',
                                    username: account.platform_username,
                                    followers_count: metadata.followers_count || 0,
                                    engagement_rate: metadata.engagement_rate || 0,
                                    insights_status: 'cached',
                                    last_updated: account.updated_at
                                });
                                totalFollowers += parseInt(metadata.followers_count) || 0;
                                totalEngagement += parseFloat(metadata.engagement_rate) || 0;
                                accountCount++;
                            }
                        });
                    }
                    return{
                        application_id: app.id,
                        participation_status: app.participation_status,
                        applied_at: app.applied_at,
                        accepted_at: app.accepted_at,
                        rejected_at: app.rejected_at,
                        completed_at: app.completed_at,
                        payment_status: app.payment_status,
                        payment_amount: app.payment_amount,
                        influencer_notes: app.influencer_notes,
                        influencer: {
                            id: app.influencer.id,
                            name: app.influencer.name,
                            email: app.influencer.email,
                            mobile: `${app.influencer.country_code} ${app.influencer.mobile}`,
                            profile_picture: app.influencer.profile 
                                ? `${BASE_URL}/uploads/profiles/${app.influencer.profile}` 
                                : null,
                            total_followers: totalFollowers,
                            avg_engagement_rate: accountCount > 0 
                                ? parseFloat((totalEngagement / accountCount).toFixed(2)) 
                                : 0,
                            platform_count: relevantAccounts.length,
                            platforms: platformInsights
                        }
                    };
                })
            );
            // Sort by total followers (descending) for better admin decision-making
            formattedApplications.sort((a, b) => 
                b.influencer.total_followers - a.influencer.total_followers
            );
            // Calculate summary statistics
            const summary = {
                total_applications: applications.length,
                pending: applications.filter(a => a.participation_status === 'pending').length,
                accepted: applications.filter(a => a.participation_status === 'accepted').length,
                rejected: applications.filter(a => a.participation_status === 'rejected').length,
                completed: applications.filter(a => a.participation_status === 'completed').length,
                total_reach: formattedApplications.reduce((sum, app) => sum + app.influencer.total_followers, 0),
                avg_engagement: formattedApplications.length > 0 ? parseFloat((formattedApplications.reduce((sum, app) => sum + app.influencer.avg_engagement_rate, 0) / formattedApplications.length).toFixed(2)) : 0
            };
            return res.status(200).json({
                success: true,
                message: 'Campaign applications fetched successfully',
                data: {
                    campaign: {
                        id: campaign.id,
                        title: campaign.title,
                        organization_name: campaign.organization_name,
                        campaign_status: campaign.campaign_status,
                        required_platforms: campaignPlatforms
                    },
                    applications: formattedApplications,
                    summary,
                    insights_fetched: fetch_insights === 'true'
                }
            });
        }catch(error){
            console.error('Get campaign applications error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch campaign applications',
                error: error.message
            });
        }
    },

    // Helper: Get Instagram Live Insights
    getInstagramLiveInsights: async (instagramId, accessToken) => {
        try{
            const accountInfo = await metaService.verifyInstagramAccount(instagramId, accessToken);
            if(!accountInfo){
                throw new Error('Instagram account not accessible');
            }
            // Get detailed account info
            const detailedInfo     = await metaService.getCompleteInstagramAnalytics(instagramId, accessToken);
            // Calculate engagement rate from recent media
            let totalEngagement    = 0;
            let totalImpressions   = 0;
            const recentMedia      = detailedInfo.recentMedia || [];
            recentMedia.forEach(media => {
                const likes        = media.like_count || 0;
                const comments     = media.comments_count || 0;
                totalEngagement   += likes + comments;
                // Get impressions from insights if available
                const impressions  = media.insights?.find(i => i.name === 'impressions');
                if(impressions){
                    totalImpressions += impressions.values[0]?.value || 0;
                }
            });
            const avgEngagement    = recentMedia.length > 0 ? totalEngagement / recentMedia.length : 0;
            const followers        = detailedInfo.account.followers_count || 0;
            const engagementRate   = followers > 0 ? parseFloat(((avgEngagement / followers) * 100).toFixed(2)) : 0;
            return{
                followers_count    : followers,
                following_count    : detailedInfo.account.follows_count || 0,
                media_count        : detailedInfo.account.media_count || 0,
                engagement_rate    : engagementRate,
                avg_likes          : recentMedia.length > 0 ? Math.round(recentMedia.reduce((sum, m) => sum + (m.like_count || 0), 0) / recentMedia.length) : 0,
                avg_comments       : recentMedia.length > 0 ? Math.round(recentMedia.reduce((sum, m) => sum + (m.comments_count || 0), 0) / recentMedia.length) : 0,
                recent_posts_count : recentMedia.length,
                insights_status    : 'live',
                fetched_at         : new Date()
            };
        }catch(error){
            console.error('Instagram insights error:', error);
            throw error;
        }
    },

    // Helper: Get Facebook Live Insights
    getFacebookLiveInsights: async (pageId, accessToken) => {
        try{
            const pageAnalytics    = await metaService.getCompleteFacebookAnalytics(pageId, accessToken);
            const recentPosts      = pageAnalytics.recentPosts || [];
            // Calculate engagement
            let totalEngagement    = 0;
            recentPosts.forEach(post => {
                const reactions    = post.reactions?.summary?.total_count || 0;
                const comments     = post.comments?.summary?.total_count || 0;
                const shares       = post.shares?.count || 0;
                totalEngagement   += reactions + comments + shares;
            });
            const avgEngagement    = recentPosts.length > 0 ? totalEngagement / recentPosts.length : 0;
            const followers        = pageAnalytics.page.followers_count || pageAnalytics.page.fan_count || 0;
            const engagementRate   = followers > 0 ? parseFloat(((avgEngagement / followers) * 100).toFixed(2)) : 0;
            return{
                followers_count    : followers,
                fan_count          : pageAnalytics.page.fan_count || 0,
                engagement_rate    : engagementRate,
                avg_reactions      : recentPosts.length > 0 ? Math.round(recentPosts.reduce((sum, p) => sum + (p.reactions?.summary?.total_count || 0), 0) / recentPosts.length) : 0,
                avg_comments       : recentPosts.length > 0 ? Math.round(recentPosts.reduce((sum, p) => sum + (p.comments?.summary?.total_count || 0), 0) / recentPosts.length) : 0,
                avg_shares         : recentPosts.length > 0 ? Math.round(recentPosts.reduce((sum, p) => sum + (p.shares?.count || 0), 0) / recentPosts.length) : 0,
                recent_posts_count : recentPosts.length,
                insights_status    : 'live',
                fetched_at         : new Date()
            };
        }catch(error){
            console.error('Facebook insights error:', error);
            throw error;
        }
    }
};

module.exports = campaignAppController;