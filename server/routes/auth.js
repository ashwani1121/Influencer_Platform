const express        = require("express");
const router         = express.Router();
const authController = require("../controllers/authController");
const { 
    validateMobileOtp,
    validateOtpVerification 
} = require("../middleware/validators");

// SEND OTP 
router.post("/send-otp", validateMobileOtp, authController.sendOtp);

// VERIFY OTP
router.post("/verify-otp", validateOtpVerification, authController.verifyOtp);

// RESEND OTP
router.post("/resend-otp", validateMobileOtp, authController.resendOtp);

// PUBLIC ROUTES 
router.post('/login', authController.dashboardLogin);
router.post('/refresh/token', authController.refreshToken);

module.exports = router;