import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axios from "../../utils/axios";
import { Loader2, Check, Search, SlidersHorizontal, AlertCircle, X, Users, ArrowRight } from 'lucide-react';
import Modal from "../../components/influencer/ui/modal";
import ModalImgOne from "../../assets/images/influencer/common/modal1.svg";
import FilterPanel from "../../components/influencer/layout/filterPanel";
import InstagramIcon from '../../assets/images/socialMediaIcon/insta-icon.svg';
import FbIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import YoutubeIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import CampaignCard from "../../components/influencer/ui/campaignCard";
import { API_BASE_URL } from "../../utils/config";
const STEPS      = {
    IDLE         : 'IDLE',
    LANGUAGE     : 'LANGUAGE',
    SOCIAL       : 'SOCIAL',
    AUTHORIZE    : 'AUTHORIZE'
};
const TABS       = {
    CAMPAIGNS    : 'campaigns',
    MY_CAMPAIGNS : 'my-campaigns'
};
const Dashboard  = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [searchParams, setSearchParams] = useSearchParams();

    const [currentStep, setCurrentStep] = useState(STEPS.IDLE);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [languages, setLanguages] = useState([]);
    const [platforms, setPlatforms] = useState([]);
    const [verifiedPlatforms, setVerifiedPlatforms] = useState({});
    const [platformErrors, setPlatformErrors] = useState({});
    const [activeTab, setActiveTab] = useState(TABS.CAMPAIGNS);
    const [showFilters, setShowFilters] = useState(false);
    const [campaigns, setCampaigns] = useState([]);
    const [bestCampaigns, setBestCampaigns] = useState([]);
    const [myCampaigns, setMyCampaigns] = useState([]);
    const [campaignsLoading, setCampaignsLoading] = useState(false);
    const [profileCompleted, setProfileCompleted] = useState(false);
    const [profileLoading, setProfileLoading] = useState(true);
    const [activeFilters, setActiveFilters] = useState({});
    const [formData, setFormData] = useState({
        languageId: null,
        languageName: '',
        socialPlatformId: null,
        platformName: '',
        profileLink: '',
        guideSteps: [],
        guideImage: '',
        platformIcon: ''
    });

    // Calculate how many campaigns to show (2 rows on different screen sizes)
    const getCardsPerRow = () => {
        // xl: 4 cards, lg: 3 cards, md: 2 cards, sm: 1 card
        if (typeof window !== 'undefined') {
            if (window.innerWidth >= 1280) return 4; // xl
            if (window.innerWidth >= 1024) return 3; // lg
            if (window.innerWidth >= 768) return 2;  // md
            return 1; // sm
        }
        return 4; // default
    };

      const getPlatformIcon = (name) => {
        if (!name) return null;
    
        const n = name.toLowerCase();
    
        if (n.includes("instagram")) return InstagramIcon;
        if (n.includes("facebook")) return FbIcon;
        if (n.includes("youtube")) return YoutubeIcon;
    
        return null;
      };
    

    const [cardsPerRow, setCardsPerRow] = useState(getCardsPerRow());

    useEffect(() => {
        const handleResize = () => {
            setCardsPerRow(getCardsPerRow());   
        };
        
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Calculate campaigns to display (2 rows)
    const displayedCampaigns = useMemo(() => {
        const maxCards = cardsPerRow * 2; // 2 rows
        return campaigns.slice(0, maxCards);
    }, [campaigns, cardsPerRow]);    
    
    // Calculate best campaigns to display (2 rows)
    const displayedBestCampaigns = useMemo(() => {
        const maxCards = cardsPerRow * 2; // 2 rows
        return bestCampaigns.slice(0, maxCards);
    }, [bestCampaigns, cardsPerRow]);

    // Fetch campaigns
    const fetchCampaigns = useCallback(async () => {
        setCampaignsLoading(true);
        try {
            const [availableRes, bestRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/campaigns/available`, {
                    params: { page: 1, limit: 20 }
                }),
                axios.get(`${API_BASE_URL}/campaigns/best-for-you`, {
                    params: { page: 1, limit: 20 }
                })
            ]);
            if (availableRes.data?.success) {
                
                const data = availableRes.data?.data;
                const mapped = (data?.campaigns || []).map(item => ({
                id: item.id,
                brand: item.organization_name,
                title: item.title,

                type: item.content_type,
                deliverables: `${item.deliverables?.count || 0} Deliverables`,
                deadline: item.timeline?.deadline_formatted,
                start_date : item.timeline?.start,
                end_date : item.timeline?.end,
                desc: item.overview,

                language: item.languages?.[0]?.name || "",
                participants: item.participants || {
                    acceptance_ratio: "0",
                    current: 0,
                    max: null,
                    slots_remaining: null
                },
                platforms: (item.platforms || []).map(p => ({
                    id: p.id,
                    name: p.name,
                    icon_url: p.icon_url,
                    local_icon: getPlatformIcon(p.name)
                })),
                tags: [
                    item.platforms?.[0]?.name,
                    `${item.participants?.current || 0}/${item.participants?.max || 0}`
                ]
                }));                                
                setCampaigns(mapped|| []);
            }
            
            if (bestRes.data?.success) {
                setBestCampaigns(bestRes.data.data.campaigns || []);
            }
        } catch (err) {
            console.error('Error fetching campaigns:', err);
        } finally {
            setCampaignsLoading(false);
        }
    }, []);

    // Fetch my campaigns
    const fetchMyCampaigns = useCallback(async () => {
        setCampaignsLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/campaigns/my-campaigns`, {
                params: { page: 1, limit: 20 }
            });
            
            if (response.data?.success) {
                setMyCampaigns(response.data.data.campaigns || []);
            }
        } catch (err) {
            console.error('Error fetching my campaigns:', err);
        } finally {
            setCampaignsLoading(false);
        }
    }, []);

    // Fetch campaigns on mount and tab change
    useEffect(() => {
        if (activeTab === TABS.CAMPAIGNS) {
            fetchCampaigns();
        } else {
            fetchMyCampaigns();
        }
    }, [activeTab, fetchCampaigns, fetchMyCampaigns]);

    // Fetch profile completion status
    const fetchProfileStatus = useCallback(async () => {
        try {
            setProfileLoading(true);
            const response = await axios.get(`${API_BASE_URL}/profile-status`);
            if (response.data?.success) {
                setProfileCompleted(response.data.data.profile_completed === 1);
            }
        } catch (err) {
            console.error('Error fetching profile status:', err);
            // Default to showing the banner if there's an error
            setProfileCompleted(false);
        } finally {
            setProfileLoading(false);
        }
    }, []);

    // Fetch profile status on component mount
    useEffect(() => {
        fetchProfileStatus();
    }, [fetchProfileStatus]);

    // Handle OAuth redirect from backend
    useEffect(() => {
        const success = searchParams.get('success');
        const openModal = searchParams.get('openModal');
        const errorMsg = searchParams.get('error');
        const platformParam = searchParams.get('platform');
        
        // Always open social modal if openModal parameter exists
        if (openModal === 'social') {
            setCurrentStep(STEPS.SOCIAL);
        }
        
        if (success === 'true') {
            // Refresh verified platforms on success
            fetchVerifiedPlatforms();
        } else if (success === 'false' && errorMsg) {
            // Store error for the specific platform
            if (platformParam) {
                setPlatformErrors(prev => ({
                    ...prev,
                    [platformParam.toLowerCase()]: decodeURIComponent(errorMsg)
                }));
            } else {
                setError(decodeURIComponent(errorMsg));
            }
        }
        
        // Clean up URL parameters
        if (success || errorMsg || openModal) {
            const newParams = new URLSearchParams(searchParams);
            newParams.delete('success');
            newParams.delete('error');
            newParams.delete('openModal');
            newParams.delete('platform');
            setSearchParams(newParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    // Fetch verified platforms
    const fetchVerifiedPlatforms = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/socialmedia/accounts`);
            if (response.data?.success) {
                setVerifiedPlatforms(response.data.data);
                // Clear errors for verified platforms
                const verifiedPlatformIds = Object.keys(response.data.data);
                setPlatformErrors(prev => {
                    const newErrors = { ...prev };
                    verifiedPlatformIds.forEach(id => {
                        if (response.data.data[id]?.isVerified) {
                            delete newErrors[id];
                        }
                    });
                    return newErrors;
                });
            }
        } catch (err) {
            console.error('Error fetching verified platforms:', err);
        }
    }, []);

    useEffect(() => {
        fetchVerifiedPlatforms();
    }, [fetchVerifiedPlatforms]);

    // Memoized active languages and platforms
    const activeLanguages = useMemo(
        () => languages.filter(lang => lang.status === 1),
        [languages]
    );

    const activePlatforms = useMemo(
        () => platforms.filter(platform => platform.status === 1),
        [platforms]
    );

    // API calls
    const fetchLanguages = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/languages`, {
                params: { page: 1, limit: 10, search: '', status: 1 }
            });
            if (response.data?.success) {
                setLanguages(response.data.data.languages || []);
            }
        } catch (err) {
            console.error('Error fetching languages:', err);
            throw new Error('Failed to load languages');
        }
    }, []);

    const fetchSocials = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/socialmedia`, {
                params: { page: 1, limit: 10, search: '', status: '' }
            });
            if (response.data?.success) {
                setPlatforms(response.data.data.socialmedia || []);
            }
        } catch (err) {
            console.error('Error fetching social platforms:', err);
            throw new Error('Failed to load social platforms');
        }
    }, []);

    const fetchAuthorizeDetails = useCallback(async () => {
        if (!formData.socialPlatformId) return;
        try {
            const response = await axios.get(`${API_BASE_URL}/socialmedia/${formData.socialPlatformId}`);
            if (response.data?.success) {
                const data = response.data.data;
                const steps = data.guide_description ? data.guide_description.split('\n').filter(step => step.trim()) : [];
                setFormData(prev => ({
                    ...prev,
                    guideSteps: steps,
                    guideImage: data.guide_image || '',
                    platformIcon: data.icon || ''
                }));
            }
        } catch (err) {
            console.error('Error fetching authorization details:', err);
            throw new Error('Failed to load authorization details');
        }
    }, [formData.socialPlatformId]);

    // Effect for data fetching based on current step
    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            setLoading(true);
            setError('');
            try {
                switch (currentStep) {
                    case STEPS.LANGUAGE:
                        await fetchLanguages();
                        break;
                    case STEPS.SOCIAL:
                        await fetchSocials();
                        await fetchVerifiedPlatforms();
                        break;
                    case STEPS.AUTHORIZE:
                        await fetchAuthorizeDetails();
                        break;
                    default:
                        setLoading(false);
                        return;
                }
            } catch (err) {
                if (isMounted) {
                    setError(err.message || 'Failed to load data. Please try again.');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };
        if (currentStep !== STEPS.IDLE) {
            fetchData();
        }
        return () => {
            isMounted = false;
        };
    }, [currentStep, fetchLanguages, fetchSocials, fetchAuthorizeDetails, fetchVerifiedPlatforms]);

    // Navigation handlers
    const handleStartProfile = useCallback(() => {
        setCurrentStep(STEPS.LANGUAGE);
    }, []);

    useEffect(() => {
    if (location.state?.startProfile) {
        handleStartProfile(); // open modal

        // remove state so reload won't trigger again
        navigate(location.pathname, {
        replace: true,
        state: null
        });
    }
    }, [location.state, navigate, location.pathname, handleStartProfile]);
    
    const handleClose = useCallback(() => {
        setCurrentStep(STEPS.IDLE);
        setFormData({
            languageId: null,
            languageName: '',
            socialPlatformId: null,
            platformName: '',
            profileLink: '',
            guideSteps: [],
            guideImage: '',
            platformIcon: ''
        });
        setError('');
        setPlatformErrors({});
        // Clean up any remaining URL parameters
        const newParams = new URLSearchParams(searchParams);
        newParams.delete('openModal');
        newParams.delete('success');
        newParams.delete('error');
        newParams.delete('platform');
        if (newParams.toString() !== searchParams.toString()) {
            setSearchParams(newParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const handleApplyFilters = useCallback((filters) => {
        setActiveFilters(filters);
    }, []);

    const handleBack = useCallback(() => {
        const stepFlow = {
            [STEPS.LANGUAGE]: STEPS.IDLE,
            [STEPS.SOCIAL]: STEPS.LANGUAGE,
            [STEPS.AUTHORIZE]: STEPS.SOCIAL
        };
        const previousStep = stepFlow[currentStep];
        if (previousStep) {
            setCurrentStep(previousStep);
            setError('');
        }
    }, [currentStep]);

    // Language selection handlers
    const selectLanguage = useCallback((id) => {
        setFormData(prev => ({
            ...prev,
            languageId: prev.languageId === id ? null : id
        }));
    }, []);

    const submitLanguage = useCallback(() => {
        const selectedLang = languages.find(l => l.id === formData.languageId);
        if (!selectedLang) {
            setError('Please select a language to continue.');
            return;
        }
        setFormData(prev => ({
            ...prev,
            languageName: selectedLang.language_name
        }));
        setCurrentStep(STEPS.SOCIAL);
        setError('');
    }, [formData.languageId, languages]);

    // Social platform handlers
    const handleSocialClick = useCallback((platform) => {
        // Clear any previous error for this platform
        setPlatformErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[platform.name.toLowerCase()];
            return newErrors;
        });
        
        setFormData(prev => ({
            ...prev,
            socialPlatformId: platform.id,
            platformName: platform.name
        }));
        setCurrentStep(STEPS.AUTHORIZE);
    }, []);

    // Handle disconnect / unlink
    const handleDisconnect = useCallback(async (platformId, platformName) => {
        if (!window.confirm(`Are you sure you want to unlink your ${platformName} account?`)) {
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await axios.delete(`${API_BASE_URL}/socialmedia/disconnect`, {
                data: { platform_id: platformId }
            });

            if (response.data?.success) {
                await fetchVerifiedPlatforms();
                // Clear any errors for this platform
                setPlatformErrors(prev => {
                    const newErrors = { ...prev };
                    delete newErrors[platformName.toLowerCase()];
                    return newErrors;
                });
            }
        } catch (err) {
            console.error('Disconnect failed:', err);
            setError(
                err.response?.data?.message ||
                'Failed to disconnect account. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [fetchVerifiedPlatforms]);

    const submitAuthorize = useCallback(async () => {
        if (!formData.socialPlatformId || !formData.platformName) {
            setError('Please select a platform to continue.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const platformName = formData.platformName.toLowerCase();
            let endpoint = '';
            switch (platformName) {
                case 'facebook':
                    endpoint = '/socialmedia/facebook/connect';
                    break;
                case 'instagram':
                    endpoint = '/socialmedia/instagram/connect';
                    break;
                case 'youtube':
                    endpoint = '/socialmedia/youtube/connect';
                    break;
                case 'twitter':
                case 'x':
                    endpoint = '/socialmedia/twitter/connect';
                    break;
                default:
                    setError(`${formData.platformName} integration coming soon!`);
                    setLoading(false);
                    return;
            }

            const response = await axios.get(endpoint);
            if (response.data?.success && response.data?.data?.authUrl) {
                window.location.href = response.data.data.authUrl;
            } else {
                const authUrl = response.data?.authUrl || response.data?.url || response.data?.data;
                if (typeof authUrl === 'string' && authUrl.startsWith('http')) {
                    window.location.href = authUrl;
                } else {
                    throw new Error('Invalid OAuth URL received from server');
                }
            }
        } catch (err) {
            console.error('Authorization failed:', err);
            if (err.response?.status === 401) {
                setError('Session expired. Please login again.');
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError('Authorization failed. Please try again.');
            }
            setLoading(false);
        }
    }, [formData.socialPlatformId, formData.platformName]);

    const submitSocialMedia = useCallback(async () => {
        // Check if language is selected
        if(!formData.languageId){
            setError('Please go back and select a language.');
            return;
        }
        // Check if at least one platform is verified
        const hasVerifiedPlatform = Object.values(verifiedPlatforms).some(
            platform => platform?.isVerified === true
        );
        if(!hasVerifiedPlatform){
            setError('Please connect and verify at least one social media account to continue.');
            return;
        }
        setLoading(true);
        setError('');
        try{
            const response = await axios.post(`${API_BASE_URL}/validate-social-media`, {
                language_id: formData.languageId
            });
            if(response.data?.success){
                // Update profile completion status
                setProfileCompleted(true);
                handleClose();
                // window.location.reload();
            }
        }catch(err){
            console.error('Social media validation failed:', err);
            setError(
                err.response?.data?.message || 
                'Failed to validate social media accounts. Please try again.'
            );
        }finally{
            setLoading(false);
        }
    }, [formData.languageId, verifiedPlatforms, handleClose]);

    // Filter toggle
    const toggleFilters = useCallback(() => {
        setShowFilters(prev => !prev);
    }, []);

    // Navigate to all campaigns page
    const handleViewAllCampaigns = () => {
        navigate('/influencer/all-campaigns');
    };

    // Navigate to best for you campaigns page
    const handleViewAllBestCampaigns = () => {
        navigate('/influencer/best-campaigns');
    };

    // MODALS
    const LanguageModal = useCallback(() => (
        <>
            <div className="pt-6 px-6 pb-2">
                <img
                    src="/images/Logomark.svg"
                    alt="Logo"
                    className="h-8 w-auto mb-10"
                />
                <h2 className="font-semibold text-[28px] sm:text-[32px] leading-tight tracking-tight text-[#0D0D0D]">
                    Select Language
                </h2>
                <p className="mt-2 text-base text-[#0D0D0D]/60 max-w-[90%]">
                    Choose your primary content language to continue.
                </p>
            </div>
            <div className="px-8 py-6 flex flex-col gap-6">
                <div className="min-h-[100px]">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-10 gap-3 text-gray-500">
                            <Loader2 className="animate-spin text-[#2B0A66]" size={32} />
                            <p className="text-sm">Loading languages...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center py-8 text-red-500 text-sm">
                            {error}
                        </div>
                    ) : activeLanguages.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 text-sm">
                            No languages available at the moment.
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-start content-start gap-3">
                            {activeLanguages.map((lang) => {
                                const isSelected = formData.languageId === lang.id;
                                return (
                                    <button
                                        key={lang.id}
                                        onClick={() => selectLanguage(lang.id)}
                                        className={`flex items-center justify-center px-6 py-4 h-12 rounded-full text-base transition-all duration-200 cursor-pointer ${
                                            isSelected
                                                ? 'bg-[#F3ECFF] text-[#2B0A66] font-semibold'
                                                : 'border border-[#F2F4F5] text-[#090A0A] font-normal bg-white hover:border-[#2B0A66]/50'
                                        }`}
                                        aria-pressed={isSelected}
                                    >
                                        {lang.language_name}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
                <div className="pt-36 mt-auto flex items-center justify-end">
                    <div className="flex gap-2">
                        <button
                            onClick={handleBack}
                            className="px-[18px] py-4 h-[56px] border border-[#E7E7E7] rounded-lg bg-white text-[#0D0D0D] font-medium text-base hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                            Back
                        </button>
                        <button
                            onClick={submitLanguage}
                            disabled={!formData.languageId || loading}
                            className={`px-[18px] py-4 h-[56px] rounded-lg text-white font-medium text-base transition-colors ${
                                formData.languageId && !loading
                                    ? 'bg-[#2B0A66] hover:bg-[#1F0748] cursor-pointer'
                                    : 'bg-gray-300 cursor-not-allowed'
                            }`}
                        >
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        </>
    ), [loading, error, activeLanguages, formData.languageId, selectLanguage, handleBack, submitLanguage]);

    const SocialMediaModal = useCallback(() => {
        const hasVerifiedPlatform = Object.values(verifiedPlatforms).some(
            platform => platform?.isVerified === true
        );
        return(
            <>
                <div className="pt-6 px-6 pb-2">
                    <img 
                        src="/images/Logomark.svg" 
                        alt="Logo" 
                        className="h-8 w-auto mb-10" 
                    />
                    <h2 className="font-semibold text-[28px] sm:text-[32px] leading-tight tracking-tight text-[#0D0D0D]">
                        Social Media Platforms
                    </h2>
                    <p className="mt-2 text-base text-[#0D0D0D]/60 max-w-[90%]">
                        Link your social media platforms
                    </p>
                </div>
                <div className="px-10 py-6 flex flex-col gap-6">
                    {error && (
                        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                            <p className="text-sm text-red-600">{error}</p>
                        </div>
                    )}
                    {!hasVerifiedPlatform && (
                        <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                            <p className="text-sm text-green-600">
                                Please connect at least one social media account to continue.
                            </p>
                        </div>
                    )}
                    <div className="">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-10 gap-3 text-gray-500">
                                <Loader2 className="animate-spin text-[#2B0A66]" size={32} />
                                <p className="text-sm">Loading platforms...</p>
                            </div>
                        ) : activePlatforms.length === 0 ? (
                            <div className="text-center py-8 text-gray-500 text-sm">
                                No platforms available at the moment.
                            </div>
                        ) : (
                            <div className="flex flex-wrap justify-start gap-[18.36px] pb-8 pt-0">
                                {activePlatforms.map((platform) => {
                                    const platformStatus = verifiedPlatforms[platform.id];
                                    const isVerified = !!platformStatus?.isVerified;
                                    const username = platformStatus?.username;
                                    const platformError = platformErrors[platform.name.toLowerCase()];
                                    const hasError = !!platformError;
                                    return (
                                        <div 
                                            key={platform.id} 
                                            className="flex flex-col items-center relative"
                                        >
                                            {/* Clickable circle container */}
                                            <div 
                                                onClick={() => {
                                                    if (!isVerified) {
                                                        handleSocialClick(platform);
                                                    } else {
                                                        handleDisconnect(platform.id, platform.name);
                                                    }
                                                }}
                                                className="relative isolate mx-auto flex items-center justify-center gap-[15px] w-[72px] h-[72px] p-[9px] bg-[#F5F5F7] rounded-[42px] cursor-pointer hover:bg-[#EDEDEF] transition-colors duration-200"
                                            >
                                                <div
                                                    className="relative z-[1] w-[54px] h-[43.26px] pointer-events-none"
                                                    style={{
                                                        filter: 'drop-shadow(6px 25.5px 10.5px rgba(77,110,253,0.01)) drop-shadow(3px 15px 9px rgba(77,110,253,0.05)) drop-shadow(1.5px 6px 6px rgba(77,110,253,0.09)) drop-shadow(0px 1.5px 3px rgba(77,110,253,0.1))'
                                                    }}
                                                >
                                                    <img
                                                        src={platform.icon}
                                                        alt={`${platform.name} icon`}
                                                        className="absolute top-[18px] left-[1px] w-32 h-24 -mt-8 object-contain"
                                                        onError={(e) => e.target.style.display = 'none'}
                                                    />
                                                </div>
                                                {/* Status indicator - X for verified, ! for error, nothing for default */}
                                                {(isVerified || hasError) && (
                                                    <div className={`group/icon absolute z-[2] left-[51.28px] top-[2px] w-[20px] h-[20px] rounded-[10px] shadow-[0px_0px_4px_rgba(0,0,0,0.12)] flex items-center justify-center transition-all duration-200 ${
                                                        hasError ? 'bg-white pointer-events-auto cursor-help' : 'bg-white pointer-events-none'
                                                    }`}>
                                                        {isVerified ? (
                                                            <X size={12} className="text-[#181D27]" strokeWidth={3} />
                                                        ) : hasError ? (
                                                            <>
                                                                <AlertCircle size={12} className="text-red-600" strokeWidth={3} />
                                                                {/* Error tooltip - shown on hover over the icon */}
                                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 px-3 py-2 bg-gray-900 text-white text-[9px] rounded-lg opacity-0 invisible group-hover/icon:opacity-100 group-hover/icon:visible transition-all duration-200 z-50 pointer-events-none">
                                                                    <div className="relative">
                                                                        {platformError}
                                                                        {/* Arrow */}
                                                                        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                                                                            <div className="border-4 border-transparent border-t-gray-900"></div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        ) : null}
                                                    </div>
                                                )}
                                            </div>
                                            {/* Name + username */}
                                            <div className="text-center mt-2">
                                                <div className="flex items-center gap-1 justify-center">
                                                    <span className={`block text-[10px] font-medium ${
                                                        hasError 
                                                            ? 'text-red-500' 
                                                            : isVerified 
                                                                ? 'text-[#00A63E]' 
                                                                : 'text-gray-400'
                                                    }`}>
                                                        {platform.name}
                                                    </span>
                                                </div>
                                                {/* Username for verified accounts */}
                                                {isVerified && username && !hasError && (
                                                    <span className="block text-[9px] text-gray-500 mt-0.5">
                                                        @{username}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                    <div className="pt-36 mt-auto flex items-center justify-end">
                        <div className="flex gap-2">
                            <button
                                onClick={handleBack}
                                className="px-[18px] py-4 h-[56px] border border-[#E7E7E7] rounded-lg bg-white text-[#0D0D0D] font-medium text-base hover:bg-gray-50 transition-colors cursor-pointer"
                            >
                                Back
                            </button>
                            <button
                                onClick={submitSocialMedia}
                                disabled={!hasVerifiedPlatform || loading}
                                className={`px-[18px] py-4 h-[56px] rounded-lg text-white font-medium text-base transition-colors flex items-center gap-2 ${
                                    hasVerifiedPlatform && !loading
                                        ? 'bg-[#2B0A66] hover:bg-[#1F0748] cursor-pointer'
                                        : 'bg-gray-300 cursor-not-allowed'
                                }`}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin w-4 h-4" />
                                        <span>Submitting...</span>
                                    </>
                                ) : (
                                    'Submit'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }, [
        loading, 
        error, 
        activePlatforms, 
        verifiedPlatforms,
        platformErrors,
        handleSocialClick, 
        handleDisconnect, 
        handleBack,
        submitSocialMedia
    ]);

    const AuthorizeModal = useCallback(() => (
        <>
            <div className="pt-6 px-6 pb-2">
                <img
                    src="/images/Logomark.svg"
                    alt="Logo"
                    className="h-8 w-auto mb-10"
                />
                <h2 className="font-semibold text-[28px] sm:text-[32px] leading-tight tracking-tight text-[#0D0D0D]">
                    Connect {formData.platformName}
                </h2>
                <p className="mt-2 text-base text-[#0D0D0D]/60 max-w-[90%]">
                    Follow these steps to authorize your account
                </p>
            </div>
            <div className="px-8 py-6 flex flex-col gap-6 overflow-y-auto max-h-[calc(100vh-300px)]">
                {formData.guideImage && (
                    <div className="w-full flex rounded-lg items-center justify-center shrink-0 bg-[#F3F3F3]">
                        <img
                            src={formData.guideImage}
                            alt={`${formData.platformName} Guide`}
                            className="object-contain rounded-lg max-h-[60px] sm:max-h-[80px] md:max-h-[100px] lg:max-h-[140px] w-auto py-8"
                            onError={(e) => { e.target.style.display = "none"; }}
                        />
                    </div>
                )}
                <div className="flex flex-col gap-3">
                    <h3 className="font-bold text-[18px] text-[#0D0D0D]">
                        Authorization Guide
                    </h3>
                    <div className="bg-[#F9F9F9] rounded-[12px] p-5 flex flex-col gap-4">
                        {formData.guideSteps && formData.guideSteps.length > 0 ? (
                            formData.guideSteps.map((text, idx) => (
                                <div key={idx} className="flex items-start gap-3">
                                    <div className="w-5 h-5 rounded-full bg-[#ECFDF3] flex items-center justify-center shrink-0 mt-[2px]">
                                        <Check size={12} className="text-[#00A63E]" strokeWidth={3} />
                                    </div>
                                    <span className="text-[14px] leading-snug text-[#0D0D0D] font-medium">
                                        {text}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <span className="text-sm text-gray-500">
                                No guides available for this platform.
                            </span>
                        )}
                    </div>
                </div>
                {error && (
                    <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-red-600">{error}</p>
                    </div>
                )}
                <div className="mt-auto pt-4 flex items-center justify-end border-t border-gray-100">
                    <div className="flex gap-3">
                        <button
                            onClick={handleBack}
                            disabled={loading}
                            className="px-8 py-3 h-[48px] border border-[#E7E7E7] rounded-xl bg-white text-[#0D0D0D] font-medium text-base hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                        >
                            Back
                        </button>
                        <button
                            onClick={submitAuthorize}
                            disabled={loading}
                            className={`px-10 py-3 h-[48px] rounded-xl text-white font-medium text-base shadow-sm transition-colors flex items-center gap-2 ${
                                loading
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-[#2B0A66] hover:bg-[#1F0748] cursor-pointer'
                            }`}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin w-4 h-4" />
                                    <span>Authorizing...</span>
                                </>
                            ) : (
                                'Authorize'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </>
    ), [formData, loading, error, handleBack, submitAuthorize]);

    const modalContentMap = {
        [STEPS.LANGUAGE]: LanguageModal,
        [STEPS.SOCIAL]: SocialMediaModal,
        [STEPS.AUTHORIZE]: AuthorizeModal
    };

    const CurrentModalContent = modalContentMap[currentStep];

    return (
        <div className="bg-[#F8F8F8] font-sans">
            <main className="max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-8 px-4 sm:px-6 lg:px-8">
                {/* Tabs and Filter Section */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 bg-[#F8F8F8] rounded-xl w-fit" role="tablist">
                        <button
                            onClick={() => setActiveTab(TABS.CAMPAIGNS)}
                            className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-lg text-sm sm:text-base font-medium transition-all cursor-pointer ${
                                activeTab === TABS.CAMPAIGNS
                                    ? 'bg-white text-[#0D0D0D] shadow-sm'
                                    : 'text-[#666666] hover:text-[#0D0D0D]'
                            }`}
                            role="tab"
                            aria-selected={activeTab === TABS.CAMPAIGNS}
                        >
                            <Search className="w-4 h-4" aria-hidden="true" />
                            <span>Campaigns</span>
                        </button>
                        <button
                            onClick={() => setActiveTab(TABS.MY_CAMPAIGNS)}
                            className={`px-4 sm:px-6 py-2.5 rounded-lg text-sm sm:text-base font-medium transition-all cursor-pointer ${
                                activeTab === TABS.MY_CAMPAIGNS
                                    ? 'bg-white text-[#0D0D0D] shadow-sm'
                                    : 'text-[#666666] hover:text-[#0D0D0D]'
                            }`}
                            role="tab"
                            aria-selected={activeTab === TABS.MY_CAMPAIGNS}
                        >
                            My Campaigns
                        </button>
                    </div>
                    <button
                        onClick={toggleFilters}
                        className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 border border-[#E7E7E7] rounded-lg hover:bg-gray-50 transition-all text-sm sm:text-base font-medium bg-white w-fit cursor-pointer"
                        aria-label="Toggle filters"
                        aria-expanded={showFilters}
                    >
                        <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                        <span>Filters</span>
                    </button>
                </div>
                
                {/* Banner - Only show if profile is NOT completed */}
                {!profileCompleted && !profileLoading && (
                    <div className="relative w-full max-w-[755px] h-auto sm:h-[160px] rounded-2xl overflow-hidden shadow-xl mb-6 sm:mb-8">
                        <div className="absolute inset-0 bg-gradient-to-r from-[#2B0A66] to-[#1F0748]" />
                        <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-white opacity-5 rounded-full blur-3xl" />
                        <div className="absolute bottom-[-20px] left-[-20px] w-40 h-40 bg-purple-300 opacity-10 rounded-full blur-2xl" />
                        <div className="relative h-full flex items-center px-6 sm:px-8 py-6 z-10">
                            <div className="flex flex-col justify-center h-full max-w-full sm:max-w-[320px] gap-3 sm:gap-4">
                                <div>
                                    <h3 className="text-white text-base sm:text-lg font-bold leading-tight">
                                        Almost there! Finish your profile to get verified.
                                    </h3>
                                    <p className="text-purple-100 text-xs mt-2 font-medium opacity-90">
                                        Verification helps keep your account safe and trusted.
                                    </p>
                                </div>
                                <button
                                    onClick={handleStartProfile}
                                    className="w-fit px-5 py-2.5 rounded-full bg-white text-[#2B0A66] text-xs font-bold hover:bg-gray-50 active:scale-95 transition-all shadow-md cursor-pointer"
                                >
                                    Complete profile
                                </button>
                            </div>
                        </div>
                        <img
                            src="/images/pr.svg"
                            alt=""
                            className="absolute right-4 sm:left-[592px] top-[1px] w-[120px] h-[120px] sm:w-[163px] sm:h-[163px] mix-blend-overlay pointer-events-none opacity-50 sm:opacity-100"
                            aria-hidden="true"
                        />
                        <img
                            src="/images/hourglass.svg"
                            alt=""
                            className="hidden sm:block absolute left-[87.42%] top-1/2 -translate-y-1/2 h-[55px] w-auto animate-pulse"
                            aria-hidden="true"
                        />
                    </div>
                )}

                {/* Tab Content */}
                <div 
                    id="campaigns-panel" 
                    role="tabpanel" 
                    hidden={activeTab !== TABS.CAMPAIGNS}
                >
                    {activeTab === TABS.CAMPAIGNS && (
                        <>
                            {/* Available Campaigns Section - 2 Rows with View All */}
                            <section className="mb-10">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-xl font-bold text-gray-900">Available Campaigns</h2>
                                    {campaigns.length > displayedCampaigns.length && (
                                        <button
                                            onClick={handleViewAllCampaigns}
                                            className="flex items-center gap-1 text-[#2B0A66] hover:text-[#1F0748] font-medium text-sm transition-colors group cursor-pointer"
                                        >
                                            <span>View All</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                        </button>
                                    )}
                                </div>
                                {campaignsLoading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2 className="animate-spin text-[#2B0A66]" size={40} />
                                    </div>
                                ) : displayedCampaigns.length === 0 ? (
                                    <div className="text-center py-12 bg-white rounded-xl">
                                        <p className="text-gray-500">No campaigns available at the moment</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {displayedCampaigns.map((campaign) => (
                                            <CampaignCard key={campaign.id} data={campaign} />
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Best For You Section - 2 Rows with View All */}
                            {displayedBestCampaigns.length > 0 && (
                                <section className="mb-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-xl font-bold text-gray-900">Best for You</h2>
                                        {bestCampaigns.length > displayedBestCampaigns.length && (
                                            <button
                                                onClick={handleViewAllBestCampaigns}
                                                className="flex items-center gap-1 text-[#2B0A66] hover:text-[#1F0748] font-medium text-sm transition-colors group cursor-pointer"
                                            >
                                                <span>View All</span>
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {displayedBestCampaigns.map((campaign) => (
                                            <CampaignCard key={campaign.id} campaign={campaign} />
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    )}
                </div>
                
                <div 
                    id="my-campaigns-panel" 
                    role="tabpanel" 
                    hidden={activeTab !== TABS.MY_CAMPAIGNS}
                >
                    {activeTab === TABS.MY_CAMPAIGNS && (
                        <section>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">My Campaigns</h2>
                            {campaignsLoading ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="animate-spin text-[#2B0A66]" size={40} />
                                </div>
                            ) : myCampaigns.length === 0 ? (
                                <div className="text-center py-12 bg-white rounded-xl">
                                    <p className="text-gray-500">You haven't joined any campaigns yet</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {myCampaigns.map((campaign) => (
                                        <CampaignCard key={campaign.id} campaign={campaign} />
                                    ))}
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </main>
            {/* Modal */}
            {CurrentModalContent && (
                <Modal
                    isOpen={true}
                    onClose={handleClose}
                    size="lg"
                    backgroundImage={ModalImgOne}
                >
                    <CurrentModalContent />
                </Modal>
            )}
            <FilterPanel 
                isOpen={showFilters}
                onClose={toggleFilters}
                onApplyFilters={handleApplyFilters}
                activeFilters={activeFilters}
            />
        </div>
    );
};
export default Dashboard;