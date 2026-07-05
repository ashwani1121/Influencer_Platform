const redis = require('redis');
let redisClient;

const connectRedis = async () => {
    try{
        redisClient = redis.createClient({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD || undefined
        });
        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });
        redisClient.on('connect', () => {
            console.log('Redis connected successfully');
        });
        await redisClient.connect();
    }catch(error){
        console.error('Redis connection error:', error);
        throw error;
    }
};

// Store OTP with expiry (5 minutes = 300 seconds)
const storeOTP = async (country_code, mobile, otp) => {
    try{
        const key = `otp:${country_code}:${mobile}`;
        await redisClient.setEx(key, 300, otp);
        console.log(`OTP stored for ${key}`);
        return true;
    }catch(error){
        console.error('Redis Store Error:', error);
        throw error;
    }
};

// Get OTP
const getOTP = async (country_code, mobile) => {
    try{
        const key = `otp:${country_code}:${mobile}`;
        const otp = await redisClient.get(key);
        return otp;
    }catch(error){
        console.error('Redis Get Error:', error);
        throw error;
    }
};

// Delete OTP after verification
const deleteOTP = async (country_code, mobile) => {
    try{
        const key = `otp:${country_code}:${mobile}`;
        await redisClient.del(key);
        console.log(`OTP deleted for ${key}`);
        return true;
    }catch(error){
        console.error('Redis Delete Error:', error);
        throw error;
    }
};

// Store resend attempt count with expiry (1 hour)
const storeResendAttempt = async (country_code, mobile) => {
    try{
        const key = `resend:${country_code}:${mobile}`;
        const currentCount = await redisClient.get(key);
        const newCount = currentCount ? parseInt(currentCount) + 1 : 1;
        await redisClient.setEx(key, 3600, newCount.toString()); // 1 hour expiry
        return newCount;
    }catch(error){
        console.error('Redis Resend Store Error:', error);
        throw error;
    }
};

// Get resend attempt count
const getResendAttempt = async (country_code, mobile) => {
    try{
        const key = `resend:${country_code}:${mobile}`;
        const count = await redisClient.get(key);
        return count ? parseInt(count) : 0;
    }catch(error){
        console.error('Redis Resend Get Error:', error);
        throw error;
    }
};

// Store OTP verification attempt count
const storeVerificationAttempt = async (country_code, mobile) => {
    try{
        const key = `verify:${country_code}:${mobile}`;
        const currentCount = await redisClient.get(key);
        const newCount = currentCount ? parseInt(currentCount) + 1 : 1;
        await redisClient.setEx(key, 300, newCount.toString()); // 5 minutes expiry
        return newCount;
    }catch(error){
        console.error('Redis Verification Store Error:', error);
        throw error;
    }
};

// Get verification attempt count
const getVerificationAttempt = async (country_code, mobile) => {
    try{
        const key = `verify:${country_code}:${mobile}`;
        const count = await redisClient.get(key);
        return count ? parseInt(count) : 0;
    }catch(error){
        console.error('Redis Verification Get Error:', error);
        throw error;
    }
};

// Delete verification attempts
const deleteVerificationAttempt = async (country_code, mobile) => {
    try{
        const key = `verify:${country_code}:${mobile}`;
        await redisClient.del(key);
        console.log(`Verification attempts deleted for ${key}`);
        return true;
    }catch(error){
        console.error('Redis Verification Delete Error:', error);
        throw error;
    }
};

module.exports = { 
    connectRedis, 
    storeOTP, 
    getOTP, 
    deleteOTP,
    storeResendAttempt,
    getResendAttempt,
    storeVerificationAttempt,
    getVerificationAttempt,
    deleteVerificationAttempt
};