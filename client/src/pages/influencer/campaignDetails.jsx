import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from "../../utils/axios";
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import Modal from "../../components/influencer/ui/modal";
import ModalImgOne from "../../assets/images/influencer/common/modal1.svg";
import { 
    Loader2, 
    ChevronLeft, 
    Calendar, 
    Users, 
    FileText, 
    Image as ImageIcon, 
    Video, 
    FileCode, 
    ExternalLink,
    AlertCircle,
    CheckCircle2,
    Clock,
    DollarSign,
    Target,
    Megaphone
} from 'lucide-react';

const CampaignDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [campaign, setCampaign] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedPlatform, setSelectedPlatform] = useState(null);
    const [selectedLanguage, setSelectedLanguage] = useState(null);
    
    // Application modal state
    const [showApplicationModal, setShowApplicationModal] = useState(false);
    const [selectedCombinations, setSelectedCombinations] = useState([]);
    const [applyingCampaign, setApplyingCampaign] = useState(false);
    
    // User's connected platforms and languages
    const [userPlatforms, setUserPlatforms] = useState([]);
    const [userLanguages, setUserLanguages] = useState([]);
    const [loadingUserData, setLoadingUserData] = useState(false);

    useEffect(() => {
        fetchCampaignDetails();
        fetchUserPlatformsAndLanguages();
    }, [id]);

    const fetchUserPlatformsAndLanguages = async () => {
        try {
            setLoadingUserData(true);
            const platformsResponse = await axios.get(`${API_BASE_URL}/socialmedia/accounts`);
            if(platformsResponse.data?.success){
                const connectedPlatforms = Object.keys(platformsResponse.data.data);
                setUserPlatforms(connectedPlatforms);
            }
        } catch (err) {
            console.error('Error fetching user data:', err);
        } finally {
            setLoadingUserData(false);
        }
    };

    const fetchCampaignDetails = async () => {
        try {
            setLoading(true);
            setError('');
            const response = await axios.get(`${API_BASE_URL}/campaigns/${id}`);
            
            if (response.data?.success) {
                const campaignData = response.data.data;
                setCampaign(campaignData);
                
                // Set default platform and language selections
                if (campaignData.platforms?.length > 0) {
                    setSelectedPlatform(campaignData.platforms[0].id);
                }
                if (campaignData.languages?.length > 0) {
                    setSelectedLanguage(campaignData.languages[0].id);
                }
            }
        } catch (err) {
            console.error('Error fetching campaign details:', err);
            setError(err.response?.data?.message || 'Failed to load campaign details. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleApplyNow = () => {
        // Check if user has connected platforms
        if (userPlatforms.length === 0) {
            alert('Please connect at least one social media platform before applying to campaigns.');
            navigate('/profile'); // Redirect to profile page
            return;
        }
        
        setShowApplicationModal(true);
    };

    const handleCloseModal = () => {
        setShowApplicationModal(false);
        setSelectedCombinations([]);
    };

    const toggleCombination = (platformId, languageId) => {
        const combinationKey = `${platformId}_${languageId}`;
        
        setSelectedCombinations(prev => {
            if (prev.includes(combinationKey)) {
                return prev.filter(key => key !== combinationKey);
            } else {
                return [...prev, combinationKey];
            }
        });
    };

    const handleSubmitApplication = async () => {
        if (selectedCombinations.length === 0) {
            alert('Please select at least one platform-language combination');
            return;
        }

        try {
            setApplyingCampaign(true);
            
            const applicationData = {
                campaign_id: id,
                platform_language_combinations: selectedCombinations
            };

            const response = await axios.post(`${API_BASE_URL}/campaigns/${id}/apply`, applicationData);

            if (response.data?.success) {
                alert('Application submitted successfully!');
                handleCloseModal();
                fetchCampaignDetails(); // Refresh campaign details
            }
        } catch (err) {
            console.error('Error submitting application:', err);
            alert(err.response?.data?.message || 'Failed to submit application. Please try again.');
        } finally {
            setApplyingCampaign(false);
        }
    };

    // Filter platforms and languages that the user has access to
    const getAvailablePlatforms = () => {
        if (!campaign?.platforms) return [];
        
        return campaign.platforms.filter(platform => 
            userPlatforms.includes(platform.id.toString())
        );
    };

    const getAvailableLanguages = () => {
        if (!campaign?.languages) return [];
        
        // If no language preference is set, show all campaign languages
        if (userLanguages.length === 0) {
            return campaign.languages;
        }
        
        // Filter to only show languages user knows
        return campaign.languages.filter(language => 
            userLanguages.includes(language.id.toString())
        );
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'active': { color: 'bg-green-100 text-green-700', icon: CheckCircle2, label: 'Active' },
            'draft': { color: 'bg-gray-100 text-gray-700', icon: FileText, label: 'Draft' },
            'completed': { color: 'bg-blue-100 text-blue-700', icon: CheckCircle2, label: 'Completed' },
            'paused': { color: 'bg-yellow-100 text-yellow-700', icon: Clock, label: 'Paused' }
        };
        
        const config = statusConfig[status] || statusConfig['draft'];
        const Icon = config.icon;
        
        return (
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${config.color}`}>
                <Icon className="w-4 h-4" />
                {config.label}
            </span>
        );
    };

    const getParticipationStatusBadge = (status) => {
        if (!status) return null;
        
        const statusConfig = {
            'pending': { color: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
            'accepted': { color: 'bg-green-100 text-green-700', label: 'Accepted' },
            'rejected': { color: 'bg-red-100 text-red-700', label: 'Rejected' },
            'completed': { color: 'bg-blue-100 text-blue-700', label: 'Completed' }
        };
        
        const config = statusConfig[status] || { color: 'bg-gray-100 text-gray-700', label: status };
        
        return (
            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${config.color}`}>
                {config.label}
            </span>
        );
    };

    const getFileIcon = (type) => {
        switch (type) {
            case 'image': return ImageIcon;
            case 'video': return Video;
            case 'pdf': return FileCode;
            case 'link': return ExternalLink;
            default: return FileText;
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    };

    const getCurrentPricingTiers = () => {
        if (!campaign?.pricing_tiers?.formatted || !selectedPlatform || !selectedLanguage) {
            return null;
        }

        const compositeKey = `${selectedPlatform}_${selectedLanguage}`;
        return campaign.pricing_tiers.formatted[compositeKey];
    };

    if (loading) {
        return (
            <div className="bg-[#F8F8F8] min-h-screen font-sans">
                <main className="max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-8 px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <Loader2 className="animate-spin text-[#2B0A66] mx-auto mb-4" size={40} />
                            <p className="text-gray-500">Loading campaign details...</p>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    if (error || !campaign) {
        return (
            <div className="bg-[#F8F8F8] min-h-screen font-sans">
                <main className="max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-8 px-4 sm:px-6 lg:px-8">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors cursor-pointer"
                    >
                        <ChevronLeft className="w-5 h-5" />
                        <span className="font-medium">Back</span>
                    </button>
                    
                    <div className="bg-white rounded-xl p-8 text-center">
                        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                            {error || 'Campaign not found'}
                        </h3>
                        <p className="text-gray-500 mb-6">
                            The campaign you're looking for doesn't exist or has been removed.
                        </p>
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="px-6 py-2.5 bg-[#2B0A66] hover:bg-[#1F0748] text-white rounded-lg font-medium transition-colors cursor-pointer"
                        >
                            Back to Dashboard
                        </button>
                    </div>
                </main>
            </div>
        );
    }

    const currentPricingTiers = getCurrentPricingTiers();
    const availablePlatforms = getAvailablePlatforms();
    const availableLanguages = getAvailableLanguages();

    return (
        <div className="bg-[#F8F8F8] min-h-screen font-sans">
            <main className="max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-8 px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors cursor-pointer"
                    >
                        <ChevronLeft className="w-5 h-5" />
                        <span className="font-medium">Back</span>
                    </button>
                    
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="flex-1">
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                {campaign.title}
                            </h1>
                            <p className="text-lg text-gray-600 mb-3">
                                {campaign.organization_name}
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                {getStatusBadge(campaign.campaign_status)}
                                {campaign.my_participation?.status && 
                                    getParticipationStatusBadge(campaign.my_participation.status)
                                }
                            </div>
                        </div>
                        
                        {!campaign.my_participation && !campaign.is_full && (
                            <button
                                onClick={handleApplyNow}
                                className="px-6 py-3 bg-[#2B0A66] hover:bg-[#1F0748] text-white rounded-lg font-medium transition-colors shadow-md"
                            >
                                Apply Now
                            </button>
                        )}
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Main Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Overview */}
                        <div className="bg-white rounded-xl p-6 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Overview</h2>
                            <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                                {campaign.overview}
                            </p>
                        </div>

                        {/* Deliverables */}
                        {campaign.deliverables?.items?.length > 0 && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-[#2B0A66]" />
                                    Deliverables ({campaign.deliverables.count})
                                </h2>
                                <ul className="space-y-3">
                                    {campaign.deliverables.items.map((item, index) => (
                                        <li key={index} className="flex items-start gap-3">
                                            <div className="w-6 h-6 rounded-full bg-[#F3ECFF] flex items-center justify-center shrink-0 mt-0.5">
                                                <CheckCircle2 className="w-4 h-4 text-[#2B0A66]" />
                                            </div>
                                            <span className="text-gray-700">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Guidelines */}
                        {campaign.guidelines?.length > 0 && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Megaphone className="w-5 h-5 text-[#2B0A66]" />
                                    Guidelines
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {campaign.guidelines.map((guideline, index) => (
                                        <div key={index} className="bg-gray-50 rounded-lg p-4">
                                            <p className="text-sm font-medium text-gray-500 mb-1">
                                                {guideline.label}
                                            </p>
                                            <p className="text-gray-900 font-semibold">
                                                {guideline.value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Pricing Tiers */}
                        {campaign.pricing_tiers?.formatted && Object.keys(campaign.pricing_tiers.formatted).length > 0 && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-[#2B0A66]" />
                                    Pricing Tiers
                                </h2>
                                
                                {/* Platform & Language Selector */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Platform
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {campaign.platforms.map((platform) => (
                                                <button
                                                    key={platform.id}
                                                    onClick={() => setSelectedPlatform(platform.id)}
                                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                                                        selectedPlatform === platform.id
                                                            ? 'border-[#2B0A66] bg-[#F3ECFF]'
                                                            : 'border-gray-200 hover:border-gray-300'
                                                    }`}
                                                >
                                                    {platform.icon_url && (
                                                        <img 
                                                            src={platform.icon_url} 
                                                            alt={platform.name}
                                                            className="w-5 h-5 object-contain"
                                                        />
                                                    )}
                                                    <span className="text-sm font-medium">{platform.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Language
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {campaign.languages.map((language) => (
                                                <button
                                                    key={language.id}
                                                    onClick={() => setSelectedLanguage(language.id)}
                                                    className={`px-4 py-2 rounded-lg border-2 transition-all ${
                                                        selectedLanguage === language.id
                                                            ? 'border-[#2B0A66] bg-[#F3ECFF]'
                                                            : 'border-gray-200 hover:border-gray-300'
                                                    }`}
                                                >
                                                    <span className="text-sm font-medium">{language.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Pricing Tiers Table */}
                                {currentPricingTiers && (
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="bg-gray-50">
                                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                                        Views
                                                    </th>
                                                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                                        Payment
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200">
                                                {currentPricingTiers.tiers.map((tier, index) => (
                                                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                                                        <td className="px-4 py-3 text-gray-900">
                                                            {parseInt(tier.views).toLocaleString()} views
                                                        </td>
                                                        <td className="px-4 py-3 text-gray-900 font-semibold">
                                                            {formatCurrency(tier.payment)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Attachments */}
                        {campaign.attachments?.length > 0 && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-[#2B0A66]" />
                                    Attachments ({campaign.attachments.length})
                                </h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {campaign.attachments.map((attachment, index) => {
                                        const Icon = getFileIcon(attachment.type);

                                        return (
                                            <div
                                                key={index}
                                                className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                                            >
                                                {/* File Icon */}
                                                <div className="w-10 h-10 rounded-lg bg-[#F3ECFF] flex items-center justify-center shrink-0">
                                                    <Icon className="w-5 h-5 text-[#2B0A66]" />
                                                </div>

                                                {/* File Info */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">
                                                        {attachment.label || attachment.filename || 'Attachment'}
                                                    </p>

                                                    {attachment.size && (
                                                        <p className="text-xs text-gray-500">
                                                            {(attachment.size / 1024 / 1024).toFixed(2)} MB
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Clickable link icon ONLY */}
                                                <a
                                                    href={attachment.url || attachment.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-gray-400 hover:text-[#2B0A66] transition-colors"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                </a>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Column - Sidebar */}
                    <div className="space-y-6">
                        {/* Quick Info */}
                        <div className="bg-white rounded-xl p-6 shadow-sm">
                            <h3 className="font-bold text-gray-900 mb-4">Campaign Details</h3>
                            
                            <div className="space-y-4">
                                {/* Content Type */}
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Content Type</p>
                                    <p className="text-gray-900 font-semibold capitalize">
                                        {campaign.content_type}
                                    </p>
                                </div>

                                {/* Duration */}
                                {campaign.duration && (
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Duration</p>
                                        <p className="text-gray-900 font-semibold">
                                            {campaign.duration}
                                        </p>
                                    </div>
                                )}

                                {/* Timeline */}
                                <div>
                                    <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        Timeline
                                    </p>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Start:</span>
                                            <span className="text-gray-900 font-medium">
                                                {new Date(campaign.timeline.start).toLocaleDateString('en-US', { 
                                                    month: 'short', 
                                                    day: 'numeric', 
                                                    year: 'numeric' 
                                                })}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">End:</span>
                                            <span className="text-gray-900 font-medium">
                                                {new Date(campaign.timeline.end).toLocaleDateString('en-US', { 
                                                    month: 'short', 
                                                    day: 'numeric', 
                                                    year: 'numeric' 
                                                })}
                                            </span>
                                        </div>
                                        {campaign.timeline.deadline && (
                                            <div className="flex justify-between pt-2 border-t border-gray-200">
                                                <span className="text-gray-600">Deadline:</span>
                                                <span className="text-red-600 font-semibold">
                                                    {campaign.timeline.deadline_formatted}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Participants */}
                                <div>
                                    <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                                        <Users className="w-4 h-4" />
                                        Participants
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <span className="text-2xl font-bold text-[#2B0A66]">
                                            {campaign.participants.acceptance_ratio}
                                        </span>
                                        {campaign.participants.slots_remaining !== null && (
                                            <span className="text-sm text-gray-600">
                                                {campaign.participants.slots_remaining} slots left
                                            </span>
                                        )}
                                    </div>
                                    {campaign.is_full && (
                                        <p className="text-sm text-red-600 mt-2">Campaign is full</p>
                                    )}
                                </div>

                                {/* Category */}
                                {campaign.category && (
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Category</p>
                                        <span className="inline-block px-3 py-1 bg-gray-100 rounded-full text-sm font-medium text-gray-700">
                                            {campaign.category.category_name}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Platforms & Languages */}
                        <div className="bg-white rounded-xl p-6 shadow-sm">
                            <h3 className="font-bold text-gray-900 mb-4">Platforms & Languages</h3>
                            
                            {/* Platforms */}
                            <div className="mb-4">
                                <p className="text-sm text-gray-500 mb-2">Platforms</p>
                                <div className="flex flex-wrap gap-2">
                                    {campaign.platforms.map((platform) => (
                                        <div 
                                            key={platform.id}
                                            className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg"
                                        >
                                            {platform.icon_url && (
                                                <img 
                                                    src={platform.icon_url} 
                                                    alt={platform.name}
                                                    className="w-5 h-5 object-contain"
                                                />
                                            )}
                                            <span className="text-sm font-medium text-gray-700">
                                                {platform.name}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Languages */}
                            <div>
                                <p className="text-sm text-gray-500 mb-2">Languages</p>
                                <div className="flex flex-wrap gap-2">
                                    {campaign.languages.map((language) => (
                                        <span 
                                            key={language.id}
                                            className="px-3 py-1 bg-gray-100 rounded-full text-sm font-medium text-gray-700"
                                        >
                                            {language.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Budget */}
                        {campaign.budget && (
                            <div className="bg-gradient-to-br from-[#2B0A66] to-[#1F0748] rounded-xl p-6 shadow-sm text-white">
                                <h3 className="font-bold mb-4 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5" />
                                    Campaign Budget
                                </h3>
                                <div className="text-3xl font-bold mb-2">
                                    {formatCurrency(campaign.budget.total)}
                                </div>
                                <p className="text-sm text-purple-200">
                                    Total budget in {campaign.budget.currency}
                                </p>
                            </div>
                        )}

                        {/* Target Audience */}
                        {campaign.target_audience && (
                            <div className="bg-white rounded-xl p-6 shadow-sm">
                                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Target className="w-5 h-5 text-[#2B0A66]" />
                                    Target Audience
                                </h3>
                                <div className="text-sm text-gray-700">
                                    {typeof campaign.target_audience === 'string' 
                                        ? campaign.target_audience 
                                        : JSON.stringify(campaign.target_audience, null, 2)}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            {/* Application Modal */}
            <Modal
                isOpen={showApplicationModal}
                onClose={handleCloseModal}
                size="lg"
                backgroundImage={ModalImgOne}
            >
                <div className="pt-20 mt-10 px-8 pb-8 ">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Apply to Campaign</h2>
                    <p className="text-gray-600 mb-6">
                        Select the platform-language combinations you want to participate in
                    </p>
                    {/* Show warning if user has no matching platforms */}
                    {availablePlatforms.length === 0 && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                            <div className="flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-yellow-800 mb-1">
                                        No connected platforms match this campaign
                                    </p>
                                    <p className="text-sm text-yellow-700">
                                        This campaign requires platforms you haven't connected yet. Please connect 
                                        {campaign.platforms.map(p => ` ${p.name}`).join(',')} from your profile.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                    {/* Show warning if user has no matching languages */}
                    {availableLanguages.length === 0 && userLanguages.length > 0 && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                            <div className="flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-yellow-800 mb-1">
                                        No matching languages found
                                    </p>
                                    <p className="text-sm text-yellow-700">
                                        This campaign requires languages you haven't selected in your preferences.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                        {availablePlatforms.map((platform) => (
                            <div key={platform.id} className="border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-3">
                                    {platform.icon_url && (
                                        <img 
                                            src={platform.icon_url} 
                                            alt={platform.name}
                                            className="w-6 h-6 object-contain"
                                        />
                                    )}
                                    <h3 className="font-semibold text-gray-900">{platform.name}</h3>
                                </div>
                                <div className="space-y-2">
                                    {availableLanguages.map((language) => {
                                        const combinationKey = `${platform.id}_${language.id}`;
                                        const isSelected = selectedCombinations.includes(combinationKey);
                                        const pricingTiers = campaign.pricing_tiers?.formatted?.[combinationKey];

                                        return (
                                            <label
                                                key={language.id}
                                                className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                                    isSelected
                                                        ? 'border-[#2B0A66] bg-[#F3ECFF]'
                                                        : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => toggleCombination(platform.id, language.id)}
                                                        className="w-4 h-4 text-[#2B0A66] rounded focus:ring-[#2B0A66]"
                                                    />
                                                    <span className="font-medium text-gray-900">
                                                        {language.name}
                                                    </span>
                                                </div>

                                                {pricingTiers && (
                                                    <div className="text-sm text-gray-600">
                                                        {pricingTiers.tiers.length} pricing tier{pricingTiers.tiers.length > 1 ? 's' : ''}
                                                    </div>
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
                        <button
                            onClick={handleCloseModal}
                            className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmitApplication}
                            disabled={selectedCombinations.length === 0 || applyingCampaign || availablePlatforms.length === 0}
                            className="px-6 py-2 bg-[#2B0A66] hover:bg-[#1F0748] text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {applyingCampaign && <Loader2 className="w-4 h-4 animate-spin" />}
                            {applyingCampaign ? 'Submitting...' : 'Submit Application'}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CampaignDetails;