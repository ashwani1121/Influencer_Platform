const { Op }                 = require('sequelize');
const { sequelize }          = require('../models');
const { User }               = require('../models');
const { Role }               = require('../models'); 
const { Socialmedia }        = require('../models');
const { SocialMediaAccount } = require('../models');
const fs                     = require('fs');
const path                   = require('path');
const metaService            = require('../services/meta');
const BASE_URL               = process.env.BASE_URL || 'http://localhost:5000';
const socialmediaController  = {

    // Initiate Instagram OAuth flow
    initiateInstagramAuth: async (req, res) => {
        try{
            const userId = req.user.userId; 
            // Build Instagram OAuth URL with unified callback
            const instagramAuthUrl = `https://www.facebook.com/v19.0/dialog/oauth?` +
                `client_id=${process.env.META_APP_ID}` +
                `&redirect_uri=${encodeURIComponent(process.env.META_REDIRECT_URI)}` +
                `&scope=instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement` +
                `&response_type=code` +
                `&state=${userId}:instagram`; 
            return res.status(200).json({
                success: true,
                message: 'Instagram authorization URL generated',
                data: {
                    authUrl: instagramAuthUrl,
                    platform: 'instagram'
                }
            });
        }catch(error){
            console.error('Instagram auth initiation error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to initiate Instagram authentication',
                error: error.message
            });
        }
    },

    // Initiate Facebook OAuth flow
    initiateFacebookAuth: async (req, res) => {
        try{
            const userId = req.user.userId; 
            // Build Facebook OAuth URL with unified callback
            const facebookAuthUrl =
                `https://www.facebook.com/v19.0/dialog/oauth?` +
                `client_id=${process.env.META_APP_ID}` +
                `&redirect_uri=${encodeURIComponent(process.env.META_REDIRECT_URI)}` +
                `&scope=public_profile,email` +
                `&response_type=code` +
                `&state=${userId}:facebook`;
            return res.status(200).json({
                success: true,
                message: 'Facebook authorization URL generated',
                data: {
                    authUrl: facebookAuthUrl,
                    platform: 'facebook'
                }
            });
        }catch(error){
            console.error('Facebook auth initiation error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to initiate Facebook authentication',
                error: error.message
            });
        }
    },

    // Unified OAuth callback for both Instagram and Facebook
    unifiedCallback: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { code, state } = req.query;
            const frontendUrl     = process.env.FRONTEND_URL || 'http://localhost:3000';
            if(!code || !state){
                return res.redirect(
                    `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Authorization failed - missing code or state')}&openModal=social`
                );
            }
            const [userId, platform] = state.split(':');
            if(!userId || !platform){
                return res.redirect(
                    `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Invalid state parameter')}&openModal=social`
                );
            }
            // Verify user exists and is an influencer
            const user = await User.findOne({
                where: { id: userId, status: 1 },
                include: [{
                    model: Role,
                    as: 'roles',
                    where: { role_name: 'influencer' }
                }]
            });
            if(!user){
                await transaction.rollback();
                return res.redirect(
                    `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('User not found or not an influencer')}&platform=${platform}&openModal=social`
                );
            }
            // 1. Exchange code for short-lived token
            const shortLivedToken = await metaService.exchangeCodeForToken(code);
            // 2. Exchange for long-lived token
            const { access_token, expires_in } = await metaService.getLongLivedToken(shortLivedToken);
            // 3. Get Facebook Pages
            const pages = await metaService.getFacebookPages(access_token);
            if(!pages || pages.length === 0){
                await transaction.rollback();
                return res.redirect(
                    `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('No Facebook Pages found. Please create a Facebook Page first.')}&platform=${platform}&openModal=social`
                );
            }
            // Use the first page (or implement page selection if multiple)
            const selectedPage   = pages[0];
            // Calculate token expiry
            const tokenExpiresAt = new Date();
            tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + expires_in);
            let redirectParams   = { success: true, profile_completed: false, openModal: 'social' };
            // Process based on platform
            if(platform === 'instagram'){
                // Get Instagram Business Account
                const igAccount  = await metaService.getInstagramBusinessAccount(
                    selectedPage.id,
                    selectedPage.access_token
                );
                if(!igAccount || !igAccount.id){
                    await transaction.rollback();
                    return res.redirect(
                        `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Instagram Business account not found. Please ensure your Instagram account is converted to a Business account and linked to your Facebook Page.')}&platform=${platform}&openModal=social`
                    );
                }
                // Get Instagram platform ID
                const instagramPlatform = await Socialmedia.findOne({
                    where: { name: 'Instagram', status: 1 }
                });
                if(!instagramPlatform){
                    await transaction.rollback();
                    return res.redirect(
                        `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Instagram platform not configured in system')}&platform=${platform}&openModal=social`
                    );
                }
                // Check if this Instagram account is already verified by another user
                const existingAccount = await SocialMediaAccount.findOne({
                    where: {
                        platform_id: instagramPlatform.id,
                        platform_user_id: igAccount.id,
                        user_id: { [Op.ne]: userId },
                        status: 1
                    }
                });
                if(existingAccount){
                    await transaction.rollback();
                    return res.redirect(
                        `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('This Instagram account is already connected to another user')}&platform=${platform}&openModal=social`
                    );
                }
                // Encrypt the access token
                const encryptedToken = metaService.encryptToken(selectedPage.access_token);
                // Upsert Instagram account
                await SocialMediaAccount.upsert({
                    user_id             : userId,
                    platform_id         : instagramPlatform.id,
                    platform_user_id    : igAccount.id,
                    platform_username   : igAccount.username,
                    access_token        : encryptedToken,
                    token_expires_at    : tokenExpiresAt,
                    is_verified         : 1,
                    is_primary          : 1,
                    verified_at         : new Date(),
                    status              : 1,
                    created_by          : userId,
                    updated_by          : userId
                }, { transaction });
                redirectParams.username = igAccount.username;
                redirectParams.platform = 'instagram';
            }else 
            if(platform === 'facebook'){
                // Get Facebook platform
                const facebookPlatform  = await Socialmedia.findOne({
                    where: { name: 'Facebook', status: 1 }
                });
                if(!facebookPlatform){
                    await transaction.rollback();
                    return res.redirect(
                        `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Facebook platform not configured')}&platform=${platform}&openModal=social`
                    );
                }
                // Check if this Facebook page is already verified by another user
                const existingAccount   = await SocialMediaAccount.findOne({
                    where: {
                        platform_id       : facebookPlatform.id,
                        platform_user_id  : selectedPage.id,
                        user_id           : { [Op.ne]: userId },
                        status            : 1
                    }
                });
                if(existingAccount){
                    await transaction.rollback();
                    return res.redirect(
                        `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('This Facebook Page is already connected to another user')}&platform=${platform}&openModal=social`
                    );
                }
                // Encrypt the access token
                const encryptedToken = metaService.encryptToken(selectedPage.access_token);
                // Upsert Facebook account
                await SocialMediaAccount.upsert({
                    user_id             : userId,
                    platform_id         : facebookPlatform.id,
                    platform_user_id    : selectedPage.id,
                    platform_username   : selectedPage.name,
                    access_token        : encryptedToken,
                    token_expires_at    : tokenExpiresAt,
                    is_verified         : 1,
                    is_primary          : 0,
                    verified_at         : new Date(),
                    status              : 1,
                    created_by          : userId,
                    updated_by          : userId
                }, { transaction });
                redirectParams.page_name = selectedPage.name;
                redirectParams.platform  = 'facebook';
            }else{
                await transaction.rollback();
                return res.redirect(
                    `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent('Invalid platform specified')}&platform=${platform}&openModal=social`
                );
            }
            // Check both Instagram AND Facebook verification for profile completion
            const instagramPlatform = await Socialmedia.findOne({
                where: { name: 'Instagram', status: 1 }
            });
            const facebookPlatform = await Socialmedia.findOne({
                where: { name: 'Facebook', status: 1 }
            });
            const verifiedAccounts = await SocialMediaAccount.findAll({
                where: {
                    user_id: userId,
                    is_verified: 1,
                    status: 1,
                    platform_id: {
                        [Op.in]: [instagramPlatform?.id, facebookPlatform?.id].filter(Boolean)
                    }
                }
            });
            // Profile is complete if social accounts verified
            const hasInstagram    = verifiedAccounts.some(acc => acc.platform_id === instagramPlatform?.id);
            const hasFacebook     = verifiedAccounts.some(acc => acc.platform_id === facebookPlatform?.id);
            const profileComplete = !!(user.gender && user.content_preferences && hasInstagram && hasFacebook);
            await user.update({
                profile_completed: profileComplete ? 1 : 0,
                updated_at: new Date()
            }, { transaction });
            await transaction.commit();
            redirectParams.profile_completed = profileComplete;
            const queryString = new URLSearchParams(redirectParams).toString();
            return res.redirect(`${frontendUrl}/dashboard?${queryString}`);
        }catch(error){
            await transaction.rollback();
            console.error('OAuth callback error:', error);
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            // Extract platform from state if available
            let platform     = 'unknown';
            try{
                const state  = req.query.state || '';
                const parts  = state.split(':');
                if(parts.length > 1){
                    platform = parts[1];
                }
            }catch(e){
                console.error('Error extracting platform from state:', e);
            }
            return res.redirect(
                `${frontendUrl}/dashboard?success=false&error=${encodeURIComponent(error.message)}&platform=${platform}&openModal=social`
            );
        }
    },

    // Remove social media connection
    removeConnection: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const userId = req.user.userId; 
            const { account_id, platform_id } = req.body;
            if(!account_id && !platform_id){
                return res.status(400).json({
                    success: false,
                    message: 'Either account_id or platform_id is required'
                });
            }
            let whereCondition = {
                user_id: userId,
                status: 1
            };
            if(account_id){
                whereCondition.id = account_id;
            }else 
            if(platform_id){
                whereCondition.platform_id = platform_id;
            }
            const account = await SocialMediaAccount.findOne({
                where: whereCondition,
                include: [{
                    model: Socialmedia,
                    as: 'platform',
                    attributes: ['name']
                }]
            });
            if(!account){
                return res.status(404).json({
                    success: false,
                    message: 'Social media account not found or already disconnected'
                });
            }
            // Soft delete the connection
            await account.update({
                status: 0,
                updated_by: userId,
                updated_at: new Date()
            }, { transaction });
            await User.update({
                profile_completed: 0,
                updated_at: new Date()
            }, {
                where: { id: userId },
                transaction
            });
            await transaction.commit();
            return res.json({
                success: true,
                message: `${account.platform?.name || 'Social media'} account disconnected successfully`
            });
        }catch(error){
            await transaction.rollback();
            console.error('Remove connection error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to remove social media connection',
                error: error.message
            });
        }
    },

    // Get user's connected social media accounts
    getUserSocialAccounts: async (req, res) => {
        try{
            const userId   = req.user.userId;
            const accounts = await SocialMediaAccount.findAll({
                where: {
                    user_id: userId,
                    status: 1
                },
                include: [{
                    model: Socialmedia,
                    as: 'platform',
                    attributes: ['id', 'name', 'icon', 'platform_icon']
                }],
                attributes: ['platform_id', 'is_verified', 'platform_username', 'verified_at']
            });
            const verifiedPlatforms = accounts.reduce((acc, account) => {
                acc[account.platform_id] = {
                    isVerified: account.is_verified === 1,
                    username: account.platform_username,
                    verifiedAt: account.verified_at,
                    platform_icon: account.platform?.platform_icon ? `${BASE_URL}/${account.platform.platform_icon}` : null,
                    icon: account.platform?.icon ? `${BASE_URL}/${account.platform.icon}` : null,
                };
                return acc;
            }, {});
            return res.json({
                success: true,
                data: verifiedPlatforms
            });
        }catch(error){
            console.error('Get social accounts error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch social media accounts',
                error: error.message
            });
        }
    },

    // Get Instagram Analytics
    getInstagramAnalytics: async (req, res) => {
        try {
            const userId = req.user.userId;
            // Get user's Instagram account
            const instagramPlatform = await Socialmedia.findOne({
                where: { name: 'Instagram', status: 1 }
            });
            if(!instagramPlatform) {
                return res.status(404).json({
                    success: false,
                    message: 'Instagram platform not configured'
                });
            }
            
            const account = await SocialMediaAccount.findOne({
                where: {
                    user_id: userId,
                    platform_id: instagramPlatform.id,
                    is_verified: 1,
                    status: 1
                }
            });
            
            if (!account) {
                return res.status(404).json({
                    success: false,
                    message: 'Instagram account not connected'
                });
            }
            
            // Decrypt access token
            const accessToken = metaService.decryptToken(account.access_token);
            
            // Get complete analytics
            const analytics = await metaService.getCompleteInstagramAnalytics(
                account.platform_user_id,
                accessToken
            );
            
            return res.json({
                success: true,
                message: 'Instagram analytics fetched successfully',
                data: analytics
            });
        } catch (error) {
            console.error('Get Instagram analytics error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch Instagram analytics',
                error: error.message
            });
        }
    },

    // Get Facebook Analytics
    getFacebookAnalytics: async (req, res) => {
        try {
            const userId = req.user.userId;
            
            // Get user's Facebook account
            const facebookPlatform = await Socialmedia.findOne({
                where: { name: 'Facebook', status: 1 }
            });
            
            if (!facebookPlatform) {
                return res.status(404).json({
                    success: false,
                    message: 'Facebook platform not configured'
                });
            }
            
            const account = await SocialMediaAccount.findOne({
                where: {
                    user_id: userId,
                    platform_id: facebookPlatform.id,
                    is_verified: 1,
                    status: 1
                }
            });
            
            if (!account) {
                return res.status(404).json({
                    success: false,
                    message: 'Facebook account not connected'
                });
            }
            
            // Decrypt access token
            const accessToken = metaService.decryptToken(account.access_token);
            
            // Get complete analytics
            const analytics = await metaService.getCompleteFacebookAnalytics(
                account.platform_user_id,
                accessToken
            );
            
            return res.json({
                success: true,
                message: 'Facebook analytics fetched successfully',
                data: analytics
            });
        } catch (error) {
            console.error('Get Facebook analytics error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch Facebook analytics',
                error: error.message
            });
        }
    },

    // Get Instagram Media (Posts)
    getInstagramPosts: async (req, res) => {
        try {
            const userId = req.user.userId;
            const { limit = 25 } = req.query;
            
            const instagramPlatform = await Socialmedia.findOne({
                where: { name: 'Instagram', status: 1 }
            });
            
            const account = await SocialMediaAccount.findOne({
                where: {
                    user_id: userId,
                    platform_id: instagramPlatform.id,
                    is_verified: 1,
                    status: 1
                }
            });
            
            if (!account) {
                return res.status(404).json({
                    success: false,
                    message: 'Instagram account not connected'
                });
            }
            
            const accessToken = metaService.decryptToken(account.access_token);
            const media = await metaService.getInstagramMedia(
                account.platform_user_id,
                accessToken,
                parseInt(limit)
            );
            
            return res.json({
                success: true,
                message: 'Instagram posts fetched successfully',
                data: media
            });
        } catch (error) {
            console.error('Get Instagram posts error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch Instagram posts',
                error: error.message
            });
        }
    },

    // Get Facebook Posts
    getFacebookPagePosts: async (req, res) => {
        try {
            const userId = req.user.userId;
            const { limit = 25 } = req.query;
            
            const facebookPlatform = await Socialmedia.findOne({
                where: { name: 'Facebook', status: 1 }
            });
            
            const account = await SocialMediaAccount.findOne({
                where: {
                    user_id: userId,
                    platform_id: facebookPlatform.id,
                    is_verified: 1,
                    status: 1
                }
            });
            
            if (!account) {
                return res.status(404).json({
                    success: false,
                    message: 'Facebook account not connected'
                });
            }
            
            const accessToken = metaService.decryptToken(account.access_token);
            const posts = await metaService.getFacebookPosts(
                account.platform_user_id,
                accessToken,
                parseInt(limit)
            );
            
            return res.json({
                success: true,
                message: 'Facebook posts fetched successfully',
                data: posts
            });
        } catch (error) {
            console.error('Get Facebook posts error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch Facebook posts',
                error: error.message
            });
        }
    },

    // Refresh Instagram Metrics (to update database)
    refreshInstagramMetrics: async (req, res) => {
        const transaction = await sequelize.transaction();
        try {
            const userId = req.user.userId;
            
            const instagramPlatform = await Socialmedia.findOne({
                where: { name: 'Instagram', status: 1 }
            });
            
            const account = await SocialMediaAccount.findOne({
                where: {
                    user_id: userId,
                    platform_id: instagramPlatform.id,
                    is_verified: 1,
                    status: 1
                }
            });
            
            if (!account) {
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Instagram account not connected'
                });
            }
            
            const accessToken = metaService.decryptToken(account.access_token);
            
            // Fetch fresh data from Instagram
            const igAccount = await metaService.getInstagramBusinessAccount(
                account.platform_user_id,
                accessToken
            );
            
            // Update account with latest metrics
            await account.update({
                metadata: JSON.stringify({
                    followers_count: igAccount.followers_count,
                    follows_count: igAccount.follows_count,
                    media_count: igAccount.media_count,
                    last_synced: new Date()
                }),
                updated_at: new Date()
            }, { transaction });
            
            await transaction.commit();
            
            return res.json({
                success: true,
                message: 'Instagram metrics refreshed successfully',
                data: {
                    followers_count: igAccount.followers_count,
                    follows_count: igAccount.follows_count,
                    media_count: igAccount.media_count
                }
            });
        } catch (error) {
            await transaction.rollback();
            console.error('Refresh Instagram metrics error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to refresh Instagram metrics',
                error: error.message
            });
        }
    },

    // Get all Socialmedia with pagination, search, and filters
    getSocialmedia: async (req, res) => {
        try{
            const{ 
                page   = 1, 
                limit  = 10, 
                search = '', 
                status = '' 
            } = req.query;
            
            const whereClause = {};
            
            if(search){
                whereClause.name = {
                    [Op.like]: `%${search}%`
                };
            }
            
            if(status !== ''){
                whereClause.status = parseInt(status);
            }
            
            const offset = (parseInt(page) - 1) * parseInt(limit);
            
            // Fetch socialmedia with pagination
            const { count, rows: socialmedia } = await Socialmedia.findAndCountAll({
                where  : whereClause,
                limit  : parseInt(limit),
                offset : offset,
                order  : [['created_at', 'DESC']]
            });
            
            // Transform data to include full URLs
            const socialmediaWithUrls = socialmedia.map(platform => {
                const platformData = platform.toJSON();
                return {
                    ...platformData,
                    icon: platformData.icon ? `${BASE_URL}/uploads/socialmedia/${platformData.icon}` : null,
                    platform_icon: platformData.platform_icon ? `${BASE_URL}/uploads/socialmedia/${platformData.platform_icon}` : null,
                    guide_image: platformData.guide_image ? `${BASE_URL}/uploads/socialmedia/${platformData.guide_image}` : null
                };
            });
            
            return res.status(200).json({
                success             : true,
                message             : 'Social media fetched successfully',
                data                : {
                    socialmedia: socialmediaWithUrls,
                    pagination      : {
                        total       : count,
                        page        : parseInt(page),
                        limit       : parseInt(limit),
                        totalPages  : Math.ceil(count / parseInt(limit))
                    }
                }
            });
        }catch(err){
            console.error('getSocialmedia error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Get Socialmedia by ID 
    getSocialmediaById: async (req, res) => {
        try{
            const { id }      = req.params;
            const socialmedia = await Socialmedia.findByPk(id);
            
            if(!socialmedia){
                return res.status(404).json({
                    success: false,
                    message: 'Social media not found'
                });
            }
            
            // Transform to include full URLs
            const platformData = socialmedia.toJSON();
            const platformWithUrls = {
                ...platformData,
                icon: platformData.icon ? `${BASE_URL}/uploads/socialmedia/${platformData.icon}` : null,
                platform_icon: platformData.platform_icon ? `${BASE_URL}/uploads/socialmedia/${platformData.platform_icon}` : null,
                guide_image: platformData.guide_image ? `${BASE_URL}/uploads/socialmedia/${platformData.guide_image}` : null
            };
            
            return res.status(200).json({
                success: true,
                message: 'Social media fetched successfully',
                data: platformWithUrls
            });
        }catch(err){
            console.error('getSocialmediaById error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch social media'
            });
        }
    },

    // Create a Socialmedia
    createSocialmedia: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { name, guide_description } = req.body;
            
            // Validation
            if(!name || name.trim() === ''){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Social media name is required'
                });
            }
            
            // Trim and normalize the name
            const normalizedName = name.trim();
            
            // Check if Socialmedia already exists (case-insensitive)
            const existingSocialmedia = await Socialmedia.findOne({
                where: sequelize.where(
                    sequelize.fn('LOWER', sequelize.col('name')),
                    sequelize.fn('LOWER', normalizedName)
                )
            });
            
            if(existingSocialmedia){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Social media already exists'
                });
            }
            
            if(!req.files?.icon){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Icon is required'
                });
            }
            
            if(!req.files?.platform_icon){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Platform icon is required'
                });
            }
            
            if(!req.files?.guide_image){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Guide image is required'
                });
            }
            
            // Get file paths from uploaded files
            const iconPath       = req.files?.icon ? req.files.icon[0].filename : null;
            const platformIconPath = req.files?.platform_icon ? req.files.platform_icon[0].filename : null;
            const guideImagePath = req.files?.guide_image ? req.files.guide_image[0].filename : null;
            
            const socialmedia    = await Socialmedia.create({
                name                : normalizedName,
                icon                : iconPath,
                platform_icon       : platformIconPath,
                guide_image         : guideImagePath,
                guide_description   : guide_description || null,
                status              : 1,
                created_by          : req.user?.id || null,
                updated_by          : null,
                created_at          : new Date(),
                updated_at          : new Date()
            }, { transaction });
            
            await transaction.commit();
            
            // Transform response to include full URLs
            const platformData = socialmedia.toJSON();
            const platformWithUrls = {
                ...platformData,
                icon: platformData.icon ? `${BASE_URL}/${platformData.icon}` : null,
                platform_icon: platformData.platform_icon ? `${BASE_URL}/${platformData.platform_icon}` : null,
                guide_image: platformData.guide_image ? `${BASE_URL}/${platformData.guide_image}` : null
            };
            
            return res.status(201).json({
                success: true,
                message: 'Social media created successfully',
                data: platformWithUrls
            });
        }catch(err){
            await transaction.rollback();
            console.error('createSocialmedia error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Update a Socialmedia
    updateSocialmedia: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { id } = req.params;
            const { name, guide_description, status } = req.body;
            
            const socialmedia = await Socialmedia.findByPk(id);
            
            if(!socialmedia){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Social media not found'
                });
            }
            
            const updateData = {
                updated_by: req.user?.id || null,
                updated_at: new Date()
            };
            
            // Check if new name is provided and validate
            if(name && name.trim() !== ''){
                const normalizedName = name.trim();
                
                // Only check if the name is actually changing
                if(normalizedName.toLowerCase() !== socialmedia.name.toLowerCase()){
                    const existingSocialmedia = await Socialmedia.findOne({
                        where: {
                            [Op.and]: [
                                sequelize.where(
                                    sequelize.fn('LOWER', sequelize.col('name')),
                                    sequelize.fn('LOWER', normalizedName)
                                ),
                                { id: { [Op.ne]: id } }
                            ]
                        }
                    });
                    
                    if(existingSocialmedia){
                        await transaction.rollback();
                        return res.status(400).json({
                            success: false,
                            message: 'Social media name already exists'
                        });
                    }
                }
                updateData.name = normalizedName;
            }
            
            // Update guide description if provided
            if(guide_description !== undefined){
                updateData.guide_description = guide_description;
            }
            
            // Update status if provided
            if(status !== undefined){
                updateData.status = status;
            }
            
            // Handle icon upload
            if(req.files?.icon){
                const oldIconPath = path.join(process.cwd(), 'Uploads', 'socialmedia', socialmedia.icon);
                if(fs.existsSync(oldIconPath)){
                    try{
                        fs.unlinkSync(oldIconPath);
                    }catch (error){
                        console.error('Error deleting old icon:', error);
                    }
                }
                updateData.icon = req.files.icon[0].filename;
            }
            if(req.files?.platform_icon){
                const oldPlatformIconPath = path.join(process.cwd(), 'Uploads', 'socialmedia', socialmedia.platform_icon);
                if(fs.existsSync(oldPlatformIconPath)){
                    try{
                        fs.unlinkSync(oldPlatformIconPath);
                    }catch (error){
                        console.error('Error deleting old icon:', error);
                    }
                }
                updateData.icon = req.files.icon[0].filename;
            }
            
            // Handle guide image upload
            if(req.files?.guide_image){
                const oldGuideImagePath = path.join(process.cwd(), 'Uploads', 'socialmedia', socialmedia.guide_image);
                if(fs.existsSync(oldGuideImagePath)){
                    try{
                        fs.unlinkSync(oldGuideImagePath);
                    }catch (error){
                        console.error('Error deleting old icon:', error);
                    }
                }
                updateData.guide_image = req.files.guide_image[0].filename;
            }
            
            await socialmedia.update(updateData, { transaction });
            await transaction.commit();
            
            const updatedSocialmedia = await Socialmedia.findByPk(id);
            const platformData       = updatedSocialmedia.toJSON();
            const platformWithUrls   = {
                ...platformData,
                icon: platformData.icon ? `${BASE_URL}/${platformData.icon}` : null,
                platform_icon: platformData.platform_icon ? `${BASE_URL}/${platformData.platform_icon}` : null,
                guide_image: platformData.guide_image ? `${BASE_URL}/${platformData.guide_image}` : null
            };
            
            return res.status(200).json({
                success: true,
                message: 'Social media updated successfully',
                data: platformWithUrls
            });
        }catch(err){
            await transaction.rollback();
            console.error('updateSocialmedia error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Delete a Socialmedia
    deleteSocialmedia: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { id } = req.params;
            const socialmedia = await Socialmedia.findByPk(id);
            
            if(!socialmedia){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Social media not found'
                });
            }
            
            // Soft delete - just update status to 0
            await socialmedia.update({
                status: 0,
                updated_by: req.user?.id || null,
                updated_at: new Date()
            }, { transaction });
            
            await transaction.commit();
            
            return res.status(200).json({
                success: true,
                message: 'Social media deleted successfully'
            });
        }catch(err){
            await transaction.rollback();
            console.error('deleteSocialmedia error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to delete social media'
            });
        }
    }
};

module.exports = socialmediaController;