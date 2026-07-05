import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from "../../utils/axios";
import { toast } from "react-toastify"
import { Loader2, Search, SlidersHorizontal, AlertCircle, ChevronLeft, Star } from 'lucide-react';
import FilterPanel from "../../components/influencer/layout/filterPanel";
import { API_BASE_URL } from "../../utils/config";

// Import the CampaignCard component (same as AllCampaigns)
const CampaignCard = ({ campaign }) => {
    const navigate = useNavigate();
    const platformsScrollRef = useRef(null);
    const platformCarouselRef = useRef(null);
    const [currentPlatformIndex, setCurrentPlatformIndex] = useState(0);
    const primaryPlatform = campaign.platforms?.[currentPlatformIndex] || campaign.platforms?.[0];
    
    const formatDeadline = (deadline) => {
        if (!deadline) return 'No deadline';
        const date = new Date(deadline);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    
    const getPlatformStyle = (platformName) => {
        const styles = {
            'Instagram': { gradient: 'from-purple-500 to-pink-500', bg: 'bg-[#F8F8F8]' },
            'Facebook': { gradient: 'from-blue-600 to-blue-400', bg: 'bg-[#F8F8F8]' },
            'YouTube': { gradient: 'from-red-600 to-red-500', bg: 'bg-[#F8F8F8]' },
            'Twitter': { gradient: 'from-blue-400 to-blue-300', bg: 'bg-[#F8F8F8]' },
            'X': { gradient: 'from-gray-800 to-gray-600', bg: 'bg-[#F8F8F8]' },
        };
        return styles[platformName] || { gradient: 'from-purple-500 to-purple-400', bg: 'bg-purple-500' };
    };
    
    const platformStyle = getPlatformStyle(primaryPlatform?.name);

    useEffect(() => {
        if (!campaign.platforms || campaign.platforms.length <= 1) return;
        
        const intervalId = setInterval(() => {
            setCurrentPlatformIndex((prevIndex) => 
                (prevIndex + 1) % campaign.platforms.length
            );
        }, 3000);
        
        return () => clearInterval(intervalId);
    }, [campaign.platforms]);

    useEffect(() => {
        const scrollContainer = platformsScrollRef.current;
        if (!scrollContainer || !campaign.platforms || campaign.platforms.length <= 2) return;
        
        let animationFrameId;
        let isPaused = false;
        let scrollPosition = 0;
        let lastTimestamp = 0;
        
        const scroll = (timestamp) => {
            if (!lastTimestamp) lastTimestamp = timestamp;
            const deltaTime = timestamp - lastTimestamp;
            lastTimestamp = timestamp;
            
            if (!isPaused && scrollContainer) {
                scrollPosition += 0.5 * (deltaTime / 16);
                
                const scrollWidth = scrollContainer.scrollWidth;
                const realContentWidth = scrollWidth / 2;
                
                if (scrollPosition >= realContentWidth) {
                    scrollPosition = 0;
                }
                
                scrollContainer.scrollLeft = scrollPosition;
            }
            animationFrameId = requestAnimationFrame(scroll);
        };

        const handleMouseEnter = () => { isPaused = true; };
        const handleMouseLeave = () => { isPaused = false; };

        scrollContainer.addEventListener('mouseenter', handleMouseEnter);
        scrollContainer.addEventListener('mouseleave', handleMouseLeave);

        animationFrameId = requestAnimationFrame(scroll);

        return () => {
            cancelAnimationFrame(animationFrameId);
            if (scrollContainer) {
                scrollContainer.removeEventListener('mouseenter', handleMouseEnter);
                scrollContainer.removeEventListener('mouseleave', handleMouseLeave);
            }
        };
    }, [campaign.platforms]);

    return(
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden group relative">
            {/* Best Match Badge */}
            {campaign.match_reason && (
                <div className="absolute top-3 right-3 z-10">
                    <div className="flex items-center gap-1 px-2 py-1 bg-amber-100 rounded-full">
                        <Star className="w-3 h-3 text-amber-600 fill-amber-600" />
                        <span className="text-xs font-semibold text-amber-700">Best Match</span>
                    </div>
                </div>
            )}

            <div className={`relative h-20 p-3 flex items-center justify-between border-b border-gray-100`}>
                <div className="flex items-center gap-3">
                    <div 
                        ref={platformCarouselRef}
                        className="relative transition-opacity duration-300"
                    >
                        {primaryPlatform?.icon_url ? (
                            <div className={`w-14 h-14 bg-[#F8F8F8] rounded-2xl ${platformStyle.bg} flex items-center justify-center p-1.5 shadow-md transition-all duration-300`}>
                                <img 
                                    key={currentPlatformIndex}
                                    src={primaryPlatform.icon_url} 
                                    alt={primaryPlatform.name}
                                    className="w-full h-full object-contain animate-fadeIn"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        const parent = e.target.parentElement;
                                        if (parent && !parent.querySelector('.fallback-icon')) {
                                            const fallback = document.createElement('span');
                                            fallback.className = 'text-white text-xl font-bold fallback-icon';
                                            fallback.textContent = primaryPlatform.name[0];
                                            parent.appendChild(fallback);
                                        }
                                    }}
                                />
                            </div>
                        ) : (
                            <div className={`w-14 h-14 rounded-2xl ${platformStyle.bg} flex items-center justify-center shadow-md transition-all duration-300`}>
                                <span className="text-white text-xl font-bold fallback-icon">
                                    {primaryPlatform?.name?.[0] || '?'}
                                </span>
                            </div>
                        )}
                        {campaign.platforms?.length > 1 && (
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full shadow-md flex items-center justify-center border-2 border-gray-100 animate-pulse">
                                <span className="text-[10px] font-bold text-[#2B0A66]">
                                    {campaign.platforms.length}
                                </span>
                            </div>
                        )}
                    </div>
                    <div className="text-black">
                        <h3 className="font-bold text-sm leading-tight pb-2">{campaign.title}</h3>
                        <h3 className="font-bold text-xs leading-tight text-gray-600">{campaign.organization_name}</h3>
                    </div>
                </div>
            </div>
            
            <div className="p-3">
                <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-full bg-[#F3ECFF] flex items-center justify-center">
                        <svg className="w-5 h-5 text-[#2B0A66]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-gray-900 capitalize">
                                {campaign.content_type}
                            </span>
                            {campaign.deliverables?.count > 0 && (
                                <span className="text-xs text-gray-500">
                                    • {campaign.deliverables.count} Deliverable{campaign.deliverables.count !== 1 ? 's' : ''}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500">
                                Deadline: {formatDeadline(campaign.timeline?.deadline)}
                            </span>
                        </div>
                    </div>
                </div>
                
                <div className="mb-3 relative">
                    <div 
                        ref={platformsScrollRef}
                        className="flex items-center gap-2 overflow-x-scroll no-scrollbar"
                        style={{ scrollBehavior: 'auto' }}
                    >
                        {campaign.platforms?.map((platform, idx) => (
                            <span 
                                key={`original-${idx}`} 
                                className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-xs font-medium text-gray-700 whitespace-nowrap flex-shrink-0"
                            >
                                {platform.name}
                            </span>
                        ))}
                        {campaign.platforms?.length > 2 && campaign.platforms?.map((platform, idx) => (
                            <span 
                                key={`duplicate-${idx}`} 
                                className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-xs font-medium text-gray-700 whitespace-nowrap flex-shrink-0"
                            >
                                {platform.name}
                            </span>
                        ))}
                    </div>
                    {campaign.platforms?.length > 2 && (
                        <>
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent pointer-events-none" />
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent pointer-events-none" />
                        </>
                    )}
                </div>
                
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                    {campaign.overview}
                </p>
                
                <div className="flex items-center gap-2 mb-4">
                    <span className="text-xs font-medium text-gray-500">Languages:</span>
                    <div className="flex items-center gap-1 flex-wrap">
                        {campaign.languages?.map((lang, idx) => (
                            <span key={idx} className="text-xs text-gray-700 font-medium">
                                {lang.name}{idx < campaign.languages.length - 1 ? ',' : ''}
                            </span>
                        ))}
                    </div>
                </div>
                
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs text-gray-500 flex-1 min-w-0">
                        {campaign.participants && (
                            <div className="flex items-center gap-1 flex-shrink-0">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <span className="truncate">
                                    {campaign.participants.acceptance_ratio}
                                    {campaign.participants.max ? ` (${campaign.participants.slots_remaining})` : ''}
                                </span>
                            </div>
                        )}
                        {campaign.category && (
                            <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-medium truncate">
                                {campaign.category.category_name}
                            </span>
                        )}
                    </div>
                    
                    <button
                        onClick={() => navigate(`/influencer/campaigns/${campaign.id}`)}
                        className="px-3 py-1.5 bg-[#2B0A66] hover:bg-[#1F0748] text-white rounded-lg font-medium text-xs transition-colors duration-200 whitespace-nowrap flex-shrink-0"
                    >
                        View Details
                    </button>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                    .no-scrollbar::-webkit-scrollbar {
                        display: none;
                    }
                    .no-scrollbar {
                        -ms-overflow-style: none;
                        scrollbar-width: none;
                    }
                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: scale(0.95);
                        }
                        to {
                            opacity: 1;
                            transform: scale(1);
                        }
                    }
                    .animate-fadeIn {
                        animation: fadeIn 0.3s ease-in-out;
                    }
                `
            }} />
        </div>
    );
};

const BestCampaigns = () => {
    const navigate = useNavigate();
    const observerTarget = useRef(null);

    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilters, setActiveFilters] = useState({});
    const [hasPreferences, setHasPreferences] = useState(true);
    
    // Pagination state
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [totalItems, setTotalItems] = useState(0);

    // Fetch campaigns with pagination
    const fetchCampaigns = useCallback(async (pageNum = 1, isLoadMore = false) => {
        if (loading) return;
        
        try {
            if (!isLoadMore) {
                setInitialLoading(true);
            }
            setLoading(true);
            setError('');

            const params = {
                page: pageNum,
                limit: 20,
                ...activeFilters
            };

            const response = await axios.get(`${API_BASE_URL}/campaigns/best-for-you`, { params });
            
            if (response.data?.success) {
                const newCampaigns = response.data.data.campaigns || [];
                const pagination = response.data.data.pagination;
                const hasPref = response.data.data.has_preferences;

                setHasPreferences(hasPref);

                if (isLoadMore) {
                    setCampaigns(prev => [...prev, ...newCampaigns]);
                } else {
                    setCampaigns(newCampaigns);
                }

                setHasMore(pagination?.has_next_page || false);
                setTotalItems(pagination?.total_items || 0);
                setPage(pageNum);
            }
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load campaigns. Please try again.');
        } finally {
            setLoading(false);
            setInitialLoading(false);
        }
    }, [activeFilters, loading]);

    // Initial load
    useEffect(() => {
        fetchCampaigns(1, false);
    }, [activeFilters]);

    // Infinite scroll observer
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    fetchCampaigns(page + 1, true);
                }
            },
            { threshold: 0.1 }
        );

        const currentTarget = observerTarget.current;
        if (currentTarget) {
            observer.observe(currentTarget);
        }

        return () => {
            if (currentTarget) {
                observer.unobserve(currentTarget);
            }
        };
    }, [hasMore, loading, page, fetchCampaigns]);

    const handleApplyFilters = useCallback((filters) => {
        setActiveFilters(filters);
        setPage(1);
        setCampaigns([]);
    }, []);

    const toggleFilters = useCallback(() => {
        setShowFilters(prev => !prev);
    }, []);

    return (
        <div className="bg-[#F8F8F8] min-h-screen font-sans">
            <main className="max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-8 px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                    >
                        <ChevronLeft className="w-5 h-5" />
                        <span className="font-medium">Back</span>
                    </button>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
                                <Star className="w-7 h-7 text-amber-500 fill-amber-500" />
                                Best Campaigns For You
                            </h1>
                            {totalItems > 0 && (
                                <p className="text-sm text-gray-500 mt-1">
                                    {totalItems} personalized campaign{totalItems !== 1 ? 's' : ''} matching your preferences
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* No Preferences Message */}
                {!hasPreferences && !initialLoading && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-semibold text-amber-900 mb-1">
                                    Set Your Content Preferences
                                </h3>
                                <p className="text-sm text-amber-700 mb-3">
                                    To see personalized campaign recommendations, please update your profile with your content preferences.
                                </p>
                                <button
                                    onClick={() => navigate('/influencer/profile')}
                                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors"
                                >
                                    Update Profile
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Filters */}
                <div className="flex justify-end mb-6">
                    <button
                        onClick={toggleFilters}
                        className="flex items-center justify-center gap-2 px-6 py-2.5 border border-[#E7E7E7] rounded-lg hover:bg-gray-50 transition-all text-sm font-medium bg-white"
                    >
                        <SlidersHorizontal className="w-5 h-5" />
                        <span>Filters</span>
                    </button>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-red-600">{error}</p>
                    </div>
                )}

                {/* Campaigns Grid */}
                {initialLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <Loader2 className="animate-spin text-[#2B0A66] mx-auto mb-4" size={40} />
                            <p className="text-gray-500">Finding your perfect matches...</p>
                        </div>
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl">
                        <div className="max-w-md mx-auto">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Star className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                No matching campaigns found
                            </h3>
                            <p className="text-gray-500 mb-6">
                                {Object.keys(activeFilters).length > 0
                                    ? 'Try adjusting your filters to see more results'
                                    : 'Check back later for campaigns matching your preferences'}
                            </p>
                            {Object.keys(activeFilters).length > 0 && (
                                <button
                                    onClick={() => setActiveFilters({})}
                                    className="px-6 py-2.5 bg-[#2B0A66] hover:bg-[#1F0748] text-white rounded-lg font-medium transition-colors"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {campaigns.map((campaign) => (
                                <CampaignCard key={campaign.id} campaign={campaign} />
                            ))}
                        </div>

                        {/* Loading indicator for infinite scroll */}
                        {loading && !initialLoading && (
                            <div className="flex justify-center py-8">
                                <Loader2 className="animate-spin text-[#2B0A66]" size={32} />
                            </div>
                        )}

                        {/* Intersection observer target */}
                        {hasMore && <div ref={observerTarget} className="h-10" />}

                        {/* End of results message */}
                        {!hasMore && campaigns.length > 0 && (
                            <div className="text-center py-8">
                                <p className="text-gray-500 text-sm">
                                    You've seen all personalized campaigns
                                </p>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Filter Panel */}
            <FilterPanel 
                isOpen={showFilters}
                onClose={toggleFilters}
                onApplyFilters={handleApplyFilters}
                activeFilters={activeFilters}
            />
        </div>
    );
};

export default BestCampaigns;