const jwt                      = require('jsonwebtoken');
const crypto                   = require('crypto');
const bcrypt                   = require('bcryptjs');
const { v4: uuidv4 }           = require('uuid'); 
const { sequelize, Sequelize } = require('../models');
const User                     = require('../models/userModel');
const UserRole                 = require('../models/userRoleModel');
const Role                     = require('../models/roleModel');
const RefreshToken             = require('../models/refreshTokenModel');
const BASE_URL                 = process.env.BASE_URL || 'http://localhost:5000';

const { 
    sendSMS, 
    generateOTP 
} = require('../services/otp');

const { 
    storeOTP, 
    getOTP, 
    deleteOTP,
    storeResendAttempt,
    getResendAttempt,
    storeVerificationAttempt,
    getVerificationAttempt,
    deleteVerificationAttempt
} = require('../services/redis');

const authController = {

    // Send OTP 
    sendOtp: async (req, res) => {
        try{
            const { mobile, country_code } = req.body;
            // Check if OTP already exists (prevent spam)
            const existingOtp = await getOTP(country_code, mobile);
            if(existingOtp){
                return res.status(429).json({
                    success: false,
                    message: 'OTP already sent. Please wait 5 minutes before requesting a new one.'
                });
            }
            const otp = generateOTP();
            await storeOTP(country_code, mobile, otp);
            await sendSMS(country_code, mobile, otp);
            return res.status(200).json({
                success: true,
                message: 'OTP sent successfully'
            });
        }catch(error){
            console.error('Send OTP error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to send OTP',
                error: error.message
            });
        }
    },

    // Verify OTP
    verifyOtp: async (req, res) => {
        let transaction;
        try{
            const { mobile, country_code, otp } = req.body;
            // Check verification attempts (max 5 attempts)
            const attempts = await getVerificationAttempt(country_code, mobile);
            if(attempts >= 5){
                await deleteOTP(country_code, mobile);
                await deleteVerificationAttempt(country_code, mobile);
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed attempts. Please request a new OTP.'
                });
            }
            // Get stored OTP
            const storedOtp = await getOTP(country_code, mobile);
            if(!storedOtp){
                return res.status(400).json({
                    success: false,
                    message: 'OTP expired or not found. Please request a new OTP.'
                });
            }
            // Verify OTP
            if(storedOtp !== otp){
                await storeVerificationAttempt(country_code, mobile);
                const remainingAttempts = 5 - (attempts + 1);
                return res.status(400).json({
                    success: false,
                    message: `Invalid OTP. ${remainingAttempts} attempts remaining.`
                });
            }
            // OTP verified successfully - cleanup
            await deleteOTP(country_code, mobile);
            await deleteVerificationAttempt(country_code, mobile);
            transaction = await sequelize.transaction();
            // Check if user exists in database with their role
            const existingUser = await User.findOne({
                where: {
                    country_code,
                    mobile
                },
                include: [
                    {
                        model: UserRole,
                        as: 'userRoles',
                        attributes: ['role_id'],
                        include: [
                            {
                                model: Role,
                                as: 'role',
                                attributes: ['id', 'role_name']
                            }
                        ]
                    }
                ],
                transaction
            });
            const isNewUser = !existingUser;
            // If existing user, generate tokens and return complete auth response
            if(existingUser){
                if(existingUser.status !== 1){
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: 'Account is inactive'
                    });
                }
                // Check if user has roles
                if(!existingUser.userRoles || existingUser.userRoles.length === 0){
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: 'No role assigned to this user'
                    });
                }
                // Generate tokens for existing user
                const payload = {
                    userId: existingUser.id,
                    email: existingUser.email,
                    mobile: existingUser.mobile,
                    role: existingUser.userRoles[0].role.role_name.toLowerCase(),
                };
                const accessToken  = authController.generateAccessToken(payload);
                const refreshToken = authController.generateRefreshToken();
                // Store refresh token
                await authController.storeRefreshToken(existingUser.id, refreshToken, transaction);
                // Update last login
                await existingUser.update({ updated_at: new Date() }, { transaction });
                await transaction.commit();
                return res.status(200).json({
                    success: true,
                    message: 'OTP verified successfully',
                    accessToken,
                    refreshToken,
                    data: {
                        mobile,
                        country_code,
                        verified: true,
                        isNewUser: false,
                        user: {
                            id: existingUser.id,
                            name: existingUser.name,
                            email: existingUser.email,
                            mobile: existingUser.mobile,
                            profile: existingUser.profile ? `${BASE_URL}/uploads/profile/${existingUser.profile}` : null,
                            role_id: existingUser.userRoles[0].role_id,
                            role_name: existingUser.userRoles[0].role.role_name
                        }
                    }
                });
            }
            // For new users, just return verification status
            // Tokens will be generated after registration
            if(transaction) await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'OTP verified successfully',
                data: {
                    mobile,
                    country_code,
                    verified: true,
                    isNewUser: true,
                    userId: null
                }
            });
        }catch(error){
            if(transaction) await transaction.rollback();
            console.error('Verify OTP error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to verify OTP',
                error: error.message
            });
        }
    },

    // Resend OTP
    resendOtp: async (req, res) => {
        try{
            const { mobile, country_code } = req.body;
            // Check resend attempts (max 3 resends per hour)
            const resendCount = await getResendAttempt(country_code, mobile);
            if(resendCount >= 3){
                return res.status(429).json({
                    success: false,
                    message: 'Maximum resend attempts reached. Please try again after 1 hour.'
                });
            }
            // Delete old OTP and verification attempts
            await deleteOTP(country_code, mobile);
            await deleteVerificationAttempt(country_code, mobile);
            // Generate and send new OTP
            const otp = generateOTP();
            await storeOTP(country_code, mobile, otp);
            await storeResendAttempt(country_code, mobile);
            await sendSMS(country_code, mobile, otp);
            return res.status(200).json({
                success: true,
                message: 'OTP resent successfully',
                data: {
                    resendCount: resendCount + 1,
                    remainingResends: 2 - resendCount
                }
            });
        }catch(error){
            console.error('Resend OTP error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to resend OTP',
                error: error.message
            });
        }
    },

    // Admin Dashboard Login
    dashboardLogin: async (req, res) => {
        let transaction;
        try{
            transaction = await sequelize.transaction();
            const { email, mobile, password, rememberMe } = req.body;
            const whereCondition = email ? { email } : { mobile };
            const user = await User.findOne({
                where: whereCondition,
                include: [
                    {
                        model      : UserRole,
                        as         : 'userRoles',  
                        attributes : ['role_id'],
                        include    : [
                            {
                                model      : Role,
                                as         : 'role',  
                                attributes : ['id', 'role_name'] 
                            }
                        ]
                    }
                ],
                transaction
            });
            if(!user){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Invalid email/mobile or password',
                });
            }
            // Check if user has password set
            if(!user.password){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Password not set for this account',
                });
            }
            // Verify password (assuming passwords are hashed)
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if(!isPasswordValid){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Invalid email/mobile or password',
                });
            }
            // Check user status
            if(user.status !== 1){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Account is inactive',
                });
            }
            // Check if user has roles
            if(!user.userRoles || user.userRoles.length === 0){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'No role assigned to this user',
                });
            }
            const updateData  = { updated_at: new Date() };
            // Handle rememberMe
            let rememberToken = null;
            if(rememberMe){
                rememberToken = uuidv4();
                updateData.remember_token = rememberToken;
            }else{
                updateData.remember_token = null;
            }
            await user.update(updateData, { transaction });
            const payload = {
                userId  : user.id,
                email   : user.email,
                mobile  : user.mobile,
                role    : user.userRoles[0].role.role_name.toLowerCase(),  
            };
            const accessToken   = authController.generateAccessToken(payload);
            const refreshToken  = authController.generateRefreshToken();
            await authController.storeRefreshToken(user.id, refreshToken, transaction);
            await transaction.commit();
            res.json({
                success            : true,
                message            : 'Login successful',
                accessToken,       
                refreshToken,
                user               : {
                    id             : user.id,
                    name           : user.name,
                    email          : user.email,
                    mobile         : user.mobile,
                    profile        : user.profile ? `${BASE_URL}/uploads/profile/${user.profile}` : null,
                    role_id        : user.userRoles[0].role_id, 
                    role_name      : user.userRoles[0].role.role_name, 
                    remember_token : rememberToken,
                }
            });
        }catch(err){
            if(transaction) await transaction.rollback();
            console.error('Dashboard login error:', err);
            res.status(500).json({
                success: false,
                message: 'Server error',
                error: err.message
            });
        }
    },

    // Refresh Access Token using Refresh Token
    refreshToken: async (req, res) => {
        let transaction;
        try{
            const { refreshToken } = req.body;
            if(!refreshToken){
                return res.status(400).json({
                    success: false,
                    message: 'Refresh token is required',
                });
            }
            transaction = await sequelize.transaction();
            // Step 1: Find valid refresh token (no eager loading of User yet)
            const tokenRecord = await RefreshToken.findOne({
                where: {
                    token: refreshToken,
                    expires_at: {
                        [Sequelize.Op.gt]: new Date()
                    }
                },
                transaction
            });
            if(!tokenRecord){
                await transaction.rollback();
                return res.status(401).json({
                    success: false,
                    message: 'Invalid or expired refresh token',
                });
            }
            // Step 2: Fetch user with roles separately using the user_id from tokenRecord
            const user = await User.findByPk(tokenRecord.user_id, {
                include: [
                    {
                        model: UserRole,
                        as: 'userRoles',
                        include: [
                            {
                                model: Role,
                                as: 'role', 
                                attributes: ['id', 'role_name'], 
                            }
                        ]
                    }
                ],
                transaction
            });
            if(!user){
                await transaction.rollback();
                return res.status(401).json({
                    success: false,
                    message: 'User not found',
                });
            }
            // Check if user has roles
            if(!user.userRoles || user.userRoles.length === 0){
                await transaction.rollback();
                return res.status(403).json({
                    success: false,
                    message: 'No role assigned to this user',
                });
            }
            const role = user.userRoles[0]?.role?.role_name?.toLowerCase() || 'user'; 
            // Generate new tokens
            const payload = {
                userId: user.id,
                email: user.email,
                mobile: user.mobile,
                role,
            };
            const newAccessToken = jwt.sign(payload, process.env.JWT_SECRET || 'your_jwt_secret', {
                expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
            });
            const newRefreshToken = crypto.randomBytes(64).toString('hex');
            // Delete old refresh token
            await RefreshToken.destroy({
                where: { token: refreshToken },
                transaction
            });
            // Store new refresh token
            const expiresAt = new Date();
            const expiryDays = parseInt(process.env.REFRESH_TOKEN_EXPIRY_DAYS || '7', 10);
            expiresAt.setDate(expiresAt.getDate() + expiryDays);
            await RefreshToken.create({
                token: newRefreshToken,
                user_id: user.id,
                expires_at: expiresAt,
                created_by: user.id, 
            }, { transaction });
            await transaction.commit();
            res.status(200).json({
                success: true,
                message: 'Token refreshed successfully',
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    mobile: user.mobile,
                    role
                },
            });
        }catch(err){
            if(transaction) await transaction.rollback();
            console.error('Refresh token error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!',
                error: err.message
            });
        }
    },

    // Generate Access Token (JWT)
    generateAccessToken: (payload) => {
        return jwt.sign(payload, process.env.JWT_SECRET || 'your_jwt_secret', {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '5h',
        });
    },

    // Generate Refresh Token (Random string)
    generateRefreshToken: () => {
        return crypto.randomBytes(64).toString('hex');
    },

    // Store refresh token in database
    storeRefreshToken: async (userId, refreshToken, transaction = null) => {
        const expiresAt  = new Date();
        const expiryDays = parseInt(process.env.REFRESH_TOKEN_EXPIRY_DAYS || '7', 10);
        expiresAt.setDate(expiresAt.getDate() + expiryDays);
        await RefreshToken.create({
            token: refreshToken,
            user_id: userId,
            expires_at: expiresAt,
            created_by: userId, 
        }, { transaction });
    },

    // Clean up expired refresh tokens for a user
    cleanupExpiredTokens: async (userId, transaction = null) => {
        await RefreshToken.destroy({
            where: {
                user_id: userId,
                expires_at: {
                    [Sequelize.Op.lt]: new Date()
                }
            },
            transaction
        });
    }
};

module.exports = authController;