const axios                 = require('axios');
const crypto                = require('crypto');
const META_GRAPH_VERSION    = 'v19.0';
const META_BASE_URL         = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
const ENCRYPTION_KEY        = process.env.ENCRYPTION_KEY || crypto.randomBytes(32);
const ENCRYPTION_IV_LENGTH  = 16;
module.exports              = {

    // 1. Exchange code → access token
    exchangeCodeForToken: async (code) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/oauth/access_token`, {
                params: {
                    client_id: process.env.META_APP_ID,
                    client_secret: process.env.META_APP_SECRET,
                    redirect_uri: process.env.META_REDIRECT_URI,
                    code
                }
            });
            return response.data.access_token;
        }catch(error){
            throw new Error(`Token exchange failed: ${error.response?.data?.error?.message || error.message}`);
        }
    },

    // 2. Get long-lived access token
    getLongLivedToken: async (shortLivedToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/oauth/access_token`, {
                params: {
                    grant_type: 'fb_exchange_token',
                    client_id: process.env.META_APP_ID,
                    client_secret: process.env.META_APP_SECRET,
                    fb_exchange_token: shortLivedToken
                }
            });
            const expiresIn = response.data.expires_in || (60 * 24 * 60 * 60);
            return{
                access_token: response.data.access_token,
                expires_in: expiresIn
            };
        }catch(error){
            throw new Error(`Long-lived token exchange failed: ${error.response?.data?.error?.message || error.message}`);
        }
    },

    // 3. Get Facebook Pages
    getFacebookPages: async (accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/me/accounts`, {
                params: { 
                    access_token: accessToken,
                    fields: 'id,name,access_token,followers_count,fan_count'
                }
            });
            return response.data.data;
        }catch(error){
            throw new Error(`Failed to fetch Facebook pages: ${error.response?.data?.error?.message || error.message}`);
        }
    },

    // 4. Get Instagram Business Account ID and details
    getInstagramBusinessAccount: async (pageId, accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${pageId}`, {
                params: {
                    fields: 'instagram_business_account{id,username,name,followers_count,follows_count,media_count,profile_picture_url,biography,website}',
                    access_token: accessToken
                }
            });
            return response.data.instagram_business_account;
        }catch(error){
            throw new Error(`Failed to fetch Instagram account: ${error.response?.data?.error?.message || error.message}`);
        }
    },

    // 5. Verify Instagram account is still valid
    verifyInstagramAccount: async (instagramId, accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${instagramId}`, {
                params: {
                    fields: 'id,username',
                    access_token: accessToken
                }
            });
            return response.data;
        }catch(error){
            return null;
        }
    },

    // 6. Get Instagram Account Insights (for 30 days)
    getInstagramInsights: async (instagramId, accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${instagramId}/insights`, {
                params: {
                    metric: 'impressions,reach,profile_views,follower_count',
                    period: 'day',
                    access_token: accessToken
                }
            });
            return response.data.data;
        }catch(error){
            console.error('Instagram insights error:', error.response?.data);
            return [];
        }
    },

    // 7. Get Instagram Media (Recent Posts)
    getInstagramMedia: async (instagramId, accessToken, limit = 25) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${instagramId}/media`, {
                params: {
                    fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
                    limit: limit,
                    access_token: accessToken
                }
            });
            return response.data.data || [];
        }catch(error){
            console.error('Instagram media error:', error.response?.data);
            return [];
        }
    },

    // 8. Get Instagram Media Insights (for specific post)
    getInstagramMediaInsights: async (mediaId, accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${mediaId}/insights`, {
                params: {
                    metric: 'impressions,reach,engagement,saved,likes,comments,shares',
                    access_token: accessToken
                }
            });
            return response.data.data;
        }catch(error){
            console.error('Media insights error:', error.response?.data);
            return [];
        }
    },

    // 9. Get Facebook Page Insights
    getFacebookPageInsights: async (pageId, accessToken) => {
        try{
            // Get page insights for last 30 days
            const since    = Math.floor(Date.now() / 1000) - (30 * 24 * 60 * 60); // 30 days ago
            const until    = Math.floor(Date.now() / 1000);
            const response = await axios.get(`${META_BASE_URL}/${pageId}/insights`, {
                params: {
                    metric: 'page_impressions,page_post_engagements,page_views_total,page_fans',
                    period: 'day',
                    since: since,
                    until: until,
                    access_token: accessToken
                }
            });
            return response.data.data;
        }catch(error){
            console.error('Facebook page insights error:', error.response?.data);
            return [];
        }
    },

    // 10. Get Facebook Page Posts
    getFacebookPosts: async (pageId, accessToken, limit = 25) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${pageId}/posts`, {
                params: {
                    fields: 'id,message,created_time,permalink_url,shares,reactions.summary(true),comments.summary(true)',
                    limit: limit,
                    access_token: accessToken
                }
            });
            return response.data.data || [];
        }catch(error){
            console.error('Facebook posts error:', error.response?.data);
            return [];
        }
    },

    // 11. Get Facebook Post Insights
    getFacebookPostInsights: async (postId, accessToken) => {
        try{
            const response = await axios.get(`${META_BASE_URL}/${postId}/insights`, {
                params: {
                    metric: 'post_impressions,post_engaged_users,post_clicks,post_reactions_by_type_total',
                    access_token: accessToken
                }
            });
            return response.data.data;
        }catch(error){
            console.error('Facebook post insights error:', error.response?.data);
            return [];
        }
    },

    // 12. Get Complete Instagram Analytics
    getCompleteInstagramAnalytics: async (instagramId, accessToken) => {
        try{
            // Get account info
            const accountInfo = await axios.get(`${META_BASE_URL}/${instagramId}`, {
                params: {
                    fields: 'id,username,followers_count,follows_count,media_count,profile_picture_url',
                    access_token: accessToken
                }
            });
            // Get insights
            const insights = await module.exports.getInstagramInsights(instagramId, accessToken);
            // Get recent media
            const media = await module.exports.getInstagramMedia(instagramId, accessToken, 10);
            // Get insights for each media
            const mediaWithInsights = await Promise.all(
                media.map(async (item) => {
                    const mediaInsights = await module.exports.getInstagramMediaInsights(item.id, accessToken);
                    return {
                        ...item,
                        insights: mediaInsights
                    };
                })
            );
            return {
                account: accountInfo.data,
                insights: insights,
                recentMedia: mediaWithInsights
            };
        }catch(error){
            console.error('Complete Instagram analytics error:', error.response?.data);
            throw new Error('Failed to fetch Instagram analytics');
        }
    },

    // 13. Get Complete Facebook Analytics
    getCompleteFacebookAnalytics: async (pageId, accessToken) => {
        try{
            // Get page info
            const pageInfo = await axios.get(`${META_BASE_URL}/${pageId}`, {
                params: {
                    fields: 'id,name,followers_count,fan_count,about,category,cover,picture',
                    access_token: accessToken
                }
            });
            // Get insights
            const insights = await module.exports.getFacebookPageInsights(pageId, accessToken);
            // Get recent posts
            const posts = await module.exports.getFacebookPosts(pageId, accessToken, 10);
            // Get insights for each post
            const postsWithInsights = await Promise.all(
                posts.map(async (post) => {
                    const postInsights = await module.exports.getFacebookPostInsights(post.id, accessToken);
                    return {
                        ...post,
                        insights: postInsights
                    };
                })
            );
            return {
                page: pageInfo.data,
                insights: insights,
                recentPosts: postsWithInsights
            };
        }catch(error){
            console.error('Complete Facebook analytics error:', error.response?.data);
            throw new Error('Failed to fetch Facebook analytics');
        }
    },

    // Encryption utilities
    encryptToken: (token) => {
        const iv      = crypto.randomBytes(ENCRYPTION_IV_LENGTH);
        const cipher  = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
        let encrypted = cipher.update(token, 'utf8', 'hex');
        encrypted    += cipher.final('hex');
        return iv.toString('hex') + ':' + encrypted;
    },

    decryptToken: (encryptedToken) => {
        try{
            const parts     = encryptedToken.split(':');
            const iv        = Buffer.from(parts[0], 'hex');
            const encrypted = parts[1];
            const decipher  = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
            let decrypted   = decipher.update(encrypted, 'hex', 'utf8');
            decrypted       += decipher.final('utf8');
            return decrypted;
        }catch(error){
            throw new Error('Token decryption failed');
        }
    }
};