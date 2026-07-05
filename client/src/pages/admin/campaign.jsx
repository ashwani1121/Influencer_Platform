import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "../../utils/axios";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { ChevronRight, Loader, Edit, Trash2, Plus, Calendar, Eye, Filter, X, Search, CheckCircle2, Circle } from "lucide-react"
import Modal from "../../components/admin/modal"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"
ModuleRegistry.registerModules([AllCommunityModule])
function Campaign(){
    const { theme }                                   = useTheme()
    const gridRef                                     = useRef()
    const [campaigns, setCampaigns]                   = useState([])
    const [loading, setLoading]                       = useState(false)
    const [showModal, setShowModal]                   = useState(false)
    const [modalMode, setModalMode]                   = useState("create") 
    const [selectedCampaign, setSelectedCampaign]     = useState(null)
    const [deleteConfirmModal, setDeleteConfirmModal] = useState(false)
    const [campaignToDelete, setCampaignToDelete]     = useState(null)
    const [isFilterOpen, setIsFilterOpen]             = useState(false)
    
    // Tab/Step state
    const [currentStep, setCurrentStep]               = useState(1)
    const [completedSteps, setCompletedSteps]         = useState([])
    const totalSteps = 6
    
    // Dropdown data
    const [platforms, setPlatforms]                   = useState([])
    const [languages, setLanguages]                   = useState([])
    const [categories, setCategories]                 = useState([])
    
    // Pagination
    const [pageSize, setPageSize]                     = useState(10)
    const [currentPage, setCurrentPage]               = useState(1)
    const isFetching                                  = useRef(false)

    // Search with typing animation 
    const [searchQuery, setSearchQuery]               = useState("")
    const [placeholder, setPlaceholder]               = useState("Search by title...")
    const [currentWordIndex, setCurrentWordIndex]     = useState(0)
    const [currentCharIndex, setCurrentCharIndex]     = useState(0)
    const [isDeleting, setIsDeleting]                 = useState(false)
    const [isSearchFocused, setIsSearchFocused]       = useState(false)
    const words                                       = ["title", "organization", "platform", "status"]
    
    // Filters
    const [filters, setFilters] = useState({
        campaign_status: "",
        social_media_platform_id: "",
        language_id: "",
        content_category_id: ""
    })
    
    // Platform-specific pricing tier configurations
    const platformPricingConfig = {
        1: {
            label: "Post Engagement",
            viewsLabel: "Engagements",
            viewsPlaceholder: "e.g., 1000 engagements",
            paymentLabel: "Payment",
            description: "Payment based on post engagements (likes, comments, shares)"
        },
        2: {
            label: "Reels/Post Views",
            viewsLabel: "Views/Impressions",
            viewsPlaceholder: "e.g., 5000 views",
            paymentLabel: "Payment",
            description: "Payment based on reels views or post impressions"
        }
    };
    
    // Form state
    const [formData, setFormData] = useState({
        title: "",
        organization_name: "",
        social_media_platforms: [],
        content_type: "post",
        duration: "",
        timeline_start: "",
        timeline_end: "",
        deadline: "",
        languages: [],
        pricing_tiers: {},
        overview: "",
        deliverables: [""],
        guidelines: [{ label: "", value: "" }],
        content_category_id: "",
        target_audience: {},
        budget: "",
        max_influencers: "",
        campaign_status: "draft",
        inside_india:0,
        pdf_files: [],
        video_files: [],
        image_files: [],
        attachment_urls: [""],
        attachment_url_labels: [""]
    })
    
    
    
    const [errors, setErrors] = useState({})

    // Helper function to get pricing config for a platform
    const getPlatformPricingConfig = useCallback((platformId) => {
        return platformPricingConfig[platformId] || {
            label: "Performance Metrics",
            viewsLabel: "Metrics Count",
            viewsPlaceholder: "e.g., 1000",
            paymentLabel: "Payment",
            description: "Payment based on performance metrics"
        };
    }, []);

    // FIXED: Typing animation only runs when search is focused or modal is closed
    useEffect(() => {
        if (showModal) return; // Stop animation when modal is open
        
        const typingSpeed = isDeleting ? 50 : 100
        const pauseTime   = 1500
        const timeout     = setTimeout(() => {
            const currentWord = words[currentWordIndex]
            if(!isDeleting && currentCharIndex < currentWord.length){
                setPlaceholder(
                    `Search by ${currentWord.substring(0, currentCharIndex + 1)}...`
                )
                setCurrentCharIndex((prev) => prev + 1)
            }else 
            if(isDeleting && currentCharIndex > 0){
                setPlaceholder(
                    `Search by ${currentWord.substring(0, currentCharIndex - 1)}...`
                )
                setCurrentCharIndex((prev) => prev - 1)
            }else 
            if(!isDeleting && currentCharIndex === currentWord.length){
                setTimeout(() => setIsDeleting(true), pauseTime)
            }else
            if(isDeleting && currentCharIndex === 0){
                setIsDeleting(false)
                setCurrentWordIndex((prev) => (prev + 1) % words.length)
            }
        }, typingSpeed)
        return () => clearTimeout(timeout)
    }, [currentCharIndex, currentWordIndex, isDeleting, words, showModal])

    // Auto-calculate budget whenever pricing tiers or max influencers change
    useEffect(() => {
        if (!formData.pricing_tiers || Object.keys(formData.pricing_tiers).length === 0) {
            setFormData(prev => ({ ...prev, budget: '' }));
            return;
        }
        // Calculate total budget from all platform-language combinations
        let totalPerInfluencer = 0;
        Object.keys(formData.pricing_tiers).forEach(compositeKey => {
            const tiers = formData.pricing_tiers[compositeKey];
            if (Array.isArray(tiers) && tiers.length > 0) {
                // Sum all tier payments for this platform-language combination
                const comboTotal = tiers.reduce((sum, tier) => {
                    const payment = parseFloat(tier.payment) || 0;
                    return sum + payment;
                }, 0);
                totalPerInfluencer += comboTotal;
            }
        });
        // Calculate total budget based on max influencers
        const maxInfluencers = formData.max_influencers ? parseInt(formData.max_influencers) : 1;
        const totalBudget = totalPerInfluencer * maxInfluencers;
        setFormData(prev => ({ 
            ...prev, 
            budget: totalBudget.toFixed(2)
        }));
    }, [formData.pricing_tiers, formData.max_influencers]);

    useEffect(() => {
        fetchDropdownData()
    }, [])

    useEffect(() => {
        fetchCampaigns()
    }, [currentPage, pageSize, searchQuery, filters])

    const fetchDropdownData = async () => {
        try {
            const [platformsRes, languagesRes, categoriesRes] = await Promise.all([
                axios.get("/socialmedia"),
                axios.get("/languages"),
                axios.get("/content-categories")
            ])
            
            setPlatforms(platformsRes.data.data || [])
            setLanguages(languagesRes.data.data || [])
            setCategories(categoriesRes.data.data || [])
        }catch(error) {
            console.error("Error fetching dropdown data:", error)
            toast.error("Failed to load form options")
        }
    }

    const fetchCampaigns = async () => {
        if (isFetching.current) return;
        isFetching.current = true;
        setLoading(true)
        try {
            const params = {
                page: currentPage,
                limit: pageSize,
                search: searchQuery,
                ...filters
            }
            
            const response = await axios.get("/campaigns", { params })
            
            if (response.data.success) {
                setCampaigns(response.data.data.campaigns || [])
            }
        }catch(error){
            console.error("Error fetching campaigns:", error)
            toast.error("Failed to fetch campaigns")
        }finally{
            setLoading(false)
            isFetching.current = false;
        }
    }

    const handleSearchChange = useCallback((e) => {
        setSearchQuery(e.target.value)
        setCurrentPage(1)
    }, [])

    const handleFilterChange = useCallback((name, value) => {
        setFilters(prev => ({ ...prev, [name]: value }))
        setCurrentPage(1)
    }, [])

    const resetFilters = useCallback(() => {
        setSearchQuery("")
        setFilters({
            campaign_status: "",
            social_media_platform_id: "",
            language_id: "",
            content_category_id: ""
        })
        setCurrentPage(1)
    }, [])

    const handleOpenModal = useCallback((mode, campaign = null) => {
        const safeParse = (data, fallback) => {
            if (Array.isArray(data) || (typeof data === 'object' && data !== null)) return data;
            if (typeof data === 'string') {
                try {
                    return JSON.parse(data) || fallback;
                } catch (e) {
                    return fallback;
                }
            }
            return fallback;
        };
        console.log(campaign,'selected campaign')
        setModalMode(mode)
        setSelectedCampaign(campaign)
        setCurrentStep(1)
        setCompletedSteps([])
        
        if (mode === "create") {
            setFormData({
                title: "",
                organization_name: "",
                social_media_platforms: [],
                content_type: "post",
                duration: "",
                timeline_start: "",
                timeline_end: "",
                deadline: "",
                languages: [],
                pricing_tiers: {},
                overview: "",
                deliverables: [""],
                guidelines: [{ label: "", value: "" }],
                content_category_id: "",
                target_audience: {},
                budget: "",
                max_influencers: "",
                campaign_status: "draft",
                inside_india:0,
                pdf_files: [],
                video_files: [],
                image_files: [],
                attachment_urls: [""],
                attachment_url_labels: [""]
            })
            setErrors({})
        }else 
        if(mode === "edit" && campaign){
            const platforms = safeParse(campaign.social_media_platforms, [])
            const languages = safeParse(campaign.languages, [])
            const pricingTiers = safeParse(campaign.pricing_tiers, {})
            let processedPricingTiers = {}
            // Check if pricing tiers already use composite keys (platformId_languageId)
            const hasCompositeKeys = Object.keys(pricingTiers).some(key => key.includes('_'))
            if (hasCompositeKeys) {
                // Already in new format with composite keys
                processedPricingTiers = pricingTiers
            } else {
                // Convert old format to new format
                // Old format: { "1": [tiers], "2": [tiers] }
                // New format: { "1_1": [tiers], "1_2": [tiers], "2_1": [tiers], "2_2": [tiers] }
                if (platforms.length > 0 && languages.length > 0) {
                    platforms.forEach(platformId => {
                        const platformTiers = pricingTiers[platformId]
                        if (platformTiers && Array.isArray(platformTiers)) {
                            // Assign the same tiers to all languages for this platform
                            // This is a migration strategy - you may want to handle this differently
                            languages.forEach(languageId => {
                                const compositeKey = `${platformId}_${languageId}`
                                processedPricingTiers[compositeKey] = JSON.parse(JSON.stringify(platformTiers)) // Deep copy
                            })
                        }
                    })
                } else if (platforms.length > 0) {
                    // Only platforms, no languages - keep old format temporarily
                    processedPricingTiers = pricingTiers
                } else {
                    // No platforms or languages - empty pricing tiers
                    processedPricingTiers = {}
                }
            }
            // Parse existing attachments
            const existingAttachments = safeParse(campaign.attachments, [])
            
            // Separate file attachments and URL attachments
            const fileAttachments = existingAttachments.filter(a => a.type !== 'link')
            const urlAttachments = existingAttachments.filter(a => a.type === 'link')
            
            // Get storage URL from environment
            const storageUrl = import.meta.env.VITE_STORAGE_URL || 'http://localhost:5000/uploads'
            // Format file attachments for MultiFileInput component
            const formatFileForDisplay = (attachment) => {
                const fileUrl = `${storageUrl}/campaigns/${attachment.filename}`
                
                // Determine MIME type based on file type
                let mimeType = 'application/octet-stream'
                if (attachment.type === 'pdf') {
                    mimeType = 'application/pdf'
                } else if (attachment.type === 'image') {
                    const ext = attachment.filename.split('.').pop().toLowerCase()
                    mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`
                } else if (attachment.type === 'video') {
                    const ext = attachment.filename.split('.').pop().toLowerCase()
                    mimeType = `video/${ext}`
                }
                
                return {
                    name: attachment.filename,
                    originalName: attachment.filename,
                    size: attachment.size || 0,
                    type: mimeType,
                    mimetype: mimeType,
                    url: fileUrl,
                    preview: attachment.type === 'image' ? fileUrl : null,
                    // Don't include the actual File object for existing files
                    isExisting: true
                }
            }
            // Separate files by type
            const pdfFiles = fileAttachments
                .filter(a => a.type === 'pdf')
                .map(formatFileForDisplay)
            
            const videoFiles = fileAttachments
                .filter(a => a.type === 'video')
                .map(formatFileForDisplay)
            
            const imageFiles = fileAttachments
                .filter(a => a.type === 'image')
                .map(formatFileForDisplay)
            
            // Format URL attachments
            const attachment_urls = urlAttachments.length > 0 
                ? urlAttachments.map(a => a.url || "") 
                : [""]
            const attachment_url_labels = urlAttachments.length > 0 
                ? urlAttachments.map(a => a.label || "") 
                : [""]
            
            setFormData({
                title: campaign.title || "",
                organization_name: campaign.organization_name || "",
                social_media_platforms: platforms,
                content_type: campaign.content_type || "post",
                duration: campaign.duration || "",
                timeline_start: campaign.timeline_start || "",
                timeline_end: campaign.timeline_end || "",
                deadline: campaign.deadline || "",
                languages: languages,
                pricing_tiers: processedPricingTiers,
                overview: campaign.overview || "",
                deliverables: safeParse(campaign.deliverables, [""]),
                guidelines: safeParse(campaign.guidelines, [{ label: "", value: "" }]),
                content_category_id: campaign.content_category_id || "",
                target_audience: safeParse(campaign.target_audience, {}),
                budget: campaign.budget || "",
                max_influencers: campaign.max_influencers || "",
                campaign_status: campaign.campaign_status || "draft",
                inside_india:campaign.inside_india || 0,
                existing_attachments: existingAttachments,
                pdf_files: pdfFiles,
                video_files: videoFiles,
                image_files: imageFiles,
                attachment_urls: attachment_urls,
                attachment_url_labels: attachment_url_labels
            })
            setErrors({})
        } else if (mode === "view" && campaign) {
            const platforms = safeParse(campaign.social_media_platforms, [])
            const pricingTiers = safeParse(campaign.pricing_tiers, {})
            
            let processedPricingTiers = {}
            if (typeof pricingTiers === 'object' && !Array.isArray(pricingTiers)) {
                processedPricingTiers = pricingTiers
            } else if (Array.isArray(pricingTiers) && platforms.length === 1) {
                processedPricingTiers[platforms[0]] = pricingTiers
            }
            
            // Parse existing attachments for view mode
            const existingAttachments = safeParse(campaign.attachments, [])
            const fileAttachments = existingAttachments.filter(a => a.type !== 'link')
            const urlAttachments = existingAttachments.filter(a => a.type === 'link')
            
            // Get storage URL from environment
            const storageUrl = import.meta.env.VITE_STORAGE_URL || 'http://localhost:5000/uploads'
            
            // Format file attachments for MultiFileInput component
            const formatFileForDisplay = (attachment) => {
                const fileUrl = `${storageUrl}/campaigns/${attachment.filename}`
                
                let mimeType = 'application/octet-stream'
                if (attachment.type === 'pdf') {
                    mimeType = 'application/pdf'
                } else if (attachment.type === 'image') {
                    const ext = attachment.filename.split('.').pop().toLowerCase()
                    mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`
                } else if (attachment.type === 'video') {
                    const ext = attachment.filename.split('.').pop().toLowerCase()
                    mimeType = `video/${ext}`
                }
                
                return {
                    name: attachment.filename,
                    originalName: attachment.filename,
                    size: attachment.size || 0,
                    type: mimeType,
                    mimetype: mimeType,
                    url: fileUrl,
                    preview: attachment.type === 'image' ? fileUrl : null,
                    isExisting: true
                }
            }
            
            const pdfFiles = fileAttachments
                .filter(a => a.type === 'pdf')
                .map(formatFileForDisplay)
            
            const videoFiles = fileAttachments
                .filter(a => a.type === 'video')
                .map(formatFileForDisplay)
            
            const imageFiles = fileAttachments
                .filter(a => a.type === 'image')
                .map(formatFileForDisplay)
            
            const attachment_urls = urlAttachments.length > 0 
                ? urlAttachments.map(a => a.url || "") 
                : [""]
            const attachment_url_labels = urlAttachments.length > 0 
                ? urlAttachments.map(a => a.label || "") 
                : [""]
            
            setFormData({
                title: campaign.title || "",
                organization_name: campaign.organization_name || "",
                social_media_platforms: platforms,
                content_type: campaign.content_type || "post",
                duration: campaign.duration || "",
                timeline_start: campaign.timeline_start || "",
                timeline_end: campaign.timeline_end || "",
                deadline: campaign.deadline || "",
                languages: safeParse(campaign.languages, []),
                pricing_tiers: processedPricingTiers,
                overview: campaign.overview || "",
                deliverables: safeParse(campaign.deliverables, [""]),
                guidelines: safeParse(campaign.guidelines, [{ label: "", value: "" }]),
                content_category_id: campaign.content_category_id || "",
                target_audience: safeParse(campaign.target_audience, {}),
                budget: campaign.budget || "",
                max_influencers: campaign.max_influencers || "",
                campaign_status: campaign.campaign_status || "draft",
                inside_india: campaign.inside_india || 0 ,
                existing_attachments: existingAttachments,
                pdf_files: pdfFiles,
                video_files: videoFiles,
                image_files: imageFiles,
                attachment_urls: attachment_urls,
                attachment_url_labels: attachment_url_labels
            })
            setErrors({})
        }
        
        setShowModal(true)
    }, [])

    const handleCloseModal = useCallback(() => {
        setShowModal(false)
        setSelectedCampaign(null)
        setErrors({})
        setCurrentStep(1)
        setCompletedSteps([])
    }, [])

    const handleInputChange = useCallback((e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }))
        }
    }, [errors])

    const handleSelectChange = useCallback((value, actionMeta) => {
        const name = actionMeta.name;

        setFormData(prev => ({
            ...prev,
            [name]: value ? value.value : ""
        }));

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    }, [errors]);

    const handleMultiSelectChange = useCallback((name, selectedValues) => {
        setFormData(prev => {
            const newData = { ...prev, [name]: selectedValues }
            
            if (name === "social_media_platforms" || name === "languages") {
                const currentPlatforms = name === "social_media_platforms" ? selectedValues : prev.social_media_platforms
                const currentLanguages = name === "languages" ? selectedValues : prev.languages
                
                const newPricingTiers = { ...prev.pricing_tiers }
                
                // Generate all platform-language combinations
                const validCombinations = []
                currentPlatforms.forEach(platformId => {
                    currentLanguages.forEach(languageId => {
                        const compositeKey = `${platformId}_${languageId}`
                        validCombinations.push(compositeKey)
                        
                        // Initialize if doesn't exist
                        if (!newPricingTiers[compositeKey]) {
                            newPricingTiers[compositeKey] = [{ views: "", payment: "" }]
                        }
                    })
                })
                
                // Remove invalid combinations
                Object.keys(newPricingTiers).forEach(compositeKey => {
                    if (!validCombinations.includes(compositeKey)) {
                        delete newPricingTiers[compositeKey]
                    }
                })
                
                newData.pricing_tiers = newPricingTiers
            }
            
            return newData
        })
        
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }))
        }
    }, [errors])

    // Update the pricing change handler to use composite keys
    const handlePlatformLanguagePricingChange = useCallback((compositeKey, tierIndex, field, value) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            if (!newPricingTiers[compositeKey]) {
                newPricingTiers[compositeKey] = []
            }
            newPricingTiers[compositeKey] = [...newPricingTiers[compositeKey]]
            newPricingTiers[compositeKey][tierIndex] = {
                ...newPricingTiers[compositeKey][tierIndex],
                [field]: value
            }
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const addPlatformLanguagePricingTier = useCallback((compositeKey) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            if (!newPricingTiers[compositeKey]) {
                newPricingTiers[compositeKey] = []
            }
            newPricingTiers[compositeKey] = [
                ...newPricingTiers[compositeKey],
                { views: "", payment: "" }
            ]
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const removePlatformLanguagePricingTier = useCallback((compositeKey, tierIndex) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            newPricingTiers[compositeKey] = newPricingTiers[compositeKey].filter(
                (_, idx) => idx !== tierIndex
            )
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const handlePlatformPricingChange = useCallback((platformId, tierIndex, field, value) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            if (!newPricingTiers[platformId]) {
                newPricingTiers[platformId] = []
            }
            newPricingTiers[platformId] = [...newPricingTiers[platformId]]
            newPricingTiers[platformId][tierIndex] = {
                ...newPricingTiers[platformId][tierIndex],
                [field]: value
            }
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const addPlatformPricingTier = useCallback((platformId) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            if (!newPricingTiers[platformId]) {
                newPricingTiers[platformId] = []
            }
            newPricingTiers[platformId] = [
                ...newPricingTiers[platformId],
                { views: "", payment: "" }
            ]
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const removePlatformPricingTier = useCallback((platformId, tierIndex) => {
        setFormData(prev => {
            const newPricingTiers = { ...prev.pricing_tiers }
            newPricingTiers[platformId] = newPricingTiers[platformId].filter(
                (_, idx) => idx !== tierIndex
            )
            return { ...prev, pricing_tiers: newPricingTiers }
        })
    }, [])

    const handleArrayChange = useCallback((arrayName, index, value) => {
        setFormData(prev => {
            const newArray = [...prev[arrayName]]
            newArray[index] = value
            return { ...prev, [arrayName]: newArray }
        })
    }, [])

    const handleArrayObjectChange = useCallback((arrayName, index, field, value) => {
        setFormData(prev => {
            const newArray = [...prev[arrayName]]
            newArray[index] = { ...newArray[index], [field]: value }
            return { ...prev, [arrayName]: newArray }
        })
    }, [])

    const addArrayItem = useCallback((arrayName, defaultValue) => {
        setFormData(prev => ({
            ...prev,
            [arrayName]: [...prev[arrayName], defaultValue]
        }))
    }, [])

    const removeArrayItem = useCallback((arrayName, index) => {
        setFormData(prev => ({
            ...prev,
            [arrayName]: prev[arrayName].filter((_, i) => i !== index)
        }))
    }, [])

    const handleFileChange = useCallback((e) => {
        const { name, files } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: Array.from(files)
        }))
    }, [])

    const handleMultiFileChange = useCallback((e) => {
        const { name } = e.target
        const files = e.target.files || []
        
        const fileArray = Array.from(files).map(file => ({
            name: file.name,
            size: file.size,
            type: file.type,
            file: file
        }))
        
        setFormData(prev => ({
            ...prev,
            [name]: [...prev[name], ...fileArray]
        }))
    }, [])

    const handleDeleteFile = useCallback((arrayName, index) => {
        setFormData(prev => ({
            ...prev,
            [arrayName]: prev[arrayName].filter((_, i) => i !== index)
        }))
    }, [])

    // Validate current step - memoized with useCallback
    const validateStep = useCallback((step) => {
        const newErrors = {}
        
        if (step === 1) {
            if (!formData.title?.trim()) {
                newErrors.title = "Title is required"
            }
            if (!formData.organization_name?.trim()) {
                newErrors.organization_name = "Organization name is required"
            }
            if (!formData.social_media_platforms || formData.social_media_platforms.length === 0) {
                newErrors.social_media_platforms = "At least one platform is required"
            }
            if (!formData.languages || formData.languages.length === 0) {
                newErrors.languages = "At least one language is required"
            }
        } else if (step === 2) {
            if (!formData.timeline_start) {
                newErrors.timeline_start = "Start date is required"
            }
            if (!formData.timeline_end) {
                newErrors.timeline_end = "End date is required"
            }
            if (!formData.deadline) {
                newErrors.deadline = "Deadline is required"
            }
            
            if (formData.timeline_start && formData.timeline_end) {
                const start = new Date(formData.timeline_start)
                const end = new Date(formData.timeline_end)
                if (start >= end) {
                    newErrors.timeline_end = "End date must be after start date"
                }
            }
            
            if (formData.timeline_end && formData.deadline) {
                const end = new Date(formData.timeline_end)
                const deadline = new Date(formData.deadline)
                if (deadline > end) {
                    newErrors.deadline = "Deadline should be before or equal to end date"
                }
            }
        } // Inside validateStep function, update step 3 validation:
        else if (step === 3) {
            const selectedPlatforms = formData.social_media_platforms || []
            const selectedLanguages = formData.languages || []
            const platformsArray = platforms?.socialmedia || platforms || []
            const languagesArray = languages?.languages || languages || []
            const pricingErrors = []
            
            if (selectedPlatforms.length === 0) {
                newErrors.pricing_tiers = "Please select platforms in Step 1 first"
            } else if (selectedLanguages.length === 0) {
                newErrors.pricing_tiers = "Please select languages in Step 1 first"
            } else {
                selectedPlatforms.forEach(platformId => {
                    const platform = platformsArray.find(p => p.id.toString() === platformId.toString())
                    const platformName = platform?.name || `Platform ${platformId}`
                    
                    selectedLanguages.forEach(languageId => {
                        const language = languagesArray.find(l => l.id.toString() === languageId.toString())
                        const languageName = language?.language_name || `Language ${languageId}`
                        const compositeKey = `${platformId}_${languageId}`
                        const tiers = formData.pricing_tiers[compositeKey] || []
                        
                        const hasValidTier = tiers.some(tier => tier.views && tier.payment)
                        
                        if (!hasValidTier) {
                            pricingErrors.push(`${platformName} (${languageName}): At least one complete pricing tier is required`)
                        }
                        
                        tiers.forEach((tier, index) => {
                            if (tier.views && !tier.payment) {
                                pricingErrors.push(`${platformName} (${languageName}), Tier ${index + 1}: Payment is required`)
                            }
                            if (!tier.views && tier.payment) {
                                pricingErrors.push(`${platformName} (${languageName}), Tier ${index + 1}: Views/Metrics is required`)
                            }
                        })
                    })
                })
                
                if (pricingErrors.length > 0) {
                    newErrors.pricing_tiers = pricingErrors[0]
                }
            }
        } else if (step === 4) {
            if (!formData.overview?.trim()) {
                newErrors.overview = "Overview is required"
            }
            
            const hasValidDeliverable = formData.deliverables.some(d => d?.trim())
            if (!hasValidDeliverable) {
                newErrors.deliverables = "At least one deliverable is required"
            }
        }
        // Step 5 (guidelines) and Step 6 (attachments) are optional - no validation needed
        
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [formData, platforms])

    const handleNextStep = useCallback(() => {
        if (validateStep(currentStep)) {
            if (!completedSteps.includes(currentStep)) {
                setCompletedSteps(prev => [...prev, currentStep])
            }
            setCurrentStep(prev => Math.min(prev + 1, totalSteps))
        } else {
            toast.error("Please fill in all required fields correctly")
        }
    }, [currentStep, completedSteps, validateStep])

    const handlePrevStep = useCallback(() => {
        setCurrentStep(prev => Math.max(prev - 1, 1))
        setErrors({})
    }, [])

    // FIXED: Prevent auto-navigation by adding explicit event handling
    const handleStepClick = useCallback((stepNumber) => {
        // Prevent default behavior
        if (modalMode === "view") {
            setCurrentStep(stepNumber)
            return
        }
        
        if (stepNumber < currentStep) {
            setCurrentStep(stepNumber)
            setErrors({})
            return
        }
        
        let canProceed = true
        for (let i = currentStep; i < stepNumber; i++) {
            if (!validateStep(i)) {
                canProceed = false
                toast.error(`Please complete Step ${i} before proceeding`)
                break
            } else {
                if (!completedSteps.includes(i)) {
                    setCompletedSteps(prev => [...prev, i])
                }
            }
        }
        
        if (canProceed) {
            setCurrentStep(stepNumber)
        }
    }, [currentStep, completedSteps, modalMode, validateStep])

    const handleSubmit = async (e) => {
        e.preventDefault()
        e.stopPropagation()
        
        let firstInvalidStep = null
        for (let i = 1; i <= totalSteps; i++) {
            if (!validateStep(i)) {
                if (firstInvalidStep === null) {
                    firstInvalidStep = i
                }
            }
        }
        
        if (firstInvalidStep !== null) {
            setCurrentStep(firstInvalidStep)
            toast.error(`Please complete Step ${firstInvalidStep} correctly`)
            return
        }
        
        setLoading(true)
        
        try {
            const formDataToSend = new FormData()
            
            Object.keys(formData).forEach(key => {
                if (!['pdf_files', 'video_files', 'image_files', 'pricing_tiers', 'deliverables', 'guidelines', 'target_audience', 'attachment_urls', 'attachment_url_labels', 'social_media_platforms', 'languages', 'existing_attachments'].includes(key)) {
                    if (formData[key] !== null && formData[key] !== undefined && formData[key] !== "") {
                        formDataToSend.append(key, formData[key])
                    }
                }
            })

            formDataToSend.append('social_media_platforms', JSON.stringify(formData.social_media_platforms))
            formDataToSend.append('languages', JSON.stringify(formData.languages))

            const processedPricingTiers = {}
            Object.keys(formData.pricing_tiers).forEach(platformId => {
                const validTiers = formData.pricing_tiers[platformId].filter(
                    tier => tier.views && tier.payment
                )
                if (validTiers.length > 0) {
                    processedPricingTiers[platformId] = validTiers
                }
            })
            formDataToSend.append('pricing_tiers', JSON.stringify(processedPricingTiers))
            
            // Handle file attachments - separate new uploads from existing files
            formData.pdf_files.forEach((fileObj) => {
                // Only append new files (those with the file property)
                if (fileObj.file) {
                    formDataToSend.append('pdf_files', fileObj.file)
                }
            })
            formData.video_files.forEach((fileObj) => {
                if (fileObj.file) {
                    formDataToSend.append('video_files', fileObj.file)
                }
            })
            formData.image_files.forEach((fileObj) => {
                if (fileObj.file) {
                    formDataToSend.append('image_files', fileObj.file)
                }
            })
            
            // For edit mode, send list of existing files to keep
            if (modalMode === "edit") {
                const existingFilesToKeep = [
                    ...formData.pdf_files.filter(f => f.isExisting).map(f => ({ 
                        type: 'pdf', 
                        filename: f.name, 
                        size: f.size,
                        label: 'Design reference'
                    })),
                    ...formData.video_files.filter(f => f.isExisting).map(f => ({ 
                        type: 'video', 
                        filename: f.name, 
                        size: f.size,
                        label: 'Design reference'
                    })),
                    ...formData.image_files.filter(f => f.isExisting).map(f => ({ 
                        type: 'image', 
                        filename: f.name, 
                        size: f.size,
                        label: ''
                    }))
                ]
                
                if (existingFilesToKeep.length > 0) {
                    formDataToSend.append('existing_file_attachments', JSON.stringify(existingFilesToKeep))
                }
            }
            
            // Handle URL attachments - Send as JSON arrays
            const validUrls = formData.attachment_urls.filter((url, index) => 
                url?.trim() && formData.attachment_url_labels[index]?.trim()
            )
            if (validUrls.length > 0) {
                const validLabels = validUrls.map((_, index) => {
                    const originalIndex = formData.attachment_urls.findIndex((u, i) => 
                        u?.trim() && formData.attachment_url_labels[i]?.trim() && 
                        formData.attachment_urls.filter((url, idx) => 
                            idx <= i && url?.trim() && formData.attachment_url_labels[idx]?.trim()
                        ).length === index + 1
                    )
                    return formData.attachment_url_labels[originalIndex]
                })
                formDataToSend.append('attachment_urls', JSON.stringify(validUrls))
                formDataToSend.append('attachment_url_labels', JSON.stringify(validLabels))
            }
            
            const validDeliverables = formData.deliverables.filter(d => d?.trim())
            if (validDeliverables.length > 0) {
                formDataToSend.append('deliverables', JSON.stringify(validDeliverables))
            }
            
            const validGuidelines = formData.guidelines.filter(
                g => g.label?.trim() && g.value?.trim()
            )
            if (validGuidelines.length > 0) {
                formDataToSend.append('guidelines', JSON.stringify(validGuidelines))
            }
            
            if (Object.keys(formData.target_audience).length > 0) {
                formDataToSend.append('target_audience', JSON.stringify(formData.target_audience))
            }
            
            let response
            if (modalMode === "create") {
                response = await axios.post("/campaigns", formDataToSend, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
            } else {
                response = await axios.put(`/campaigns/${selectedCampaign.id}`, formDataToSend, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
            }
            
            if (response.data.success) {
                toast.success(
                    modalMode === "create" 
                        ? "Campaign created successfully" 
                        : "Campaign updated successfully"
                )
                handleCloseModal()
                fetchCampaigns()
            }
        } catch(error) {
            console.error("Error saving campaign:", error)
            
            if (error.response?.data) {
                const backendError = error.response.data
                const errorMessage = backendError.message || backendError.error || "Failed to save campaign"
                const errorLower = errorMessage.toLowerCase()
                
                if (errorLower.includes('title') || errorLower.includes('organization') || 
                    errorLower.includes('platform') || errorLower.includes('language')) {
                    setCurrentStep(1)
                    toast.error(`Step 1 Error: ${errorMessage}`)
                } else if (errorLower.includes('timeline') || errorLower.includes('date') || 
                        errorLower.includes('deadline') || errorLower.includes('budget')) {
                    setCurrentStep(2)
                    toast.error(`Step 2 Error: ${errorMessage}`)
                } else if (errorLower.includes('pricing') || errorLower.includes('tier') || 
                        errorLower.includes('payment') || errorLower.includes('views')) {
                    setCurrentStep(3)
                    toast.error(`Step 3 Error: ${errorMessage}`)
                } else if (errorLower.includes('overview') || errorLower.includes('deliverable')) {
                    setCurrentStep(4)
                    toast.error(`Step 4 Error: ${errorMessage}`)
                } else if (errorLower.includes('guideline')) {
                    setCurrentStep(5)
                    toast.error(`Step 5 Error: ${errorMessage}`)
                } else {
                    toast.error(errorMessage)
                }
                
                if (backendError.errors && typeof backendError.errors === 'object') {
                    setErrors(backendError.errors)
                }
            } else {
                toast.error("Failed to save campaign. Please try again.")
            }
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteClick = useCallback((campaign) => {
        setCampaignToDelete(campaign)
        setDeleteConfirmModal(true)
    }, [])

    const handleDeleteConfirm = async () => {
        if (!campaignToDelete) return  
        setLoading(true)
        try {
            const response = await axios.delete(`/campaigns/${campaignToDelete.id}`)
            if (response.data.success) {
                toast.success("Campaign deleted successfully")
                setDeleteConfirmModal(false)
                setCampaignToDelete(null)
                fetchCampaigns()
            }
        }catch(error) {
            console.error("Error deleting campaign:", error)
            toast.error(error.response?.data?.message || "Failed to delete campaign")
        }finally{
            setLoading(false)
        }
    }

    // Step indicator component - Added dependency array and event.preventDefault
    const StepIndicator = React.memo(() => {
        const steps = [
            { number: 1, title: "Basic Info" },
            { number: 2, title: "Timeline" },
            { number: 3, title: "Pricing" },
            { number: 4, title: "Deliverables" },
            { number: 5, title: "Guidelines" },
            { number: 6, title: "Attachments" }
        ]

        return (
            <div className="mb-6 sm:mb-8">
                <div className="flex items-center justify-between overflow-x-auto pb-2 sm:pb-0">
                    {steps.map((step, index) => (
                        <React.Fragment key={step.number}>
                            <div className="mt-1 flex flex-col items-center flex-1 min-w-[60px] sm:min-w-0">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleStepClick(step.number);
                                    }}
                                    disabled={modalMode === "view" ? false : step.number > currentStep && !completedSteps.includes(step.number - 1)}
                                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-semibold transition-all text-sm sm:text-base ${
                                        currentStep === step.number
                                            ? 'bg-gradient-to-r bg-[#5325A4] bg-[#2B0A66] text-white shadow-lg scale-110'
                                            : completedSteps.includes(step.number) || currentStep > step.number
                                            ? 'bg-green-500 text-white cursor-pointer hover:bg-green-600'
                                            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                    }`}
                                >
                                    {completedSteps.includes(step.number) || currentStep > step.number ? (
                                        <CheckCircle2 size={16} className="sm:w-5 sm:h-5" />
                                    ) : (
                                        step.number
                                    )}
                                </button>
                                <span className={`text-[10px] sm:text-xs mt-1 sm:mt-2 font-medium text-center px-1 ${
                                    currentStep === step.number ? 'text-purple-800' : 'text-gray-500'
                                }`}>
                                    {step.title}
                                </span>
                            </div>
                            {index < steps.length - 1 && (
                                <div className={`flex-1 h-0.5 sm:h-1 mx-1 sm:mx-2 rounded transition-all ${
                                    completedSteps.includes(step.number) || currentStep > step.number ? 'bg-green-500' : 'bg-gray-200'
                                }`} />
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>
        )
    }, [currentStep, completedSteps, modalMode, handleStepClick])

    const renderPricingTiersSection = useCallback(() => {
        const selectedPlatforms = formData.social_media_platforms || []
        const selectedLanguages = formData.languages || []
        if (selectedPlatforms.length === 0) {
            return (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                    <p className="font-medium mb-1 text-yellow-800">⚠️ Platform Selection Required</p>
                    <p className="text-sm text-yellow-700">Please select at least one social media platform in Step 1 to configure pricing tiers.</p>
                    <ThemeUI.Button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            handleStepClick(1);
                        }}
                        className="mt-4"
                        gradientColors={{
                            start: theme.primaryGradientStart,
                            end: theme.primaryGradientEnd,
                        }}
                    >
                        Go to Step 1
                    </ThemeUI.Button>
                </div>
            )
        }
        
        if (selectedLanguages.length === 0) {
            return (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                    <p className="font-medium mb-1 text-yellow-800">⚠️ Language Selection Required</p>
                    <p className="text-sm text-yellow-700">Please select at least one language in Step 1 to configure pricing tiers.</p>
                    <ThemeUI.Button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            handleStepClick(1);
                        }}
                        className="mt-4"
                        gradientColors={{
                            start: theme.primaryGradientStart,
                            end: theme.primaryGradientEnd,
                        }}
                    >
                        Go to Step 1
                    </ThemeUI.Button>
                </div>
            )
        }
        
        const platformsArray = platforms?.socialmedia || platforms || []
        const languagesArray = languages?.languages || languages || []
        
        return (
            <div className="space-y-6">
                {errors.pricing_tiers && (
                    <div className="text-red-500 text-sm bg-red-50 border border-red-200 rounded p-3">
                        {errors.pricing_tiers}
                    </div>
                )}
                
                {selectedPlatforms.map(platformId => {
                    const platform = platformsArray.find(p => p.id.toString() === platformId.toString())
                    
                    if (!platform) {
                        console.warn(`Platform not found for ID: ${platformId}`)
                        return null
                    }
                    
                    return (
                        <div key={platformId} className="border border-gray-300 rounded-lg p-6 bg-white shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                {platform.icon && (
                                    <div className="flex items-center justify-center w-12 h-12">
                                        <img 
                                            src={platform.icon}
                                            alt={platform.name}
                                            className="w-10 h-10 sm:w-12 sm:h-12 object-contain rounded"
                                        />
                                    </div>
                                )}
                                <div>
                                    <h4 className="font-semibold text-gray-900 text-lg">
                                        {platform.name}
                                    </h4>
                                    <p className="text-sm text-gray-500">
                                        Configure pricing for each language
                                    </p>
                                </div>
                            </div>
                            
                            <div className="space-y-4">
                                {selectedLanguages.map(languageId => {
                                    const language = languagesArray.find(l => l.id.toString() === languageId.toString())
                                    const compositeKey = `${platformId}_${languageId}`
                                    const tiers = formData.pricing_tiers[compositeKey] || []
                                    const config = getPlatformPricingConfig(parseInt(platformId))
                                    
                                    if (!language) {
                                        console.warn(`Language not found for ID: ${languageId}`)
                                        return null
                                    }
                                    
                                    return (
                                        <div key={compositeKey} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
                                                <div>
                                                    <h5 className="font-medium text-gray-800 text-base">
                                                        {language.language_name}
                                                    </h5>
                                                    <p className="text-xs text-gray-500">
                                                        {config.description}
                                                    </p>
                                                </div>
                                                {modalMode !== "view" && (
                                                    <ThemeUI.Button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            addPlatformLanguagePricingTier(compositeKey);
                                                        }}
                                                        gradientColors={{
                                                            start: theme.primaryGradientStart,
                                                            end: theme.primaryGradientEnd,
                                                        }}
                                                        className="w-full sm:w-auto text-sm"
                                                    >
                                                        <Plus size={14} className="mr-1" />
                                                        Add Tier
                                                    </ThemeUI.Button>
                                                )}
                                            </div>
                                            
                                            <div className="space-y-3">
                                                {tiers.length === 0 && modalMode !== "view" && (
                                                    <div className="text-sm text-gray-500 italic bg-white rounded p-3 border border-gray-200 text-center">
                                                        No pricing tiers yet. Click "Add Tier" to create one.
                                                    </div>
                                                )}
                                                
                                                {tiers.map((tier, index) => (
                                                    <div key={index} className="flex flex-col sm:flex-row gap-3 items-start bg-white rounded p-3 border border-gray-200">
                                                        <div className="flex-1 w-full">
                                                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                                                {config.viewsLabel}
                                                            </label>
                                                            <ThemeUI.Input
                                                                type="number"
                                                                value={tier.views}
                                                                onChange={(e) => handlePlatformLanguagePricingChange(
                                                                    compositeKey, 
                                                                    index, 
                                                                    "views", 
                                                                    e.target.value
                                                                )}
                                                                placeholder={config.viewsPlaceholder}
                                                                disabled={modalMode === "view"}
                                                            />
                                                        </div>
                                                        <div className="flex-1 w-full">
                                                            <label className="text-xs font-medium text-gray-700 mb-1 block">
                                                                {config.paymentLabel} (₹)
                                                            </label>
                                                            <ThemeUI.Input
                                                                type="number"
                                                                value={tier.payment}
                                                                onChange={(e) => handlePlatformLanguagePricingChange(
                                                                    compositeKey, 
                                                                    index, 
                                                                    "payment", 
                                                                    e.target.value
                                                                )}
                                                                placeholder="Payment amount"
                                                                step="0.01"
                                                                disabled={modalMode === "view"}
                                                            />
                                                        </div>
                                                        {modalMode !== "view" && tiers.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    removePlatformLanguagePricingTier(compositeKey, index);
                                                                }}
                                                                className="p-2 hover:bg-red-50 rounded-md sm:mt-5 self-end sm:self-auto"
                                                                title="Remove tier"
                                                            >
                                                                <Trash2 size={16} className="text-red-500" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )
                })}
            </div>
        )
    }, [formData.social_media_platforms, formData.languages, formData.pricing_tiers, platforms, languages, errors.pricing_tiers, modalMode, theme, handleStepClick, getPlatformPricingConfig, addPlatformLanguagePricingTier, handlePlatformLanguagePricingChange, removePlatformLanguagePricingTier])

    // Render current step content - Memoized
    const renderStepContent   = useMemo(() => {
        const platformsArray  = platforms?.socialmedia || platforms || [];
        const languagesArray  = languages?.languages || languages || [];
        const categoriesArray = categories?.categories || categories || [];
        const platformOptions = Array.isArray(platformsArray) ? platformsArray.map(p => ({
            value: p.id.toString(),
            label: p.name
        })) : [];
        const languageOptions = Array.isArray(languagesArray) ? languagesArray.map(l => ({
            value: String(l.id),
            label: l.language_name
        })) : [];
        
        const categoryOptions = Array.isArray(categoriesArray) ? categoriesArray.map(c => ({
            value: String(c.id),
            label: c.category_name
        })) : [];
        
        const contentTypeOptions = [
            { value: "reel", label: "Reel" },
            { value: "video", label: "Video" },
        ]

        const statusOptions = [
            { value: "draft", label: "Draft" },
            { value: "active", label: "Active" },
            { value: "paused", label: "Paused" },
            { value: "completed", label: "Completed" },
            { value: "cancelled", label: "Cancelled" }
        ]
        const InsideIndiaOptions = [
            { value: 1, label: "Yes" },
            { value: 0, label: "No" },
        ]
        switch (currentStep) {
            case 1:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                            <ThemeUI.FormField
                                label="Campaign Title"
                                name="title"
                                required
                                error={errors.title}
                            >
                                <ThemeUI.Input
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    placeholder="Enter campaign title"
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            <ThemeUI.FormField
                                label="Organization Name"
                                name="organization_name"
                                required
                                error={errors.organization_name}
                            >
                                <ThemeUI.Input
                                    name="organization_name"
                                    value={formData.organization_name}
                                    onChange={handleInputChange}
                                    placeholder="Enter organization name"
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Social Media Platforms"
                                name="social_media_platforms"
                                required
                                error={errors.social_media_platforms}
                            >
                                <ThemeUI.Select
                                    id="social_media_platforms"
                                    name="social_media_platforms"
                                    isMulti
                                    value={formData.social_media_platforms}
                                    onChange={(selectedValues) => handleMultiSelectChange("social_media_platforms", selectedValues)}
                                    options={platformOptions}
                                    placeholder="Select platforms"
                                    isDisabled={modalMode === "view"}
                                    error={errors.social_media_platforms}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Content Type"
                                name="content_type"
                                required
                            >
                                <ThemeUI.Select
                                    name="content_type"
                                    value={formData.content_type}
                                    onChange={handleSelectChange}
                                    options={contentTypeOptions}
                                    placeholder="Select content type"
                                    isSearchable={false}
                                    isDisabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Duration"
                                name="duration"
                            >
                                <ThemeUI.Input
                                    name="duration"
                                    value={formData.duration}
                                    onChange={handleInputChange}
                                    placeholder="e.g., 30 sec, 1 min"
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Languages"
                                name="languages"
                                required
                                error={errors.languages}
                            >
                                <ThemeUI.Select
                                    id="languages"
                                    name="languages"
                                    isMulti
                                    value={formData.languages}
                                    onChange={(selectedValues) => handleMultiSelectChange("languages", selectedValues)}
                                    options={languageOptions}
                                    placeholder="Select languages"
                                    isDisabled={modalMode === "view"}
                                    error={errors.languages}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Content Category"
                                name="content_category_id"
                            >
                                <ThemeUI.Select
                                    name="content_category_id"
                                    value={formData.content_category_id}
                                    onChange={handleSelectChange}
                                    options={categoryOptions}
                                    placeholder="Select category"
                                    isDisabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            
                            <ThemeUI.FormField
                                label="Campaign Status"
                                name="campaign_status"
                                required
                            >
                                <ThemeUI.Select
                                    name="campaign_status"
                                    value={formData.campaign_status}
                                    onChange={handleSelectChange}
                                    options={statusOptions}
                                    placeholder="Select status"
                                    isSearchable={false}
                                    isDisabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>

                            <ThemeUI.FormField
                                label="Inside India"
                                name="inside_india"
                                required
                            >
                                <ThemeUI.Select
                                    name="inside_india"
                                    value={formData.inside_india}
                                    onChange={handleSelectChange}
                                    options={InsideIndiaOptions}
                                    placeholder="Select Yes or No"
                                    isSearchable={false}
                                    isDisabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                        </div>
                    </div>
                )

            case 2:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Timeline & Budget</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                            <ThemeUI.FormField
                                label="Start Date"
                                name="timeline_start"
                                required
                                error={errors.timeline_start}
                            >
                                <ThemeUI.Input
                                    type="date"
                                    name="timeline_start"
                                    value={formData.timeline_start}
                                    onChange={handleInputChange}
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            <ThemeUI.FormField
                                label="End Date"
                                name="timeline_end"
                                required
                                error={errors.timeline_end}
                            >
                                <ThemeUI.Input
                                    type="date"
                                    name="timeline_end"
                                    value={formData.timeline_end}
                                    onChange={handleInputChange}
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                            <ThemeUI.FormField
                                label="Submission Deadline"
                                name="deadline"
                                required
                                error={errors.deadline}
                            >
                                <ThemeUI.Input
                                    type="date"
                                    name="deadline"
                                    value={formData.deadline}
                                    onChange={handleInputChange}
                                    disabled={modalMode === "view"}
                                />
                            </ThemeUI.FormField>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mt-6">
                            <ThemeUI.FormField
                                label="Total Budget (Auto-calculated)"
                                name="budget"
                            >
                                <ThemeUI.Input
                                    type="text"
                                    name="budget"
                                    value={formData.budget ? `₹${parseFloat(formData.budget).toFixed(2)}` : 'Not yet calculated'}
                                    placeholder="Will be calculated from pricing tiers"
                                    disabled={true}
                                    readOnly={true}
                                    className="bg-gray-100 cursor-not-allowed"
                                />
                                <p className="text-xs text-gray-500 mt-1">Budget is automatically calculated from all pricing tiers across platforms and languages</p>
                            </ThemeUI.FormField>
                            <ThemeUI.FormField
                                label="Maximum Influencers"
                                name="max_influencers"
                            >
                                <ThemeUI.Input
                                    type="number"
                                    name="max_influencers"
                                    value={formData.max_influencers}
                                    onChange={handleInputChange}
                                    placeholder="0"
                                    disabled={modalMode === "view"}
                                />
                                <p className="text-xs text-gray-500 mt-1">Leave empty for unlimited influencers</p>
                            </ThemeUI.FormField>
                        </div>
                    </div>
                )

            case 3:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Pricing Tiers by Platform</h3>
                        {renderPricingTiersSection()}
                    </div>
                )

            case 4:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Overview & Deliverables</h3>
                        
                        <ThemeUI.FormField
                            label="Campaign Overview"
                            name="overview"
                            required
                            error={errors.overview}
                        >
                            <ThemeUI.Textarea
                                name="overview"
                                value={formData.overview}
                                onChange={handleInputChange}
                                placeholder="Describe the campaign objectives, target audience, key messages..."
                                rows={6}
                                disabled={modalMode === "view"}
                            />
                        </ThemeUI.FormField>
                        
                        <div>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                                <label className="text-sm font-medium text-gray-700">
                                    Deliverables {errors.deliverables && <span className="text-red-500 text-xs ml-2">{errors.deliverables}</span>}
                                </label>
                                {modalMode !== "view" && (
                                    <ThemeUI.Button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            addArrayItem("deliverables", "");
                                        }}
                                        gradientColors={{
                                            start: theme.primaryGradientStart,
                                            end: theme.primaryGradientEnd,
                                        }}
                                        className="w-full sm:w-auto"
                                    >
                                        <Plus size={16} className="mr-2" />
                                        Add Deliverable
                                    </ThemeUI.Button>
                                )}
                            </div>
                            <div className="space-y-3">
                                {formData.deliverables.map((deliverable, index) => (
                                    <div key={index} className="flex gap-3 items-start">
                                        <div className="flex-1">
                                            <ThemeUI.Input
                                                value={deliverable}
                                                onChange={(e) => handleArrayChange("deliverables", index, e.target.value)}
                                                placeholder="e.g., 1 YouTube Video (5-8 min)"
                                                disabled={modalMode === "view"}
                                            />
                                        </div>
                                        {modalMode !== "view" && formData.deliverables.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    removeArrayItem("deliverables", index);
                                                }}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-md flex-shrink-0"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )

            case 5:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Technical Guidelines</h3>
                        
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                            <p className="text-sm text-gray-600">Specify technical requirements for content creation (Optional)</p>
                            {modalMode !== "view" && (
                                <ThemeUI.Button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        addArrayItem("guidelines", { label: "", value: "" });
                                    }}
                                    gradientColors={{
                                        start: theme.primaryGradientStart,
                                        end: theme.primaryGradientEnd,
                                    }}
                                    className="w-full sm:w-auto"
                                >
                                    <Plus size={16} className="mr-2" />
                                    Add Guideline
                                </ThemeUI.Button>
                            )}
                        </div>
                        
                        <div className="space-y-4">
                            {formData.guidelines.map((guideline, index) => (
                                <div key={index} className="bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200">
                                    <div className="flex flex-col sm:flex-row gap-3 items-start">
                                        <div className="flex-1 w-full">
                                            <label className="text-xs font-medium text-gray-600 mb-2 block">Label</label>
                                            <ThemeUI.Input
                                                value={guideline.label}
                                                onChange={(e) => handleArrayObjectChange("guidelines", index, "label", e.target.value)}
                                                placeholder="e.g., Aspect Ratio, Resolution, Duration"
                                                disabled={modalMode === "view"}
                                            />
                                        </div>
                                        <div className="flex-1 w-full">
                                            <label className="text-xs font-medium text-gray-600 mb-2 block">Value</label>
                                            <ThemeUI.Input
                                                value={guideline.value}
                                                onChange={(e) => handleArrayObjectChange("guidelines", index, "value", e.target.value)}
                                                placeholder="e.g., 1:1 Square, 1080x1080px, 30-60 sec"
                                                disabled={modalMode === "view"}
                                            />
                                        </div>
                                        {modalMode !== "view" && formData.guidelines.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    removeArrayItem("guidelines", index);
                                                }}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-md sm:mt-6 self-end sm:self-auto"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )

            case 6:
                return (
                    <div className="space-y-6">
                        <h3 className="text-xl font-semibold text-gray-900 mb-6">Attachments (Optional)</h3>
                        
                        {modalMode !== "view" ? (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                                    <ThemeUI.FormField label="PDF Files">
                                        <ThemeUI.MultiFileInput
                                            id="pdf_files"
                                            name="pdf_files"
                                            onChange={handleMultiFileChange}
                                            accept=".pdf"
                                            files={formData.pdf_files}
                                            onDeleteFile={(index) => handleDeleteFile("pdf_files", index)}
                                            maxFiles={5}
                                            maxSize={10}
                                            placeholder="Upload PDFs (max 5, 10MB each)"
                                        />
                                    </ThemeUI.FormField>
                                    
                                    <ThemeUI.FormField label="Video Files">
                                        <ThemeUI.MultiFileInput
                                            id="video_files"
                                            name="video_files"
                                            accept="video/*"
                                            files={formData.video_files}
                                            onChange={handleMultiFileChange}
                                            onDeleteFile={(index) => handleDeleteFile("video_files", index)}
                                            maxFiles={5}
                                            maxSize={50}
                                            placeholder="Upload Videos (max 5, 50MB each)"
                                        />
                                    </ThemeUI.FormField>
                                    
                                    <ThemeUI.FormField label="Image Files">
                                        <ThemeUI.MultiFileInput
                                            id="image_files"
                                            name="image_files"
                                            accept="image/*"
                                            files={formData.image_files}
                                            onChange={handleMultiFileChange}
                                            onDeleteFile={(index) => handleDeleteFile("image_files", index)}
                                            maxFiles={10}
                                            maxSize={5}
                                            placeholder="Upload Images (max 10, 5MB each)"
                                        />
                                    </ThemeUI.FormField>
                                </div>
                                
                                <div className="pt-4 border-t border-gray-200">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                                        <label className="text-sm font-medium text-gray-700">URL Attachments</label>
                                        <ThemeUI.Button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                addArrayItem("attachment_urls", "");
                                                addArrayItem("attachment_url_labels", "");
                                            }}
                                            gradientColors={{
                                                start: theme.primaryGradientStart,
                                                end: theme.primaryGradientEnd,
                                            }}
                                            className="w-full sm:w-auto"
                                        >
                                            <Plus size={16} className="mr-2" />
                                            Add URL
                                        </ThemeUI.Button>
                                    </div>
                                    <div className="space-y-3">
                                        {formData.attachment_urls.map((url, index) => (
                                            <div key={index} className="flex flex-col sm:flex-row gap-3 items-start bg-gray-50 p-3 sm:p-4 rounded-lg">
                                                <div className="flex-1 w-full">
                                                    <label className="text-xs font-medium text-gray-600 mb-2 block">Label</label>
                                                    <ThemeUI.Input
                                                        value={formData.attachment_url_labels[index]}
                                                        onChange={(e) => handleArrayChange("attachment_url_labels", index, e.target.value)}
                                                        placeholder="e.g., Reference Material"
                                                    />
                                                </div>
                                                <div className="flex-1 w-full">
                                                    <label className="text-xs font-medium text-gray-600 mb-2 block">URL</label>
                                                    <ThemeUI.Input
                                                        value={url}
                                                        onChange={(e) => handleArrayChange("attachment_urls", index, e.target.value)}
                                                        placeholder="https://example.com"
                                                    />
                                                </div>
                                                {formData.attachment_urls.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            removeArrayItem("attachment_urls", index);
                                                            removeArrayItem("attachment_url_labels", index);
                                                        }}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-md sm:mt-6 self-end sm:self-auto"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-gray-50 rounded-lg p-6 text-center text-gray-500">
                                Attachments view mode
                            </div>
                        )}
                    </div>
                )
            default:
                return null
        }
    }, [currentStep, formData, errors, modalMode, theme, platforms, languages, categories, handleInputChange, handleSelectChange, handleMultiSelectChange, handleArrayChange, handleArrayObjectChange, addArrayItem, removeArrayItem, handleMultiFileChange, handleDeleteFile, renderPricingTiersSection])

    // AG Grid column definitions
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
            headerName: "Title",
            field: "title",
            flex: 1.5,
            minWidth: 200,
            cellRenderer: (params) => (
                <div className="flex flex-col py-1">
                    <span className="font-medium">{params.value}</span>
                    <span className="text-xs text-gray-500 mb-2">{params.data.organization_name}</span>
                </div>
            )
        },
        {
            headerName: "Platforms",
            field: "platforms",
            width: 180,
            valueFormatter: (params) => {
                const platforms = params.value || []
                return platforms.map(p => p.name).join(', ') || '-'
            },
            cellRenderer: (params) => {
                const platforms = params.data.platforms || []
                if (platforms.length === 0) return <span className="text-gray-400">-</span>
                return (
                    <div className="flex flex-wrap gap-1">
                        {platforms.map((platform, idx) => (
                            <span key={idx} className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-medium">
                                {platform.name}
                            </span>
                        ))}
                    </div>
                )
            }
        },
        {
            headerName: "Languages",
            field: "language_details",
            width: 150,
            valueFormatter: (params) => {
                const languages = params.value || []
                return languages.map(l => l.language_name).join(', ') || '-'
            },
            cellRenderer: (params) => {
                const languages = params.data.language_details || []
                if(languages.length === 0) return <span className="text-gray-400">-</span>
                return(
                    <div className="flex flex-wrap gap-1">
                        {languages.map((lang, idx) => (
                            <span key={idx} className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-medium">
                                {lang.name}
                            </span>
                        ))}
                    </div>
                )
            }
        },
        {
            headerName: "Content Type",
            field: "content_type",
            width: 120,
            cellRenderer: (params) => (
                <span className="capitalize">{params.value}</span>
            )
        },
        {
            headerName: "Timeline",
            field: "timeline_start",
            width: 180,
            cellRenderer: (params) => (
                <div className="flex items-center gap-1 text-xs">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(params.data.timeline_start).toLocaleDateString()}</span>
                    <span>-</span>
                    <span>{new Date(params.data.timeline_end).toLocaleDateString()}</span>
                </div>
            )
        },
        {
            headerName: "Status",
            field: "campaign_status",
            width: 120,
            cellRenderer: (params) => {
                const statusColors = {
                    draft: "bg-gray-100 text-gray-800",
                    active: "bg-green-100 text-green-800",
                    paused: "bg-yellow-100 text-yellow-800",
                    completed: "bg-blue-100 text-blue-800",
                    cancelled: "bg-red-100 text-red-800"
                }
                return (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusColors[params.value]}`}>
                        {params.value}
                    </span>
                )
            }
        },
        {
            headerName: "Budget",
            field: "budget",
            width: 120,
            cellRenderer: (params) => params.value ? `$${params.value}` : "-"
        },
        {
            headerName: "Actions",
            width: 120,
            pinned: "right",
            lockPinned: true,
            suppressMovable: true,
            cellRenderer: (params) => (
                <div className="flex items-center justify-center gap-2 h-full">
                    <button
                        onClick={() => handleOpenModal("edit", params.data)}
                        className="p-1 hover:bg-gray-100 rounded"
                        title="Edit"
                    >
                        <Edit size={16} color={theme.primaryGradientStart} />
                    </button>
                    <button
                        onClick={() => handleDeleteClick(params.data)}
                        className="p-1 hover:bg-gray-100 rounded"
                        title="Delete"
                    >
                        <Trash2 size={16} color={theme.primaryGradientStart} />
                    </button>
                </div>
            )
        }
    ], [currentPage, pageSize, theme, handleOpenModal, handleDeleteClick])

    const defaultColDef = useMemo(() => ({
        sortable: true,
        resizable: true
    }), [])

    const platformOptions = useMemo(() => {
        const platformsArray = platforms?.socialmedia || platforms || [];
        
        if (!Array.isArray(platformsArray)) {
            console.error('platformsArray is not an array:', platformsArray);
            return [];
        }
        
        return platformsArray.map(p => ({
            value: p.id.toString(),
            label: p.name
        }));
    }, [platforms]);

    const languageOptions = useMemo(() => {
        const languagesArray = languages?.languages || languages || [];
        
        if (!Array.isArray(languagesArray)) {
            console.error('languagesArray is not an array:', languagesArray);
            return [];
        }
        
        return languagesArray.map(l => ({
            value: String(l.id),
            label: l.language_name
        }));
    }, [languages]);

    const categoryOptions = useMemo(() => {
        const categoriesArray = categories?.categories || categories || [];
        
        if (!Array.isArray(categoriesArray)) {
            console.error('categoriesArray is not an array:', categoriesArray);
            return [];
        }
        
        return categoriesArray.map(c => ({
            value: String(c.id),
            label: c.category_name
        }));
    }, [categories]);

    const contentTypeOptions = [
        { value: "reel", label: "Reel" },
        { value: "video", label: "Video" },
    ]

    const statusOptions = [
        { value: "draft", label: "Draft" },
        { value: "active", label: "Active" },
        { value: "paused", label: "Paused" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled" }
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
            <div className="flex items-center mb-4 ">
                <h1 className="text-2xl font-bold max-sm:text-xl flex-1">Campaign Management</h1>
                <nav className="flex items-center text-sm text-gray-500 whitespace-nowrap overflow-x-auto">
                    <ol className="flex items-center">
                        <li>
                            <a
                                href="/dashboard"
                                className="hover:text-purple-600 transition-colors "
                            >
                                Home
                            </a>
                        </li>
                        <li className="flex items-center">
                            <ChevronRight className="h-4 w-4 mx-1" />
                        </li>
                        <li
                            style={{ color: theme.primaryGradientStart }}
                            className="font-medium"
                        >
                            Campaigns
                        </li>
                    </ol>
                </nav>
            </div>
            
            {/* Search and Action Buttons */}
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
                            onFocus={() => setIsSearchFocused(true)}
                            onBlur={() => setIsSearchFocused(false)}
                        />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full max-sm:w-fit sm:w-auto h-full">
                        <ThemeUI.Button
                            type="button"
                            onClick={() => setIsFilterOpen(true)}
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
                        <ThemeUI.Button
                            type="button"
                            onClick={() => handleOpenModal("create")}
                            gradientColors={{
                                start: theme.primaryGradientStart,
                                end: theme.primaryGradientEnd,
                            }}
                            direction={theme.gradientDirection}
                            aria-label="Create new campaign"
                        >
                            <Plus size={16} className="mr-2" /> Create Campaign
                        </ThemeUI.Button>
                    </div>
                </div>
            </div>

            {/* Grid */}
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
                        rowData={campaigns}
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
                        noRowsOverlayComponentParams={{ text: "No campaigns Found" }}
                    />
                )}
            </div>

            {/* Filter Sidebar */}
            {isFilterOpen && (
                <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity duration-300"
                    onClick={() => setIsFilterOpen(false)}
                />
            )}

            <div className={`fixed inset-y-0 right-0 w-[400px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${isFilterOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="flex flex-col h-full">
                    <div className="p-5 border-b flex justify-between items-center bg-gray-50">
                        <h3 className="font-bold text-lg text-gray-800">Filter Campaigns</h3>
                        <button 
                            onClick={() => setIsFilterOpen(false)}
                            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                        >
                            <X size={20} className="text-gray-500" />
                        </button>
                    </div>

                    <div className="flex-1 p-6 overflow-y-auto space-y-6">
                        <div className="space-y-5">
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700">Campaign Status</label>
                                <ThemeUI.Select
                                    name="campaign_status"
                                    value={filters.campaign_status}
                                    onChange={(option) => handleFilterChange("campaign_status", option?.value || "")}
                                    options={statusOptions}
                                    placeholder="Filter by status"
                                    isSearchable={false}
                                    isClearable
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700">Platform</label>
                                <ThemeUI.Select
                                    name="social_media_platform_id"
                                    value={filters.social_media_platform_id}
                                    onChange={(option) => handleFilterChange("social_media_platform_id", option?.value || "")}
                                    options={platformOptions}
                                    placeholder="Filter by platform"
                                    isClearable
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700">Language</label>
                                <ThemeUI.Select
                                    name="language_id"
                                    value={filters.language_id}
                                    onChange={(option) => handleFilterChange("language_id", option?.value || "")}
                                    options={languageOptions}
                                    placeholder="Filter by language"
                                    isClearable
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-700">Content Category</label>
                                <ThemeUI.Select
                                    name="content_category_id"
                                    value={filters.content_category_id}
                                    onChange={(option) => handleFilterChange("content_category_id", option?.value || "")}
                                    options={categoryOptions}
                                    placeholder="Filter by category"
                                    isClearable
                                />
                            </div>
                        </div>
                    </div>

                    <div className="p-5 border-t bg-gray-50 flex gap-3">
                        <ThemeUI.Button
                            onClick={resetFilters}
                            className="flex-1 bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                            style={{ background: 'white', color: 'black' }}
                        >
                            Reset Filters
                        </ThemeUI.Button>
                        <ThemeUI.Button
                            onClick={() => setIsFilterOpen(false)}
                            gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                            className="flex-1"
                        >
                            View Results
                        </ThemeUI.Button>
                    </div>
                </div>
            </div>

            {/* Create/Edit Modal with Steps */}
            <Modal
                isOpen={showModal}
                onClose={handleCloseModal}
                title={
                    modalMode === "create" ? "Create Campaign" :
                    modalMode === "edit" ? "Edit Campaign" :
                    "View Campaign"
                }
                size="full"
            >
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Step Indicator */}
                    <StepIndicator />
                    
                    {/* Step Content */}
                    <div className="min-h-[400px]">
                        {renderStepContent}
                    </div>
                    
                    {/* Navigation Buttons */}
                    <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center pt-6 border-t border-gray-200 gap-3">
                        <div className="order-2 sm:order-1">
                            {currentStep > 1 && (
                                <ThemeUI.Button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handlePrevStep();
                                    }}
                                    className="bg-gray-100 text-gray-700 hover:bg-gray-200 w-full sm:w-auto"
                                    style={{ background: '#f3f4f6', color: '#374151' }}
                                >
                                    Previous
                                </ThemeUI.Button>
                            )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-3 order-1 sm:order-2">
                            <ThemeUI.Button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleCloseModal();
                                }}
                                className="bg-white text-gray-700 border border-gray-300 w-full sm:w-auto"
                                style={{ background: 'white', color: 'black' }}
                            >
                                {modalMode === "view" ? "Close" : "Cancel"}
                            </ThemeUI.Button>

                            {modalMode !== "view" && (
                                <>
                                    {currentStep < totalSteps ? (
                                        <ThemeUI.Button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleNextStep();
                                            }}
                                            gradientColors={{
                                                start: theme.primaryGradientStart,
                                                end: theme.primaryGradientEnd,
                                            }}
                                            className="w-full sm:w-auto"
                                        >
                                            Next Step
                                        </ThemeUI.Button>
                                    ) : (
                                        <ThemeUI.Button 
                                            type="submit" 
                                            loading={loading}
                                            gradientColors={{
                                                start: theme.primaryGradientStart,
                                                end: theme.primaryGradientEnd,
                                            }}
                                            disabled={loading}
                                            className="w-full sm:w-auto"
                                        >
                                            {loading ? "Saving..." : modalMode === "create" ? "Create Campaign" : "Update Campaign"}
                                        </ThemeUI.Button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteConfirmModal}
                onClose={() => {
                    setDeleteConfirmModal(false)
                    setCampaignToDelete(null)
                }}
                title="Delete Campaign"
                maxWidth="max-w-md"
            >
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Are you sure you want to delete the campaign "{campaignToDelete?.title}"? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-3">
                        <ThemeUI.Button
                            onClick={() => {
                                setDeleteConfirmModal(false)
                                setCampaignToDelete(null)
                            }}
                            gradientColors={{ start: '#6B7280', end: '#4B5563' }}
                        >
                            Cancel
                        </ThemeUI.Button>
                        <ThemeUI.Button 
                            onClick={handleDeleteConfirm} 
                            loading={loading} 
                            gradientColors={{ start: '#EF4444', end: '#DC2626' }}
                            disabled={loading}
                        >
                            {loading ? "Deleting..." : "Delete"}
                        </ThemeUI.Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}

export default Campaign