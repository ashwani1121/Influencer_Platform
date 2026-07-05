const { sequelize, Sequelize, Op, BankDetails, Wallet } = require('../models');
const User = require('../models/userModel');
const UserRole = require('../models/userRoleModel');
const Role = require('../models/roleModel');
const ContentCategory = require('../models/contentCatModel');
const SocialMedia = require('../models/socialmediaModel');
const SocialMediaAccount = require('../models/socialMediaAccountModel');
const InfluencerDetails = require('../models/influencerDetailsModel');
const Language = require('../models/languageModel');
const authController = require('./authController');
const referralService = require("../services/referralService");
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const actionController = {

    // Influencer Registration 
    influencerRegistration: async (req, res) => {
        const transaction = await sequelize.transaction();
        try {
            const {
                country_code,
                mobile,
                name,
                email,
                gender,
                content_preferences,
                refferal_code
            } = req.body;
            // Validate required fields
            if (!country_code || !mobile || !name || !email) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields',
                    required: ['country_code', 'mobile', 'name', 'email']
                });
            }
            // Get influencer role first
            const influencerRole = await Role.findOne({
                where: { role_name: 'influencer' }
            });
            if (!influencerRole) {
                await transaction.rollback();
                return res.status(500).json({
                    success: false,
                    message: 'Influencer role not found in system'
                });
            }
            // Check if email already exists for influencer role
            const existingEmailInfluencer = await User.findOne({
                where: { email: email.toLowerCase().trim() },
                include: [{
                    model: Role,
                    as: 'roles',
                    where: { id: influencerRole.id },
                    through: {
                        attributes: [],
                        where: { status: 1 }
                    }
                }]
            });
            if (existingEmailInfluencer) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already registered as influencer',
                    field: 'email'
                });
            }
            // Check if mobile number already exists for influencer role
            const existingMobileInfluencer = await User.findOne({
                where: {
                    country_code: country_code.trim(),
                    mobile: mobile.trim()
                },
                include: [{
                    model: Role,
                    as: 'roles',
                    where: { id: influencerRole.id },
                    through: {
                        attributes: [],
                        where: { status: 1 }
                    }
                }]
            });
            if (existingMobileInfluencer) {
                return res.status(400).json({
                    success: false,
                    message: 'Mobile number already registered as influencer',
                    field: 'mobile'
                });
            }
            // Validate content preferences if provided
            let validatedPreferences = null;
            if (content_preferences && Array.isArray(content_preferences) && content_preferences.length > 0) {
                const categories = await ContentCategory.findAll({
                    where: {
                        id: { [Op.in]: content_preferences },
                        status: 1
                    }
                });
                if (categories.length !== content_preferences.length) {
                    return res.status(400).json({
                        success: false,
                        message: 'Some selected content categories are invalid or inactive',
                        field: 'content_preferences'
                    });
                }
                validatedPreferences = content_preferences;
            }

            let referrerId = null;
            if (refferal_code && refferal_code.trim() !== "") {

                const referrer = await User.findOne({
                    where: { referral_code: refferal_code.trim() },
                    transaction
                });

                if (!referrer) {
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: "Invalid referral code"
                    });
                }

                referrerId = referrer.id;
            }

            // Create new user
            const newUser = await User.create({
                country_code: country_code.trim(),
                mobile: mobile.trim(),
                name: name.trim(),
                email: email.toLowerCase().trim(),
                gender: gender || null,
                referrer_id: referrerId,
                status: 1,
                created_at: new Date(),
                updated_at: new Date()
            }, { transaction });

            const myCode = "REF" + newUser.id;
            await newUser.update({
                referral_code: myCode
            }, { transaction });

            // Assign influencer role to user
            await UserRole.create({
                user_id: newUser.id,
                role_id: influencerRole.id,
                status: 1,
                created_at: new Date(),
                updated_at: new Date()
            }, { transaction });
            // Create influencer details record 
            await InfluencerDetails.create({
                user_id: newUser.id,
                language_id: null,
                content_preferences: validatedPreferences,
                profile_completed: 0,
                created_by: newUser.id,
                created_at: new Date(),
                updated_at: new Date(),
                status: 1
            }, { transaction });

            await Wallet.create({
                user_id: newUser.id,
                balance: 0,
                currency: "INR",
                status: 1,
                created_at: new Date(),
                updated_at: new Date()
            }, { transaction });

            if (referrerId) {
                await referralService.applyReferral({
                    referrerId,
                    newUserId: newUser.id,
                    transaction
                });
            }
            // Generate tokens for the new user
            const payload = {
                userId: newUser.id,
                email: newUser.email,
                mobile: newUser.mobile,
                role: 'influencer',
            };
            const authController = require('./authController');
            const accessToken = authController.generateAccessToken(payload);
            const refreshToken = authController.generateRefreshToken();
            await authController.storeRefreshToken(newUser.id, refreshToken, transaction);
            await transaction.commit();
            return res.status(201).json({
                success: true,
                message: 'Influencer registered successfully',
                accessToken,
                refreshToken,
                data: {
                    user: {
                        id: newUser.id,
                        name: newUser.name,
                        email: newUser.email,
                        mobile: newUser.mobile,
                        country_code: newUser.country_code,
                        profile: newUser.profile ? `${BASE_URL}/uploads/profile/${newUser.profile}` : null,
                        role_id: influencerRole.id,
                        role_name: 'influencer',
                        content_preferences: validatedPreferences,
                        profile_completed: 0
                    }
                }
            });
        } catch (error) {
            await transaction.rollback();
            console.error('Influencer Registration error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to register influencer',
                error: error.message
            });
        }
    },

    // Get Profile Status
    getProfileStatus: async (req, res) => {
        try {
            const userId = req.user.userId;

            const user = await User.findOne({
                where: { id: userId },
                attributes: {
                    exclude: ['id', 'password', 'gender', 'remember_token', 'updated_at']
                },
                include: [
                    {
                        model: InfluencerDetails,
                        as: "influencerDetails",
                        attributes: ['profile_completed', 'language_id'],
                        required: false
                    },
                    {
                        model: BankDetails,
                        as: "bankDetails",
                        attributes: [
                            'id',
                            'account_holder',
                            'account_number',
                            'ifsc_code',
                            'upi_id'
                        ],
                        required: false
                    },
                    {
                        model: Wallet,
                        as: "wallet",
                        attributes: ["balance", "currency", "status"],
                        required: false
                    }
                ]
            });

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            return res.status(200).json({
                success: true,
                data: {
                    user,

                    profile_completed:
                        user.influencerDetails?.profile_completed || 0,

                    language_selected:
                        !!user.influencerDetails?.language_id,

                    bank_added:
                        user.bankDetails ? 1 : 0,

                    bank_details:
                        user.bankDetails || null
                }
            });

        } catch (error) {
            console.error('Get profile status error:', error);

            return res.status(500).json({
                success: false,
                message: 'Failed to fetch profile status',
                error: error.message
            });
        }
    },
    // Validate Social Media and Save Language
    validateSocialMedia: async (req, res) => {
        const transaction = await sequelize.transaction();
        try {

            const userId = req.user.userId;
            const { language_id } = req.body;
            // Validate language_id is provided
            if (!language_id) {
                return res.status(400).json({
                    success: false,
                    message: 'Language selection is required'
                });
            }
            // Validate language exists and is active
            const language = await Language.findOne({
                where: { id: language_id, status: 1 }
            });
            if (!language) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid or inactive language selected'
                });
            }
            // Check if user has at least one verified social media account
            const verifiedAccounts = await SocialMediaAccount.findAll({
                where: {
                    user_id: userId,
                    is_verified: 1,
                    status: 1
                },
                include: [{
                    model: SocialMedia,
                    as: 'platform',
                    attributes: ['id', 'name', 'icon']
                }]
            });
            if (!verifiedAccounts || verifiedAccounts.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Please connect and verify at least one social media account to continue.'
                });
            }
            // Update influencer details with language and mark profile as complete
            const [updated] = await InfluencerDetails.update({
                language_id: language_id,
                profile_completed: 1,
                updated_by: userId,
                updated_at: new Date()
            }, {
                where: { user_id: userId },
                transaction
            });
            if (updated === 0) {
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Influencer details not found'
                });
            }
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Profile completed successfully',
                data: {
                    verified_count: verifiedAccounts.length,
                    profile_completed: true,
                    language: {
                        id: language_id,
                        name: language.language_name
                    },
                    platforms: verifiedAccounts.map(account => ({
                        platform_name: account.platform?.name,
                        username: account.platform_username,
                        verified_at: account.verified_at
                    }))
                }
            });
        } catch (error) {
            await transaction.rollback();
            console.error('Validate social media error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to validate social media accounts',
                error: error.message
            });
        }
    },

    // Profile Image Upload
    UpdateProfileImage: async (req, res) => {
        try {
            const userId = req.user.userId;

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "No file uploaded"
                });
            }

            const newFilename = req.file.filename;
            const uploadPath = path.join(process.cwd(), "uploads/profile");

            // 🔹 get current user to know old image
            const user = await User.findByPk(userId);

            if (!user) {
                // delete uploaded file if user not found
                fs.unlinkSync(path.join(uploadPath, newFilename));

                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            const oldImage = user.profile;

            try {
                // 🔹 update DB with new filename
                await User.update(
                    { profile: newFilename },
                    { where: { id: userId } }
                );

                // 🔹 delete old image AFTER successful DB update
                if (oldImage) {
                    const oldPath = path.join(uploadPath, oldImage);
                    if (fs.existsSync(oldPath)) {
                        fs.unlinkSync(oldPath);
                    }
                }

                return res.status(200).json({
                    success: true,
                    message: "Profile image updated",
                    data: { profile: newFilename }
                });

            } catch (dbError) {
                // 🔴 DB failed → delete newly uploaded file
                const newPath = path.join(uploadPath, newFilename);
                if (fs.existsSync(newPath)) {
                    fs.unlinkSync(newPath);
                }

                throw dbError;
            }

        } catch (error) {
            console.error("Upload profile error:", error);

            return res.status(500).json({
                success: false,
                message: "Failed to update profile image"
            });
        }
    },
    // Logout Influencer
    logoutInfluencer: async (req, res) => {
        try {
            const userId = req.user.userId;
            await authController.deleteRefreshToken(userId);
            return res.status(200).json({
                success: true,
                message: 'Logged out successfully'
            });
        } catch (err) {
            console.error('Logout error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!',
            });
        }
    }

};
module.exports = actionController;