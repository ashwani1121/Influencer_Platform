import InstagramIcon from '../../assets/images/socialMediaIcon/insta-icon.svg';
import FbIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import YoutubeIcon from '../../assets/images/socialMediaIcon/fb-icon.svg';
import axios from 'axios';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import DescriptionIcon from '../../assets/images/influencer/campaign/description-icon.svg';
import DeliverablesIcon from '../../assets/images/influencer/campaign/deliverables-icon.svg';
import AttachmentIcon from '../../assets/images/influencer/campaign/attachment-icon.svg';
import PdfIcon from '../../assets/images/influencer/campaign/pdf-icon.svg';
import VideoIcon from '../../assets/images/influencer/campaign/video-icon.svg';
import DriveIcon from '../../assets/images/influencer/campaign/drive-icon.svg';
import CheckBoxTickIcon from '../../assets/images/influencer/campaign/check-icon.svg';
import CampaignCard from "../../components/influencer/ui/campaignCard";
import { useNavigate, useParams } from 'react-router-dom';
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
import PricingCharts from '../../components/influencer/ui/pricingCharts';

function CampaignDetail() {

    const { id } = useParams();
    const navigate = useNavigate();
    const [campaign, setCampaign] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedPlatform, setSelectedPlatform] = useState(null);
    const [selectedLanguage, setSelectedLanguage] = useState(null);
    const [timeTab, setTimeTab] = useState("today");

    const [userPlatforms, setUserPlatforms] = useState([]);
    const [userLanguages, setUserLanguages] = useState([]);
    const [loadingUserData, setLoadingUserData] = useState(false);

    // Application modal state
    const [showApplicationModal, setShowApplicationModal] = useState(false);
    const [selectedCombinations, setSelectedCombinations] = useState([]);
    const [applyingCampaign, setApplyingCampaign] = useState(false);

    const groupedAttachments = (() => {
        const files = [];
        const images = [];
        const videos = [];
        const audio = [];
        const links = [];

        (campaign?.attachments || []).forEach(att => {
            const type = att.type?.toLowerCase();

            if (type === "link") {
                links.push(att);
                return;
            }

            if (type === "image") {
                images.push(att);
                return;
            }

            if (type === "video") {
                videos.push(att);
                return;
            }

            if (type === "audio") {
                audio.push(att);
                return;
            }

            if (type === "pdf" || type === "file") {
                files.push(att);
                return;
            }

            // fallback if type missing
            const name = att.filename?.toLowerCase() || "";

            if (/\.(png|jpg|jpeg|webp|gif)$/.test(name)) images.push(att);
            else if (/\.(mp4|mov|webm)$/.test(name)) videos.push(att);
            else if (/\.(mp3|wav)$/.test(name)) audio.push(att);
            else files.push(att);
        });

        return { files, images, videos, audio, links };
    })();

    const getPlatformIcon = (name) => {
        if (!name) return null;

        const n = name.toLowerCase();

        if (n.includes("instagram")) return InstagramIcon;
        if (n.includes("facebook")) return FbIcon;
        if (n.includes("youtube")) return YoutubeIcon;

        return null;
    };

    useEffect(() => {
        fetchCampaignDetails();
        fetchUserPlatformsAndLanguages();
    }, [id]);

    const fetchUserPlatformsAndLanguages = async () => {
        try {
            setLoadingUserData(true);
            const platformsResponse = await axios.get(`${import.meta.env.VITE_API_URL}/socialmedia/accounts`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('accessToken')}`
                }
            });
            if (platformsResponse.data?.success) {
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
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/campaigns/${id}`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`
                }
            });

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

            const response = await axios.post(`${API_URL}/campaigns/${id}/apply`, applicationData);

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

    return (
        <div className="min-h-screen bg-[#F8F8F8] font-poppins">
            <div className='pt-30 max-w-[1440px] mx-auto px-6 sm:px-6 lg:px-8 pb-10'>
                <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6 sm:mb-8" aria-label="Breadcrumb">
                    <span className="hover:text-gray-700 cursor-pointer">Campaigns</span>
                    <svg
                        className="w-3 h-3 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9 5l7 7-7 7"
                        />
                    </svg>
                    <span className="text-[#6B4EFF] font-semibold">{campaign?.title}</span>
                </nav>
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors cursor-pointer"
                >
                    <ChevronLeft className="w-5 h-5" />
                    <span className="font-medium">Back</span>
                </button>
                <div className="container  bg-white rounded-t-[16px] p-2 lg:p-5 px-2 lg:px-10">
                    {/* --- Header Section --- */}
                    <div className="w-full relative shrink-0">
                        <div className="py-3">

                            {/* HEADER ROW */}
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 w-full">

                                {/* LEFT: title */}
                                <div className="min-w-0">
                                    <h3 className="font-semibold text-[20px] sm:text-[24px] md:text-[28px] leading-tight text-black truncate">
                                        {campaign?.title || ""}
                                    </h3>

                                    <h6 className="font-medium text-[13px] sm:text-[14px] leading-[20px] text-black truncate mt-1 opacity-50">
                                        {campaign?.organization_name || ""}
                                    </h6>
                                </div>

                                {/* RIGHT: platform icons */}
                                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap sm:justify-end max-w-full sm:max-w-[45%]">
                                    {campaign.platforms?.map((p) => {
                                        const localIcon = getPlatformIcon(p.name);

                                        return (
                                            <img
                                                key={p.id}
                                                src={p.icon_url || localIcon}
                                                alt={p.name}
                                                className="
                                                    w-5 h-5
                                                    sm:w-7 sm:h-7
                                                    md:w-9 md:h-9
                                                    object-contain
                                                    shrink-0
                                                    
                                                "
                                                onError={(e) => {
                                                    if (localIcon) e.currentTarget.src = localIcon;
                                                }}
                                            />
                                        );
                                    })}
                                </div>

                            </div>
                        </div>
                    </div>

                    {/* --- Body Section --- */}
                    <div className="w-full flex flex-col items-start gap-[12px] py-5">
                        <div className="flex justify-between w-[inherit] ">
                            <div className="flex items-center gap-2 text-sm">
                                <div className="bg-[#F4F6FF] text-[#3C3C8C] px-3 py-1.5 rounded-lg">
                                    Start: {dayjs(campaign?.timeline?.start_date).format("DD MMM YYYY")}
                                </div>

                                <div className="bg-[#FFF4F4] text-[#C23A3A] px-3 py-1.5 rounded-lg">
                                    End: {dayjs(campaign?.timeline?.end_date).format("DD MMM YYYY")}
                                </div>

                            </div>
                            <div className="flex gap-2 items-center">
                                <div className="bg-[#F9F5FF] text-[#6B4EFF] text-[12px] p-2 py-0 rounded-lg">
                                    Time Left: 12 Jan 2026,10:30 AM
                                </div>
                                <div className="bg-[#F9F5FF] text-[#F79009] text-[12px] p-2 py-0 rounded-lg">
                                    Ongoing
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="flex items-center">
                            <img src={DescriptionIcon} alt="campaign-description" className='w-5 h-5' />
                            <h2 className="text-xl font-semibold mx-2 ">Campaign Overview</h2>
                        </div>
                        <p className="w-full sm:w-full md:w-[60%] text-[14px] leading-[150%]">
                            {campaign.overview}
                        </p>
                    </div>

                    {/* --- Attachments Heading -> Files sections , MP3 Sections, Video sections ----- */}
                    <div className="my-5">
                        {/* HEADER */}
                        <div className="flex items-center">
                            <img src={AttachmentIcon} className="w-5 h-5" />
                            <h2 className="text-xl font-semibold mx-2">Attachments</h2>
                        </div>

                        <div className="ms-4">
                            {/* FILES */}
                            {groupedAttachments.files.length > 0 && (
                                <div className="my-6">
                                    <div className="flex items-center mb-2">
                                        <img src={PdfIcon} className="w-5 h-5" />
                                        <h3 className="font-semibold mx-2">Files</h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                        {groupedAttachments.files.map((f) => (
                                            <a
                                                key={f.filename}
                                                href={f.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 bg-gray-100 hover:bg-gray-200 transition p-4 rounded-xl"
                                            >
                                                📄
                                                <div className="flex flex-col">
                                                    <span className="font-medium truncate max-w-[200px]">
                                                        {f.label || f.filename}
                                                    </span>
                                                    <span className="text-xs text-gray-500">
                                                        {(f.size / 1024).toFixed(1)} KB
                                                    </span>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* VIDEOS */}
                            {groupedAttachments.videos.length > 0 && (
                                <div className="mb-6">
                                    <div className="flex items-center mb-2">
                                        <img src={VideoIcon} className="w-5 h-5" />
                                        <h3 className="font-semibold mx-2">Videos</h3>
                                    </div>

                                    <div className="flex flex-wrap gap-4">
                                        {groupedAttachments.videos.map((v) => (
                                            <video
                                                key={v.filename}
                                                src={v.url}
                                                controls
                                                className="w-[320px] rounded-xl "
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* LINKS */}
                            {groupedAttachments.links.length > 0 && (
                                <div className="mb-6">
                                    <div className="flex items-center mb-2">
                                        <img src={DriveIcon} className="w-5 h-5" />
                                        <h3 className="font-semibold mx-2">Reference</h3>
                                    </div>

                                    <div className="space-y-2">
                                        {groupedAttachments.links.map((l, i) => (
                                            <a
                                                key={i}
                                                href={l.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 bg-gray-100 hover:bg-gray-200 transition p-4 rounded-xl"
                                            >
                                                🔗
                                                <span className="truncate">{l.url}</span>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* IMAGES */}
                            {groupedAttachments.images.length > 0 && (
                                <div>
                                    <div className="flex items-center mb-2">
                                        <img src={AttachmentIcon} className="w-5 h-5" />
                                        <h3 className="font-semibold mx-2">Images</h3>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                        {groupedAttachments.images.map((img) => (
                                            <a key={img.filename} href={img.url} target="_blank">
                                                <img
                                                    src={img.url}
                                                    className="rounded-xl h-[140px] w-full object-cover hover:scale-105 transition"
                                                />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Pricing Tiers */}
                    {campaign.pricing_tiers?.formatted && Object.keys(campaign.pricing_tiers.formatted).length > 0 && (
                        <div className="bg-white rounded-xl p-1 lg:p-0 ">
                            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <DollarSign className="w-5 h-5 text-[#2B0A66]" />
                                Pricing Tiers
                            </h2>

                            <div className="py-3 ms-4">
                                <PricingCharts
                                    campaign={campaign}
                                    getPlatformIcon={getPlatformIcon}
                                    onApply={(platformId, langId) => {
                                        console.log("apply", platformId, langId);
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Guidelines */}
                    {/* {campaign.guidelines?.length > 0 && (
                        <div className="bg-white rounded-xl p-0 mt-3">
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
                    )} */}
                    {campaign.guidelines?.length > 0 && (
                        <div className="bg-white  rounded-xl p-0 mt-3">
                            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Megaphone className="w-5 h-5 text-[#2B0A66]" />
                                Campaign Guidelines
                            </h2>
                            <div className="p-5 bg-[#F9F9F9] rounded-lg">
                                {campaign.guidelines.map((guideline, index) => (
                                    <div key={index} className=" flex items-center gap-2 py-2">
                                        <img src={CheckBoxTickIcon} alt="check-box" className='w-6 h-6' />
                                        <div className="text-md font-light">
                                            <span>{guideline.label} </span>: <span>{guideline.value}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CampaignDetail