import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import axios from '../../../utils/axios'; 
import { API_BASE_URL } from "../../../utils/config";
function ProtectedRoute({ children, moduleName }){
    const [isChecking, setIsChecking]           = useState(true);
    const [hasModuleAccess, setHasModuleAccess] = useState(false);
    const navigate                              = useNavigate();

    // Enhanced authentication check with validation
    const isAuthenticated = () => {
        try{
            const userStr     = localStorage.getItem('user');
            const accessToken = localStorage.getItem('accessToken');
            if(!userStr || !accessToken){
                console.log('❌ Missing user or accessToken');
                return false;
            }
            const user = JSON.parse(userStr);
            if(!user.id || !user.role_id){
                console.log('❌ Invalid user data');
                clearAuthData();
                return false;
            }
            if(user.status !== undefined && user.status !== 1){
                console.log('❌ User status is not active');
                clearAuthData();
                return false;
            }
            return true;
        }catch(error){
            console.error('❌ Error checking authentication:', error);
            clearAuthData();
            return false;
        }
    };

    // Clear authentication data
    const clearAuthData = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
    };

    // Get current user from localStorage
    const getCurrentUser = () => {
        try{
            const userStr = localStorage.getItem('user');
            return userStr ? JSON.parse(userStr) : null;
        }catch(error){
            console.error('❌ Error parsing user:', error);
            return null;
        }
    };

    // Fetch permissions from API
    const fetchPermissions = async (userId) => {
        try{
            const response = await axios.get(
                `${API_BASE_URL}/permission/user/${userId}`
            );
            if(response.data.success){
                const permissions = response.data.data.permissions;
                const permMap = {};
                permissions.forEach(p => {
                    permMap[p.module] = p;
                });
                return permMap;
            }else{
                console.error('❌ Failed to fetch permissions:', response.data.message);
                return {};
            }
        }catch(error){
            console.error('❌ Error fetching permissions:', error);
            if(error.response?.status === 401 || error.response?.status === 403){
                clearAuthData();
                return null; // Signal authentication failure
            }
            return {};
        }
    };

    // Check if user has access to the module
    const checkModuleAccess    = (permissions, module) => {
        const modulePermission = permissions[module];
        const access           = modulePermission?.can_view === true;
        console.log(`🔐 Module "${module}" access:`, access);
        return access;
    };

    // Validate authentication and fetch permissions
    useEffect(() => {
        const validateAccess = async () => {
            // First check authentication
            const authenticated = isAuthenticated();
            if(!authenticated){
                console.log('❌ Not authenticated, redirecting to login');
                navigate('/', { replace: true });
                return;
            }
            const user = getCurrentUser();
            if(!user || !user.id){
                console.log('❌ No user found, redirecting to login');
                navigate('/', { replace: true });
                return;
            }
            const permissions = await fetchPermissions(user.id);
            if(permissions === null){
                console.log('❌ Authentication failed, redirecting to login');
                navigate('/', { replace: true });
                return;
            }
            // Check module access
            const access = checkModuleAccess(permissions, moduleName);
            if(!access){
                console.log('❌ No access to module, redirecting to unauthorized');
                navigate('/unauthorized', { replace: true });
                return;
            }
            // User has access
            setHasModuleAccess(true);
            setIsChecking(false);
        };

        validateAccess();
    }, [moduleName, navigate]);

    // Show loading state while checking
    if(isChecking){
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Verifying access...</p>
                </div>
            </div>
        );
    }

    // If not authenticated or no access, the useEffect will handle redirects
    // These checks are backup in case of race conditions
    if(!isAuthenticated()){
        return <Navigate to="/" replace />;
    }
    if(!hasModuleAccess){
        return <Navigate to="/unauthorized" replace />;
    }
    return children;
}

ProtectedRoute.propTypes = {
    children: PropTypes.node.isRequired,
    moduleName: PropTypes.string.isRequired,
};

export default ProtectedRoute;