import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "../../utils/axios";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { 
    ChevronRight, 
    Loader, 
    Search, 
    CheckCircle2, 
    XCircle, 
    Users, 
    Clock, 
    Eye,
    TrendingUp,
    Calendar,
    Filter,
    AlertCircle
} from "lucide-react"
import Modal from "../../components/admin/modal"
import Offcanvas from "../../components/admin/offCanvas"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"

ModuleRegistry.registerModules([AllCommunityModule])

function CampaignApplications() {
    const { theme } = useTheme()
    const gridRef = useRef()
    const influencersGridRef = useRef()
    const isFetching = useRef(false)
    
    const [campaigns, setCampaigns] = useState([])
    const [loading, setLoading] = useState(false)
    
    // Pagination
    const [pageSize, setPageSize] = useState(10)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalItems, setTotalItems] = useState(0)
    
    // Search with typing animation
    const [searchQuery, setSearchQuery] = useState("")
    const [placeholder, setPlaceholder] = useState("Search by campaign...")
    const [currentWordIndex, setCurrentWordIndex] = useState(0)
    const [currentCharIndex, setCurrentCharIndex] = useState(0)
    const [isDeleting, setIsDeleting] = useState(false)
    const words = ["campaign", "organization", "status", "title"]
    
    // Filters
    const [statusFilter, setStatusFilter] = useState("")
    const [isFilterOffcanvasOpen, setIsFilterOffcanvasOpen] = useState(false)
    
    // Modals
    const [showInfluencersModal, setShowInfluencersModal] = useState(false)
    const [selectedCampaign, setSelectedCampaign] = useState(null)
    const [campaignInfluencers, setCampaignInfluencers] = useState([])
    const [influencersLoading, setInfluencersLoading] = useState(false)
    const [influencersSummary, setInfluencersSummary] = useState({})
    
    // Influencer search
    const [influencerSearchQuery, setInfluencerSearchQuery] = useState("")
    const [influencerStatusFilter, setInfluencerStatusFilter] = useState("")
    
    // Influencer details modal
    const [showInfluencerDetailsModal, setShowInfluencerDetailsModal] = useState(false)
    const [selectedInfluencer, setSelectedInfluencer] = useState(null)
    const [selectedApplication, setSelectedApplication] = useState(null)

    // Typing animation effect
    useEffect(() => {
        if (showInfluencersModal || showInfluencerDetailsModal || isFilterOffcanvasOpen) return;
        
        const typingSpeed = isDeleting ? 50 : 100
        const pauseTime = 1500
        const timeout = setTimeout(() => {
            const currentWord = words[currentWordIndex]
            if (!isDeleting && currentCharIndex < currentWord.length) {
                setPlaceholder(`Search by ${currentWord.substring(0, currentCharIndex + 1)}...`)
                setCurrentCharIndex((prev) => prev + 1)
            } else if (isDeleting && currentCharIndex > 0) {
                setPlaceholder(`Search by ${currentWord.substring(0, currentCharIndex - 1)}...`)
                setCurrentCharIndex((prev) => prev - 1)
            } else if (!isDeleting && currentCharIndex === currentWord.length) {
                setTimeout(() => setIsDeleting(true), pauseTime)
            } else if (isDeleting && currentCharIndex === 0) {
                setIsDeleting(false)
                setCurrentWordIndex((prev) => (prev + 1) % words.length)
            }
        }, typingSpeed)
        return () => clearTimeout(timeout)
    }, [currentCharIndex, currentWordIndex, isDeleting, words, showInfluencersModal, showInfluencerDetailsModal, isFilterOffcanvasOpen])

    useEffect(() => {
        fetchCampaigns()
    }, [currentPage, pageSize, statusFilter])

    const fetchCampaigns = async () => {
        if (isFetching.current) return;
        isFetching.current = true;
        setLoading(true)
        try {
            const params = {
                page: currentPage,
                limit: pageSize,
                campaign_status: statusFilter || undefined
            }
            
            const response = await axios.get(`/campaign-applications/campaigns-with-applications`, { params })
            
            if (response.data.success) {
                setCampaigns(response.data.data.campaigns || [])
                setTotalItems(response.data.data.pagination.total_items)
            }
        } catch (error) {
            console.error("Error fetching campaigns:", error)
            toast.error(error.response?.data?.message || "Failed to fetch campaigns")
        } finally {
            setLoading(false)
            isFetching.current = false;
        }
    }

    const fetchCampaignInfluencers = async (campaignId) => {
        setInfluencersLoading(true)
        try {
            const response = await axios.get(`/campaign-applications/${campaignId}/applications`)
            
            if (response.data.success) {
                setCampaignInfluencers(response.data.data.applications || [])
                setSelectedCampaign(response.data.data.campaign)
                setInfluencersSummary(response.data.data.summary || {})
            }
        } catch (error) {
            console.error("Error fetching influencers:", error)
            toast.error(error.response?.data?.message || "Failed to fetch influencers")
        } finally {
            setInfluencersLoading(false)
        }
    }

    const handleSearchChange = useCallback((e) => {
        setSearchQuery(e.target.value)
        setCurrentPage(1)
    }, [])

    const handleInfluencerSearchChange = useCallback((e) => {
        setInfluencerSearchQuery(e.target.value)
    }, [])

    const handleViewInfluencers = useCallback((campaign) => {
        fetchCampaignInfluencers(campaign.campaign_id)
        setShowInfluencersModal(true)
        setInfluencerSearchQuery("")
        setInfluencerStatusFilter("")
    }, [])

    const handleViewInfluencerDetails = useCallback((application) => {
        setSelectedInfluencer(application.influencer)
        setSelectedApplication(application)
        setShowInfluencerDetailsModal(true)
    }, [])

    const handleAcceptClick = async (application) => {
        if (!window.confirm(`Accept application from ${application.influencer.name}?`)) return;
        
        try {
            const response = await axios.put(
                `/campaign-applications/${application.application_id}/status`,
                { participation_status: 'accepted' }
            )
            
            if (response.data.success) {
                toast.success("Application accepted")
                fetchCampaignInfluencers(selectedCampaign.id)
                fetchCampaigns()
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to accept application")
        }
    }

    const handleRejectClick = async (application) => {
        if (!window.confirm(`Reject application from ${application.influencer.name}?`)) return;
        
        try {
            const response = await axios.put(
                `/campaign-applications/${application.application_id}/status`,
                { participation_status: 'rejected' }
            )
            
            if (response.data.success) {
                toast.success("Application rejected")
                fetchCampaignInfluencers(selectedCampaign.id)
                fetchCampaigns()
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to reject application")
        }
    }

    // Filter campaigns by search query
    const filteredCampaigns = useMemo(() => {
        if (!searchQuery.trim()) return campaigns
        
        const query = searchQuery.toLowerCase()
        return campaigns.filter(campaign => 
            campaign.title.toLowerCase().includes(query) ||
            campaign.organization_name.toLowerCase().includes(query)
        )
    }, [campaigns, searchQuery])

    // Filter influencers by search and status
    const filteredInfluencers = useMemo(() => {
        let filtered = [...campaignInfluencers]
        
        // Search filter
        if (influencerSearchQuery.trim()) {
            const query = influencerSearchQuery.toLowerCase()
            filtered = filtered.filter(app => 
                app.influencer.name.toLowerCase().includes(query) ||
                app.influencer.email.toLowerCase().includes(query)
            )
        }
        
        // Status filter
        if (influencerStatusFilter) {
            filtered = filtered.filter(app => app.participation_status === influencerStatusFilter)
        }
        
        return filtered
    }, [campaignInfluencers, influencerSearchQuery, influencerStatusFilter])

    // AG Grid column definitions for campaigns
    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            pinned: "left",
            lockPinned: true,
            suppressMovable: true,
            valueGetter: (params) => ((currentPage - 1) * pageSize) + (params.node.rowIndex ?? 0) + 1,
        },
        {
            headerName: "Campaign",
            field: "title",
            flex: 1.5,
            minWidth: 200,
            cellRenderer: (params) => (
                <div className="flex flex-col py-1">
                    <span className="font-medium">{params.value}</span>
                    <span className="text-xs text-gray-500">{params.data.organization_name}</span>
                </div>
            )
        },
        {
            headerName: "Timeline",
            width: 200,
            cellRenderer: (params) => (
                <div className="text-sm space-y-1">
                    <div className="flex items-center gap-1">
                        <Calendar size={12} className="text-gray-400" />
                        <span className="text-xs text-gray-600">
                            {new Date(params.data.timeline.start).toLocaleDateString()} - {new Date(params.data.timeline.end).toLocaleDateString()}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Clock size={12} className="text-gray-400" />
                        <span className="text-xs text-gray-500">
                            Deadline: {new Date(params.data.timeline.deadline).toLocaleDateString()}
                        </span>
                    </div>
                </div>
            )
        },
        {
            headerName: "Applications",
            width: 150,
            cellRenderer: (params) => (
                <div className="text-center">
                    <span className="font-semibold text-gray-900">{params.data.applications_summary.total}</span>
                </div>
            )
        },
        {
            headerName: "Slots",
            width: 120,
            cellRenderer: (params) => (
                <div className="text-center">
                    <p className="font-semibold text-lg" style={{ color: theme.primaryGradientStart }}>
                        {params.data.slots_remaining !== null ? params.data.slots_remaining : '∞'}
                    </p>
                    {params.data.max_influencers && (
                        <p className="text-xs text-gray-500">of {params.data.max_influencers}</p>
                    )}
                </div>
            )
        },
        {
            headerName: "Actions",
            width: 120,
            pinned: "right",
            lockPinned: true,
            suppressMovable: true,
            cellRenderer: (params) => (
                <div className="flex items-center justify-center h-full">
                    <button
                        onClick={() => handleViewInfluencers(params.data)}
                        className="p-1 hover:bg-gray-100 rounded transition-colors"
                        title="View Applications"
                    >
                        <Eye size={16} style={{ color: theme.primaryGradientStart }} />
                    </button>
                </div>
            )
        }
    ], [currentPage, pageSize, theme, handleViewInfluencers])

    // AG Grid column definitions for influencers
    const influencerColumnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 70,
            pinned: "left",
            lockPinned: true,
            suppressMovable: true,
            valueGetter: (params) => (params.node.rowIndex ?? 0) + 1,
        },
        {
            headerName: "Influencer",
            field: "influencer.name",
            flex: 1,
            minWidth: 200,
            cellRenderer: (params) => (
                <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{params.data.influencer.name}</p>
                        <p className="text-xs text-gray-500 truncate">{params.data.influencer.email}</p>
                    </div>
                </div>
            )
        },
        {
            headerName: "Followers",
            width: 130,
            cellRenderer: (params) => (
                <div className="flex items-center gap-1">
                    <Users size={14} className="text-gray-400" />
                    <span className="font-medium">
                        {params.data.influencer.total_followers >= 1000 
                            ? `${(params.data.influencer.total_followers / 1000).toFixed(1)}K` 
                            : params.data.influencer.total_followers}
                    </span>
                </div>
            )
        },
        {
            headerName: "Engagement",
            width: 130,
            cellRenderer: (params) => (
                <div className="flex items-center gap-1">
                    <TrendingUp size={14} className="text-gray-400" />
                    <span className="font-medium">{params.data.influencer.avg_engagement_rate.toFixed(1)}%</span>
                </div>
            )
        },
        {
            headerName: "Applied",
            width: 130,
            cellRenderer: (params) => (
                <div className="flex items-center gap-1">
                    <Clock size={14} className="text-gray-400" />
                    <span className="text-sm text-gray-600">
                        {new Date(params.data.applied_at).toLocaleDateString()}
                    </span>
                </div>
            )
        },
        {
            headerName: "Status",
            width: 130,
            cellRenderer: (params) => {
                const statusColors = {
                    pending: 'bg-yellow-100 text-yellow-800',
                    accepted: 'bg-green-100 text-green-800',
                    rejected: 'bg-red-100 text-red-800',
                    completed: 'bg-blue-100 text-blue-800'
                }
                return (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[params.data.participation_status] || 'bg-gray-100 text-gray-800'}`}>
                        {params.data.participation_status}
                    </span>
                )
            }
        },
        {
            headerName: "Actions",
            width: 150,
            pinned: "right",
            lockPinned: true,
            suppressMovable: true,
            cellRenderer: (params) => (
                <div className="flex items-center justify-center gap-2 h-full">
                    <button
                        onClick={() => handleViewInfluencerDetails(params.data)}
                        className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                        title="View Details"
                    >
                        <Eye size={16} style={{ color: theme.primaryGradientStart }} />
                    </button>
                    {params.data.participation_status === 'pending' && (
                        <>
                            <button
                                onClick={() => handleAcceptClick(params.data)}
                                className="p-1.5 hover:bg-green-50 rounded transition-colors"
                                title="Accept"
                            >
                                <CheckCircle2 size={16} className="text-green-600" />
                            </button>
                            <button
                                onClick={() => handleRejectClick(params.data)}
                                className="p-1.5 hover:bg-red-50 rounded transition-colors"
                                title="Reject"
                            >
                                <XCircle size={16} className="text-red-600" />
                            </button>
                        </>
                    )}
                </div>
            )
        }
    ], [theme, handleViewInfluencerDetails, handleAcceptClick, handleRejectClick])

    const defaultColDef = useMemo(() => ({
        sortable: true,
        resizable: true
    }), [])

    const statusOptions = [
        { value: "", label: "All Status" },
        { value: "active", label: "Active" },
        { value: "draft", label: "Draft" },
        { value: "completed", label: "Completed" },
        { value: "paused", label: "Paused" },
        { value: "cancelled", label: "Cancelled" }
    ]

    const influencerStatusOptions = [
        { value: "", label: "All Status" },
        { value: "pending", label: "Pending" },
        { value: "accepted", label: "Accepted" },
        { value: "rejected", label: "Rejected" },
        { value: "completed", label: "Completed" }
    ]

    const onPaginationChanged = useCallback((params) => {
        if (params.api) {
            const newPageSize = params.api.paginationGetPageSize();
            const newPage = params.api.paginationGetCurrentPage() + 1;

            if (newPageSize !== pageSize) {
                setPageSize(newPageSize);
                setCurrentPage(1);
            } else if (newPage !== currentPage) {
                setCurrentPage(newPage);
            }
        }
    }, [pageSize, currentPage]);

    return (
        <div className="fade-in">
            {/* Breadcrumb */}
            <div className="flex items-center mb-4">
                <h1 className="text-2xl font-bold max-sm:text-xl flex-1">Campaign Applications</h1>
                <nav className="flex items-center text-sm text-gray-500 whitespace-nowrap overflow-x-auto">
                    <ol className="flex items-center">
                        <li>
                            <a href="/dashboard" className="hover:text-purple-600 transition-colors">
                                Home
                            </a>
                        </li>
                        <li className="flex items-center">
                            <ChevronRight className="h-4 w-4 mx-1" />
                        </li>
                        <li style={{ color: theme.primaryGradientStart }} className="font-medium">
                            Campaign Applications
                        </li>
                    </ol>
                </nav>
            </div>

            {/* Search and Filters */}
            <div className="mb-4 rounded-lg w-full">
                <div className="flex justify-between items-center gap-2">
                    <div className="w-full max-sm:flex-1 sm:w-1/3">
                        <ThemeUI.Input
                            id="search"
                            name="search"
                            value={searchQuery}
                            className="bg-white border border-gray-300 rounded-md p-2 hover:border-gray-500 transition-colors"
                            onChange={handleSearchChange}
                            placeholder={placeholder}
                            leftElement={<Search size={16} className="text-gray-400" />}
                        />
                    </div>
                    <ThemeUI.Button
                        type="button"
                        onClick={() => setIsFilterOffcanvasOpen(true)}
                        gradientColors={{
                            start: theme.secondaryGradientStart,
                            end: theme.secondaryGradientEnd,
                        }}
                        direction={theme.gradientDirection}
                        aria-label="Open filter options"
                    >
                        <Filter size={16} className="sm:mr-2" />
                        <p className="max-sm:hidden">Filters</p>
                    </ThemeUI.Button>
                </div>
            </div>

            {/* Campaigns Grid */}
            <div
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
                style={{
                    "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`,
                    height: "600px"
                }}
            >
                {loading && campaigns.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader className="w-8 h-8 animate-spin" style={{ color: theme.primaryGradientStart }} />
                    </div>
                ) : (
                    <AgGridReact
                        ref={gridRef}
                        className="custom-ag-grid"
                        theme={themeQuartz.withParams({
                            spacing: 8,
                            headerHeight: 48,
                            headerTextColor: "white",
                            rowHeight: 50,
                            fontFamily: 'inherit',
                        })}
                        rowData={filteredCampaigns}
                        columnDefs={columnDefs}
                        defaultColDef={defaultColDef}
                        pagination={true}
                        paginationPageSize={pageSize}
                        paginationPageSizeSelector={[10, 20, 50, 100]}
                        onPaginationChanged={onPaginationChanged}
                        domLayout="normal"
                        rowHeight={60}
                        loading={loading}
                        noRowsOverlayComponent={NoRowsOverlay}
                        noRowsOverlayComponentParams={{ text: "No campaigns with applications found" }}
                    />
                )}
            </div>

            {/* Filter Offcanvas */}
            <Offcanvas
                isOpen={isFilterOffcanvasOpen}
                onClose={() => setIsFilterOffcanvasOpen(false)}
                title="Filter Options"
                position="right"
                size="sm"
            >
                <div className="space-y-4">
                    <ThemeUI.FormField label="Campaign Status">
                        <ThemeUI.Select
                            value={
                                statusFilter
                                    ? {
                                        value: statusFilter,
                                        label: statusOptions.find(opt => opt.value === statusFilter)?.label || statusFilter
                                    }
                                    : null
                            }
                            onChange={(selected) => {
                                setStatusFilter(selected?.value || "")
                                setCurrentPage(1)
                            }}
                            options={statusOptions.filter(opt => opt.value !== "")}
                            placeholder="Filter by status"
                            isClearable={true}
                        />
                    </ThemeUI.FormField>
                    
                    <div className="flex gap-2">
                        <ThemeUI.Button
                            type="button"
                            onClick={() => {
                                setStatusFilter("")
                                setCurrentPage(1)
                            }}
                            gradientColors={{
                                start: theme.secondaryGradientStart,
                                end: theme.secondaryGradientEnd,
                            }}
                        >
                            Reset Filters
                        </ThemeUI.Button>
                    </div>
                </div>
            </Offcanvas>

            {/* Influencers Modal */}
            <Modal
                isOpen={showInfluencersModal}
                onClose={() => {
                    setShowInfluencersModal(false)
                    setSelectedCampaign(null)
                    setCampaignInfluencers([])
                    setInfluencerSearchQuery("")
                    setInfluencerStatusFilter("")
                }}
                title={`Applications - ${selectedCampaign?.title || ''}`}
                size="full"
            >
                <div className="space-y-6">
                    {/* Influencer Search and Filter */}
                    <div className="flex gap-2">
                        <div className="flex-1">
                            <ThemeUI.Input
                                id="influencer-search"
                                name="influencer-search"
                                value={influencerSearchQuery}
                                onChange={handleInfluencerSearchChange}
                                placeholder="Search by name or email..."
                                leftElement={<Search size={16} className="text-gray-400" />}
                            />
                        </div>
                        <div className="w-48">
                            <ThemeUI.Select
                                value={
                                    influencerStatusFilter
                                        ? {
                                            value: influencerStatusFilter,
                                            label: influencerStatusOptions.find(opt => opt.value === influencerStatusFilter)?.label || influencerStatusFilter
                                        }
                                        : { value: "", label: "All Status" }
                                }
                                onChange={(selected) => setInfluencerStatusFilter(selected?.value || "")}
                                options={influencerStatusOptions}
                                placeholder="Status"
                            />
                        </div>
                    </div>
                    
                    {/* Influencers Grid - FIXED: Added CSS variable for header gradient */}
                    {influencersLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader className="w-8 h-8 animate-spin" style={{ color: theme.primaryGradientStart }} />
                        </div>
                    ) : (
                        <div 
                            className="bg-white rounded-lg border border-gray-200 overflow-hidden"
                            style={{ 
                                height: "500px",
                                "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`
                            }}
                        >
                            <AgGridReact
                                ref={influencersGridRef}
                                className="custom-ag-grid"
                                theme={themeQuartz.withParams({
                                    spacing: 8,
                                    headerHeight: 48,
                                    headerTextColor: "white",
                                    rowHeight: 50,
                                    fontFamily: 'inherit',
                                })}
                                rowData={filteredInfluencers}
                                columnDefs={influencerColumnDefs}
                                defaultColDef={defaultColDef}
                                pagination={true}
                                paginationPageSize={10}
                                paginationPageSizeSelector={[10, 20, 50]}
                                domLayout="normal"
                                rowHeight={60}
                                noRowsOverlayComponent={NoRowsOverlay}
                                noRowsOverlayComponentParams={{ text: "No applications found" }}
                            />
                        </div>
                    )}
                </div>
            </Modal>

            {/* Influencer Details Modal */}
            <Modal
                isOpen={showInfluencerDetailsModal}
                onClose={() => {
                    setShowInfluencerDetailsModal(false)
                    setSelectedInfluencer(null)
                    setSelectedApplication(null)
                }}
                title="Influencer Details"
                size="md"
            >
                {selectedInfluencer && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <div 
                                className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                                style={{ 
                                    background: `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`
                                }}
                            >
                                {selectedInfluencer.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{selectedInfluencer.name}</h3>
                                <p className="text-sm text-gray-600">{selectedInfluencer.email}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Total Followers</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {selectedInfluencer.total_followers >= 1000 
                                        ? `${(selectedInfluencer.total_followers / 1000).toFixed(1)}K` 
                                        : selectedInfluencer.total_followers}
                                </p>
                            </div>
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-1">Avg Engagement</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {selectedInfluencer.avg_engagement_rate.toFixed(1)}%
                                </p>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-xs text-gray-600 mb-1">Contact</p>
                            <p className="text-sm font-medium text-gray-900">{selectedInfluencer.mobile}</p>
                        </div>

                        {selectedApplication && (
                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <p className="text-xs text-gray-600 mb-2">Application Status</p>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                    selectedApplication.participation_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                    selectedApplication.participation_status === 'accepted' ? 'bg-green-100 text-green-800' :
                                    selectedApplication.participation_status === 'rejected' ? 'bg-red-100 text-red-800' :
                                    'bg-gray-100 text-gray-800'
                                }`}>
                                    {selectedApplication.participation_status}
                                </span>
                                <p className="text-xs text-gray-500 mt-2">
                                    Applied on: {new Date(selectedApplication.applied_at).toLocaleDateString()}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    )
}

export default CampaignApplications