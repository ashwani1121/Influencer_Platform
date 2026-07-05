import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from "../../utils/axios";
import { toast } from "react-toastify"
import { Loader2, Search, SlidersHorizontal, AlertCircle, ChevronLeft } from 'lucide-react';
import FilterPanel from "../../components/influencer/layout/filterPanel";
import { API_BASE_URL } from "../../utils/config";
import CampaignCard from "./campaignCard";
const AllCampaigns = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const observerTarget = useRef(null);

    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilters, setActiveFilters] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    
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

            if (searchQuery) {
                params.search = searchQuery;
            }

            const response = await axios.get(`${API_BASE_URL}/campaigns/available`, { params });
            
            if (response.data?.success) {
                const newCampaigns = response.data.data.campaigns || [];
                const pagination = response.data.data.pagination;

                if (isLoadMore) {
                    setCampaigns(prev => [...prev, ...newCampaigns]);
                } else {
                    setCampaigns(newCampaigns);
                }

                setHasMore(pagination.has_next_page);
                setTotalItems(pagination.total_items);
                setPage(pageNum);
            }
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load campaigns. Please try again.');
        } finally {
            setLoading(false);
            setInitialLoading(false);
        }
    }, [activeFilters, searchQuery, loading]);

    // Initial load
    useEffect(() => {
        fetchCampaigns(1, false);
    }, [activeFilters, searchQuery]);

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

    const handleSearch = useCallback((e) => {
        e.preventDefault();
        setPage(1);
        setCampaigns([]);
        fetchCampaigns(1, false);
    }, [fetchCampaigns]);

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
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                                All Available Campaigns
                            </h1>
                            {totalItems > 0 && (
                                <p className="text-sm text-gray-500 mt-1">
                                    {totalItems} campaign{totalItems !== 1 ? 's' : ''} available
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <form onSubmit={handleSearch} className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search campaigns..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-white w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                            />
                        </div>
                    </form>
                    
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
                            <p className="text-gray-500">Loading campaigns...</p>
                        </div>
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl">
                        <div className="max-w-md mx-auto">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                No campaigns found
                            </h3>
                            <p className="text-gray-500 mb-6">
                                {searchQuery || Object.keys(activeFilters).length > 0
                                    ? 'Try adjusting your search or filters'
                                    : 'Check back later for new opportunities'}
                            </p>
                            {(searchQuery || Object.keys(activeFilters).length > 0) && (
                                <button
                                    onClick={() => {
                                        setSearchQuery('');
                                        setActiveFilters({});
                                    }}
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
                                    You've reached the end of the list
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

export default AllCampaigns;