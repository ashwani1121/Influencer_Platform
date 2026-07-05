const { body, validationResult } = require('express-validator');

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if(!errors.isEmpty()){
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// Validate mobile number and country code for OTP
const validateMobileOtp = [
    body('country_code')
        .trim()
        .notEmpty().withMessage('Country code is required')
        .matches(/^\+\d{1,4}$/).withMessage('Invalid country code format (e.g., +91, +1)'),
    body('mobile')
        .trim()
        .notEmpty().withMessage('Mobile number is required')
        .matches(/^[6-9]\d{9}$/).withMessage('Invalid mobile number format'),
    handleValidationErrors
];

// Validate OTP verification
const validateOtpVerification = [
    body('country_code')
        .trim()
        .notEmpty().withMessage('Country code is required')
        .matches(/^\+\d{1,4}$/).withMessage('Invalid country code format (e.g., +91, +1)'),
    body('mobile')
        .trim()
        .notEmpty().withMessage('Mobile number is required')
        .matches(/^[6-9]\d{9}$/).withMessage('Invalid mobile number format'),
    body('otp')
        .trim()
        .notEmpty().withMessage('OTP is required')
        .matches(/^\d{4}$/).withMessage('OTP must be 4 digits'),
    handleValidationErrors
];

// Validate influencer registration
const validateInfluencerRegistration = [
    body('country_code')
        .trim()
        .notEmpty().withMessage('Country code is required')
        .matches(/^\+\d{1,4}$/).withMessage('Invalid country code format (e.g., +91, +1)'),
    body('mobile')
        .trim()
        .notEmpty().withMessage('Mobile number is required')
        .matches(/^[6-9]\d{9}$/).withMessage('Invalid mobile number format'),
    body('name')
        .trim()
        .notEmpty().withMessage('Name is required')
        .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Invalid email format')
        .normalizeEmail(),
    body('gender')
        .optional()
        .trim()
        .isIn(['male', 'female', 'other', 'prefer_not_to_say']).withMessage('Invalid gender value'),
    body('user_preference')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('User preference must not exceed 500 characters'),
    handleValidationErrors
];

// Validate campaign creation
const validateCampaignCreate = [
    body('title')
        .trim()
        .notEmpty().withMessage('Campaign title is required')
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    
    body('organization_name')
        .trim()
        .notEmpty().withMessage('Organization name is required')
        .isLength({ min: 2, max: 200 }).withMessage('Organization name must be between 2 and 200 characters'),
    
    // NEW: Validate social_media_platforms array
    body('social_media_platforms')
        .notEmpty().withMessage('Social media platforms are required')
        .custom((value) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                if (!Array.isArray(parsed) || parsed.length === 0) {
                    throw new Error('At least one social media platform is required');
                }
                // Validate each platform ID is a valid number
                parsed.forEach((platformId, index) => {
                    const id = typeof platformId === 'string' ? parseInt(platformId) : platformId;
                    if (!Number.isInteger(id) || id < 1) {
                        throw new Error(`Invalid platform ID at index ${index}`);
                    }
                });
                return true;
            } catch (error) {
                throw new Error('Invalid social media platforms format: ' + error.message);
            }
        }),
    
    body('content_type')
        .notEmpty().withMessage('Content type is required')
        .isIn(['reel', 'video']).withMessage('Invalid content type'),
    
    body('timeline_start')
        .notEmpty().withMessage('Timeline start date is required')
        .isDate().withMessage('Invalid start date format (YYYY-MM-DD)'),
    
    body('timeline_end')
        .notEmpty().withMessage('Timeline end date is required')
        .isDate().withMessage('Invalid end date format (YYYY-MM-DD)')
        .custom((value, { req }) => {
            if (new Date(value) < new Date(req.body.timeline_start)) {
                throw new Error('End date must be after start date');
            }
            return true;
        }),
    
    body('deadline')
        .notEmpty().withMessage('Deadline is required')
        .isDate().withMessage('Invalid deadline format (YYYY-MM-DD)')
        .custom((value, { req }) => {
            if (new Date(value) > new Date(req.body.timeline_end)) {
                throw new Error('Deadline must be before or on end date');
            }
            return true;
        }),
    
    // NEW: Validate languages array
    body('languages')
        .notEmpty().withMessage('Languages are required')
        .custom((value) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                if (!Array.isArray(parsed) || parsed.length === 0) {
                    throw new Error('At least one language is required');
                }
                // Validate each language ID is a valid number
                parsed.forEach((languageId, index) => {
                    const id = typeof languageId === 'string' ? parseInt(languageId) : languageId;
                    if (!Number.isInteger(id) || id < 1) {
                        throw new Error(`Invalid language ID at index ${index}`);
                    }
                });
                return true;
            } catch (error) {
                throw new Error('Invalid languages format: ' + error.message);
            }
        }),
    
    // NEW: Validate pricing_tiers object with platform-language combinations
    body('pricing_tiers')
        .notEmpty().withMessage('Pricing tiers are required')
        .custom((value, { req }) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                
                // Check if object
                if (typeof parsed !== 'object' || Array.isArray(parsed)) {
                    throw new Error('Pricing tiers must be an object');
                }
                
                // Check if has at least one key
                if (Object.keys(parsed).length === 0) {
                    throw new Error('Pricing tiers cannot be empty');
                }
                
                // Get platforms and languages for validation
                const platforms = typeof req.body.social_media_platforms === 'string' 
                    ? JSON.parse(req.body.social_media_platforms) 
                    : req.body.social_media_platforms;
                const languages = typeof req.body.languages === 'string' 
                    ? JSON.parse(req.body.languages) 
                    : req.body.languages;
                
                // Validate structure of each composite key
                Object.keys(parsed).forEach(compositeKey => {
                    // Should match pattern: platformId_languageId
                    if (!/^\d+_\d+$/.test(compositeKey)) {
                        throw new Error(`Invalid composite key format: ${compositeKey}. Expected format: platformId_languageId`);
                    }
                    
                    // Extract platformId and languageId from composite key
                    const [platformId, languageId] = compositeKey.split('_');
                    
                    // Verify platform exists in selected platforms
                    if (platforms && !platforms.includes(platformId) && !platforms.includes(parseInt(platformId))) {
                        throw new Error(`Platform ${platformId} in pricing tiers is not in selected platforms`);
                    }
                    
                    // Verify language exists in selected languages
                    if (languages && !languages.includes(languageId) && !languages.includes(parseInt(languageId))) {
                        throw new Error(`Language ${languageId} in pricing tiers is not in selected languages`);
                    }
                    
                    // Each value should be an array of tiers
                    if (!Array.isArray(parsed[compositeKey]) || parsed[compositeKey].length === 0) {
                        throw new Error(`Pricing tiers for ${compositeKey} must be a non-empty array`);
                    }
                    
                    // Validate each tier
                    parsed[compositeKey].forEach((tier, index) => {
                        if (!tier.views || tier.payment === undefined || tier.payment === null) {
                            throw new Error(`Tier ${index + 1} for ${compositeKey} is missing views or payment`);
                        }
                        if (parseFloat(tier.views) < 0 || parseFloat(tier.payment) < 0) {
                            throw new Error(`Tier ${index + 1} for ${compositeKey} values must be positive numbers`);
                        }
                    });
                });
                
                return true;
            } catch (error) {
                throw new Error('Invalid pricing tiers format: ' + error.message);
            }
        }),
    
    body('overview')
        .trim()
        .notEmpty().withMessage('Campaign overview is required')
        .isLength({ min: 50 }).withMessage('Overview must be at least 50 characters'),
    
    body('deliverables')
        .optional()
        .custom((value) => {
            if (value) {
                try {
                    const deliverables = typeof value === 'string' ? JSON.parse(value) : value;
                    if (!Array.isArray(deliverables)) {
                        throw new Error('Deliverables must be an array');
                    }
                    return true;
                } catch (error) {
                    throw new Error('Invalid deliverables format: ' + error.message);
                }
            }
            return true;
        }),
    
    body('guidelines')
        .optional()
        .custom((value) => {
            if (value) {
                try {
                    const guidelines = typeof value === 'string' ? JSON.parse(value) : value;
                    if (!Array.isArray(guidelines)) {
                        throw new Error('Guidelines must be an array');
                    }
                    
                    guidelines.forEach((guideline, index) => {
                        if (!guideline.label || !guideline.value) {
                            throw new Error(`Guideline ${index + 1} must have label and value`);
                        }
                    });
                    
                    return true;
                } catch (error) {
                    throw new Error('Invalid guidelines format: ' + error.message);
                }
            }
            return true;
        }),
    
    body('content_category_id')
        .optional()
        .isInt({ min: 1 }).withMessage('Invalid content category ID'),
    
    body('budget')
        .optional()
        .isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
    
    body('max_influencers')
        .optional()
        .isInt({ min: 1 }).withMessage('Max influencers must be a positive integer'),
    
    body('campaign_status')
        .optional()
        .isIn(['draft', 'active', 'paused', 'completed', 'cancelled']).withMessage('Invalid campaign status'),
    
    handleValidationErrors
];

