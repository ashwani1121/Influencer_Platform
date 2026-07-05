import { Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import { ThemeProvider } from "./context/themeContext";
import InfluencerLayout from "./components/influencer/layout/influencerLayout";
import Home from "./pages/influencer/home";
import Dashboard from "./pages/influencer/dashboard";
import AdminLayout from "./components/admin/adminLayout";
import SignIn from "./pages/admin/signIn";
import AdminDashboard from "./pages/admin/dashboard";
import Permission from "./pages/admin/permission";
import SocialMedia from "./pages/admin/socialmedia";
import Categories from "./pages/admin/contentCategories";
import Language from "./pages/admin/language";
import Role from "./pages/admin/role";
import Campaign from "./pages/admin/campaign";
import Profile from "./pages/influencer/profile";
import Setting from "./pages/influencer/support"; 
import Wallet from "./pages/influencer/wallet";
import Earning from "./pages/influencer/earning";
import ProtectedRoute from "./components/influencer/auth/protectedRoute";
import Unauthorized from './pages/unauthorized';
import Configuration from "./pages/admin/configuration";
import IssueTypes from "./pages/admin/issueTypes";
import AllCampaigns from './pages/influencer/allCampaigns';
import BestCampaigns from './pages/influencer/bestCampaigns';
import CampaignDetails from './pages/influencer/campaignDetails';
import PrivacyPolicy from "./pages/influencer/privacyPolicy";
import DataDeletion from "./pages/influencer/dataDeletion";
import TermsService from "./pages/influencer/termsService";
import CampaignApplications from './pages/admin/campaignApp';
import CampaignDetail from "./pages/influencer/campaignDetail";
import ScrollToTop from "./components/influencer/layout/scrollToTop";
const isAdminDomain = window.location.hostname === "admin.reelsreward.net";
function App(){
    return (
        <ThemeProvider>
            <ScrollToTop />
            <ToastContainer
                position        = "top-right"
                autoClose       = {3000}
                hideProgressBar = {false}
                newestOnTop
                closeOnClick
                rtl             = {false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="dark"
            />
            <Routes>
                {/* ADMIN DOMAIN */}
                {/* {isAdminDomain ? ( */}
                    <>
                    <Route path="/" element={<SignIn />} />
                    <Route element={<AdminLayout />}>
                        <Route path="/admin-dashboard" element={<AdminDashboard />} />
                        <Route path="/permission" element={<Permission />} />
                        <Route path="/content-categories" element={<Categories />} />
                        <Route path="/languages" element={<Language />} />
                        <Route path="/role" element={<Role />} />
                        <Route path="/socialmedia" element={<SocialMedia />} />
                        <Route path="/campaign" element={<Campaign />} />
                        <Route path="/campaign-applications" element={<CampaignApplications />} />
                        <Route path="/configuration" element={<Configuration />} />
                        <Route path="/issue-type" element={<IssueTypes />} />
                    </Route>
                    </>
                {/* ) : ( */}
                    <>
                    {/* Public Domain */}
                    <Route element={<InfluencerLayout />}>
                        <Route index element={<Home />} />
                        <Route path="/dashboard" element={
                            <ProtectedRoute moduleName="dashboard">
                                <Dashboard />
                            </ProtectedRoute>
                        } />
                        <Route path="/profile" element={
                            <ProtectedRoute moduleName="dashboard">
                                <Profile />
                            </ProtectedRoute>
                        } />
                        <Route path="/wallet" element={
                            <ProtectedRoute moduleName="dashboard">
                                <Wallet />
                            </ProtectedRoute>
                        } />
                        <Route path="/earnings" element={
                            <ProtectedRoute moduleName="dashboard">
                                <Earning />
                            </ProtectedRoute>
                        } />
                        <Route path="/support" element={
                            <ProtectedRoute moduleName="dashboard">
                                <Setting />
                            </ProtectedRoute>
                        } />
                        <Route path="/influencer/all-campaigns" element={
                            <ProtectedRoute moduleName="dashboard">
                                <AllCampaigns />
                            </ProtectedRoute>
                        } />
                        <Route path="/influencer/best-campaigns" element={
                            <ProtectedRoute moduleName="dashboard">
                                <BestCampaigns />
                            </ProtectedRoute>
                        } />
                        <Route path="/influencer/campaigns/:id" element={
                            <ProtectedRoute moduleName="dashboard">
                                <CampaignDetails />
                            </ProtectedRoute>
                        } />  
                        <Route path="/influencer/campaign/:id" element={
                            <ProtectedRoute moduleName="dashboard">
                                <CampaignDetail />
                            </ProtectedRoute>
                        } />  
                        <Route path="/influencer/privacy-policy" element={<PrivacyPolicy />} />
                        <Route path="/influencer/data-deletion-policy" element={<DataDeletion />} />
                        <Route path="/influencer/terms-service-policy" element={<TermsService />} />
                    </Route>
                    </>
                {/* )} */}
                {/* Common routes */}
                <Route path="/signin" element={<SignIn />} />
                <Route path="/unauthorized" element={<Unauthorized />} />
            </Routes>
        </ThemeProvider>
    );
}
export default App;