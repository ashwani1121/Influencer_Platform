const express                                 = require('express');
const router                                  = express.Router();
const campaignAppController                   = require('../controllers/campaignAppController');
const authMiddleware                          = require('../middleware/auth');

// Get all campaigns with application counts
router.get(
    '/campaigns-with-applications',
    authMiddleware,
    campaignAppController.getCampaignsWithApplications
);

// Get campaign applications with influencer details
router.get(
    '/:campaignId/applications',
    authMiddleware,
    campaignAppController.getCampaignApplications
);

module.exports = router;