import axios from 'axios';
import { toast } from 'react-toastify';
import { API_BASE_URL } from "../utils/config";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Track if a refresh is in progress
let isRefreshing   = false;
let failedQueue    = [];
const processQueue = (error, token = null) => {
    failedQueue.forEach(prom => {
        error ? prom.reject(error) : prom.resolve(token);
    });
    failedQueue = [];
};

// Helper function to determine user type
const getUserType     = () => {
    const adminUser   = localStorage.getItem('adminUser');
    const regularUser = localStorage.getItem('user');
    if(adminUser) return 'admin';
    if(regularUser) return 'user';
    return null;
};

// Enhanced logout with role-based cleanup
const logout = () => {
    const hasTokens = localStorage.getItem('accessToken') || localStorage.getItem('refreshToken');
    const userType  = getUserType();
    // Clear auth tokens
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    // Clear user data and permissions based on role
    if(userType === 'admin'){
        localStorage.removeItem('adminUser');
        localStorage.removeItem('adminUserPermissions');
        console.log('🔓 Admin session cleared');
    }else 
    if(userType === 'user'){
        localStorage.removeItem('user');
        localStorage.removeItem('userPermissions');
        console.log('🔓 User session cleared');
    }else{
        // If user type unknown, clear everything
        localStorage.removeItem('user');
        localStorage.removeItem('adminUser');
        localStorage.removeItem('userPermissions');
        localStorage.removeItem('adminUserPermissions');
        console.log('🔓 All sessions cleared');
    }
    // Only show toast and redirect if user actually had tokens (was logged in)
    if(hasTokens){
        toast.error('Session expired. Please login again.');
        // Only redirect if not already on signin/login page
        if(!window.location.pathname.includes('/signin')){
            setTimeout(() => {
                window.location.href = '/signin';
            }, 100);
        }
    }
};

// 1. Add access token to every request (if available)
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        if(token){
            config.headers.Authorization = `Bearer ${token}`;
        }else{
            console.log('📤 No token - header NOT set');
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 2. Handle 401 → Auto refresh using tokens
api.interceptors.response.use((response) => response,
    async (error) => {
        const originalRequest = error.config;
        // Only handle 401 errors and don't retry if already retried
        if(error.response?.status === 401 && !originalRequest._retry){
            // Check if we even have tokens to refresh
            const refreshToken = localStorage.getItem('refreshToken');
            const accessToken  = localStorage.getItem('accessToken');
            // If no tokens exist at all, this is likely a new user - don't try to refresh
            if(!refreshToken && !accessToken){
                console.log('⚠️ No tokens found - likely new user, skipping refresh');
                return Promise.reject(error);
            }
            // If already refreshing, queue this request
            if(isRefreshing){
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                .then(token => {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return api(originalRequest);
                })
                .catch(err => Promise.reject(err));
            }
            originalRequest._retry = true;
            isRefreshing = true;
            if(!refreshToken){
                isRefreshing = false;
                logout();
                return Promise.reject(error);
            }
            try{
                // Call refresh token endpoint
                const response = await axios.post(`${API_BASE_URL}/auth/refresh/token`,{ refreshToken });
                const data     = response.data.data || response.data;
                const { accessToken, refreshToken: newRefreshToken } = data;
                // Store new tokens
                localStorage.setItem('accessToken', accessToken);
                if(newRefreshToken){
                    localStorage.setItem('refreshToken', newRefreshToken);
                }
                // Update default header and retry original request
                api.defaults.headers.Authorization    = `Bearer ${accessToken}`;
                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                // Process queued requests
                processQueue(null, accessToken);
                console.log('✅ Token refreshed successfully');
                // Retry the original request
                return api(originalRequest);
            }catch(refreshError){
                console.error('❌ Token refresh failed:', refreshError);
                processQueue(refreshError, null);
                logout();
                return Promise.reject(refreshError);
            }finally{
                isRefreshing = false;
            }
        }
        
        // Handle 403 Forbidden (user might not have permission)
        if(error.response?.status === 403){
            console.log('⛔ Access forbidden');
            // Don't logout on 403, just reject the error
            // The component can handle redirecting to unauthorized page
        }
        
        // For other errors, just reject without redirecting
        return Promise.reject(error);
    }
);

export default api;