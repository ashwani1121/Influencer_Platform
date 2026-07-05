const express          = require("express");
const router           = express.Router();
const actionController = require("../controllers/actionController");
const authMiddleware   = require("../middleware/auth");
const { 
    validateInfluencerRegistration,
} = require("../middleware/validators");
const { uploadMiddleware } = require("../middleware/upload");

// INFLUENCER REGISTRATION
router.post("/influencer-registration", validateInfluencerRegistration, actionController.influencerRegistration);

// GET PROFILE STATUS
router.get("/profile-status", authMiddleware, actionController.getProfileStatus);

router.post("/upload-profile", authMiddleware,uploadMiddleware.profile.single("profile"), actionController.UpdateProfileImage);

// VALIDATE SOCIAL MEDIA
router.post("/validate-social-media", authMiddleware, actionController.validateSocialMedia);

// LOGOUT 
router.post("/logout", authMiddleware, actionController.logoutInfluencer);

module.exports = router;