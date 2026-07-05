const express                                 = require('express');
const router                                  = express.Router();
const { uploadMiddleware, handleMulterError } = require('../middleware/upload');
const campaignController                      = require('../controllers/campaignController');
const authMiddleware                          = require('../middleware/auth');
const { 
    validateCampaignCreate,
    validateCampaignUpdate,
} = require('../middleware/validators');

// Get available campaigns 
router.get('/available',authMiddleware,campaignController.getAvailableCampaigns);

// Get best campaigns for you 
router.get('/best-for-you',authMiddleware,campaignController.getBestCampaignsForYou);

// Apply to campaign 
router.post('/:id/apply', authMiddleware, campaignController.applyCampaign);

// Get my campaigns (campaigns user has applied to)
router.get('/my-campaigns', authMiddleware, campaignController.getMyCampaigns);

// Create campaign with file uploads
router.post( '/',authMiddleware,
    uploadMiddleware.campaigns.fields([
        { name: 'pdf_files', maxCount: 5 },
        { name: 'video_files', maxCount: 5 },
        { name: 'image_files', maxCount: 10 }
    ]),
    handleMulterError,
    validateCampaignCreate,
    campaignController.createCampaign
);

// Update campaign with file uploads
router.put('/:id',authMiddleware,
    uploadMiddleware.campaigns.fields([
        { name: 'pdf_files', maxCount: 5 },
        { name: 'video_files', maxCount: 5 },
        { name: 'image_files', maxCount: 10 }
    ]),
    handleMulterError,
    validateCampaignUpdate,
    campaignController.updateCampaign
);

// Get all campaigns (admin view)
router.get('/',authMiddleware,campaignController.getCampaigns);

// Get campaign by ID
router.get('/:id',authMiddleware,campaignController.getCampaignById);

// Delete campaign
router.delete('/:id',authMiddleware,campaignController.deleteCampaign);

module.exports = router;