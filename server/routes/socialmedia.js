const express               = require('express');
const router                = express.Router();
const socialmediaController = require('../controllers/socialmediaController');
const authMiddleware        = require("../middleware/auth");
const { uploadMiddleware, handleMulterError } = require('../middleware/upload');

// ============================================
// INSTAGRAM ROUTES
// ============================================

// Initiate Instagram OAuth
router.get('/instagram/connect', authMiddleware, socialmediaController.initiateInstagramAuth);

// Get Instagram Analytics (followers, insights, etc.)
router.get('/instagram/analytics', authMiddleware, socialmediaController.getInstagramAnalytics);

// Get Instagram Posts/Media
router.get('/instagram/posts', authMiddleware, socialmediaController.getInstagramPosts);

// Refresh Instagram Metrics
router.post('/instagram/refresh', authMiddleware, socialmediaController.refreshInstagramMetrics);

// Disconnect Instagram
router.delete('/instagram/disconnect', authMiddleware, socialmediaController.removeConnection);

// ============================================
// FACEBOOK ROUTES
// ============================================

// Initiate Facebook OAuth
router.get('/facebook/connect', authMiddleware, socialmediaController.initiateFacebookAuth);

// Get Facebook Analytics (page insights, etc.)
router.get('/facebook/analytics', authMiddleware, socialmediaController.getFacebookAnalytics);

// Get Facebook Posts
router.get('/facebook/posts', authMiddleware, socialmediaController.getFacebookPagePosts);

// Disconnect / Unlink
router.delete('/disconnect', authMiddleware, socialmediaController.removeConnection);

// ============================================
// UNIFIED ROUTES
// ============================================

// Unified OAuth Callback for both Instagram and Facebook
router.get('/callback', socialmediaController.unifiedCallback);

// Get user's connected social media accounts
router.get('/accounts', authMiddleware, socialmediaController.getUserSocialAccounts);

// ============================================
// ADMIN ROUTES - Social Media Platform Management
// ============================================

// Fetch all Socialmedia platforms
router.get('/', socialmediaController.getSocialmedia);

// Get socialmedia platform by ID
router.get('/:id', socialmediaController.getSocialmediaById);

// Create a socialmedia platform
router.post(
    '/', 
    uploadMiddleware.socialmedia.fields([
        { name: 'icon', maxCount: 1 },
        { name: 'guide_image', maxCount: 1 }
    ]),
    handleMulterError,
    socialmediaController.createSocialmedia
);

// Update a socialmedia platform
router.put(
    '/:id', 
    uploadMiddleware.socialmedia.fields([
        { name: 'icon', maxCount: 1 },
        { name: 'guide_image', maxCount: 1 }
    ]),
    handleMulterError,
    socialmediaController.updateSocialmedia
);

// Delete a socialmedia platform
router.delete('/:id', socialmediaController.deleteSocialmedia);

module.exports = router;