// Validate campaign update (all fields optional)
const validateCampaignUpdate = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    
    body('organization_name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 200 }).withMessage('Organization name must be between 2 and 200 characters'),
    
    // NEW: Validate social_media_platforms array (optional for update)
    body('social_media_platforms')
        .optional()
        .custom((value) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                if (!Array.isArray(parsed) || parsed.length === 0) {
                    throw new Error('At least one social media platform is required');
                }
                parsed.forEach((platformId, index) => {
                    const id = typeof platformId === 'string' ? parseInt(platformId) : platformId;
                    if (!Number.isInteger(id) || id < 1) {
                        throw new Error(`Invalid platform ID at index ${index}`);
                    }
                });
                return true;
            } catch (error) {
                throw new Error('Invalid social media platforms format: ' + error.message);
            }
        }),
    
    body('content_type')
        .optional()
        .isIn(['reel', 'video']).withMessage('Invalid content type'),
    
    body('timeline_start')
        .optional()
        .isDate().withMessage('Invalid start date format (YYYY-MM-DD)'),
    
    body('timeline_end')
        .optional()
        .isDate().withMessage('Invalid end date format (YYYY-MM-DD)'),
    
    body('deadline')
        .optional()
        .isDate().withMessage('Invalid deadline format (YYYY-MM-DD)'),
    
    // NEW: Validate languages array (optional for update)
    body('languages')
        .optional()
        .custom((value) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                if (!Array.isArray(parsed) || parsed.length === 0) {
                    throw new Error('At least one language is required');
                }
                parsed.forEach((languageId, index) => {
                    const id = typeof languageId === 'string' ? parseInt(languageId) : languageId;
                    if (!Number.isInteger(id) || id < 1) {
                        throw new Error(`Invalid language ID at index ${index}`);
                    }
                });
                return true;
            } catch (error) {
                throw new Error('Invalid languages format: ' + error.message);
            }
        }),
    
    // NEW: Validate pricing_tiers object (optional for update)
    body('pricing_tiers')
        .optional()
        .custom((value, { req }) => {
            try {
                const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                
                if (typeof parsed !== 'object' || Array.isArray(parsed)) {
                    throw new Error('Pricing tiers must be an object');
                }
                
                if (Object.keys(parsed).length === 0) {
                    throw new Error('Pricing tiers cannot be empty');
                }
                
                // Get platforms and languages if provided
                const platforms = req.body.social_media_platforms 
                    ? (typeof req.body.social_media_platforms === 'string' 
                        ? JSON.parse(req.body.social_media_platforms) 
                        : req.body.social_media_platforms)
                    : null;
                const languages = req.body.languages 
                    ? (typeof req.body.languages === 'string' 
                        ? JSON.parse(req.body.languages) 
                        : req.body.languages)
                    : null;
                
                Object.keys(parsed).forEach(compositeKey => {
                    if (!/^\d+_\d+$/.test(compositeKey)) {
                        throw new Error(`Invalid composite key format: ${compositeKey}. Expected format: platformId_languageId`);
                    }
                    
                    const [platformId, languageId] = compositeKey.split('_');
                    
                    // Only validate against platforms/languages if they were provided in the update
                    if (platforms && !platforms.includes(platformId) && !platforms.includes(parseInt(platformId))) {
                        throw new Error(`Platform ${platformId} in pricing tiers is not in selected platforms`);
                    }
                    
                    if (languages && !languages.includes(languageId) && !languages.includes(parseInt(languageId))) {
                        throw new Error(`Language ${languageId} in pricing tiers is not in selected languages`);
                    }
                    
                    if (!Array.isArray(parsed[compositeKey]) || parsed[compositeKey].length === 0) {
                        throw new Error(`Pricing tiers for ${compositeKey} must be a non-empty array`);
                    }
                    
                    parsed[compositeKey].forEach((tier, index) => {
                        if (!tier.views || tier.payment === undefined || tier.payment === null) {
                            throw new Error(`Tier ${index + 1} for ${compositeKey} is missing views or payment`);
                        }
                        if (parseFloat(tier.views) < 0 || parseFloat(tier.payment) < 0) {
                            throw new Error(`Tier ${index + 1} for ${compositeKey} values must be positive numbers`);
                        }
                    });
                });
                
                return true;
            } catch (error) {
                throw new Error('Invalid pricing tiers format: ' + error.message);
            }
        }),
    
    body('overview')
        .optional()
        .trim()
        .isLength({ min: 50 }).withMessage('Overview must be at least 50 characters'),
    
    body('budget')
        .optional()
        .isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
    
    body('max_influencers')
        .optional()
        .isInt({ min: 1 }).withMessage('Max influencers must be a positive integer'),
    
    body('campaign_status')
        .optional()
        .isIn(['draft', 'active', 'paused', 'completed', 'cancelled']).withMessage('Invalid campaign status'),
    
    handleValidationErrors
];

module.exports = {
    validateMobileOtp,
    validateOtpVerification,
    validateInfluencerRegistration,
    validateCampaignCreate,
    validateCampaignUpdate
};