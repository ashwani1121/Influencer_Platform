import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "axios"
import { API_BASE_URL, STORAGE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { ChevronRight, Edit, Trash2, Plus, Globe, X, Minus, ImagePlus } from "lucide-react"
import Modal from "../../components/admin/modal"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"
import Offcanvas from "../../components/admin/offCanvas"

ModuleRegistry.registerModules([AllCommunityModule])

function SocialMedia() {
    const { theme }                             = useTheme()
    const [platforms, setPlatforms]             = useState([])
    const [isLoading, setIsLoading]             = useState(false)
    const [isModalOpen, setIsModalOpen]         = useState(false)
    const [isSaving, setIsSaving]               = useState(false)
    const [pageSize, setPageSize]               = useState(10)
    const [currentPage, setCurrentPage]         = useState(1)
    const lastFetchToken                        = useRef("")
    const isFetching                            = useRef(false)
    const [currentId, setCurrentId]             = useState(null)
    const [errors, setErrors]                   = useState({})
    const [showGuides, setShowGuides]           = useState(false)
    const [isOffcanvasOpen, setIsOffcanvasOpen] = useState(false);
    const [viewData, setViewData]               = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        status: 1,
        guide_description: "",
        icon: null,
        platform_icon:null,
        guide_image: null
    })

    const handleFileChange = (e, key) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({ ...prev, [key]: file }));
            toast.info(`${file.name} selected`);
        }
    };

    const addGuideStep = () => {
        const currentText = formData.guide_description || "";
        const updatedText = currentText === "" ? "" : currentText + "\n";
        setFormData({ ...formData, guide_description: updatedText });
    };

    const removeGuideStep = (index) => {
        const steps        = (formData.guide_description || "").split('\n');
        const updatedSteps = steps.filter((_, i) => i !== index);
        setFormData({ ...formData, guide_description: updatedSteps.join('\n') });
    };

    const updateGuideStep = (index, value) => {
        const steps  = (formData.guide_description || "").split('\n');
        steps[index] = value;
        setFormData({ ...formData, guide_description: steps.join('\n') });
    };

    const fetchPlatforms = useCallback(async () => {
        const currentToken = `page-${currentPage}-limit-${pageSize}`;
        if (isFetching.current) return;
        if (lastFetchToken.current === currentToken) return;
        isFetching.current = true;
        setIsLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/socialmedia`, {
                params: { page: currentPage, limit: pageSize, status: 1, _t: Date.now() }
            });
            if (response.data.success) {
                setPlatforms(response.data.data.socialmedia || []);
                lastFetchToken.current = currentToken;
            }
        } catch (err) {
            console.error("Fetch Error:", err);
            lastFetchToken.current = "";
        } finally {
            setIsLoading(false);
            isFetching.current = false;
        }
    }, [currentPage, pageSize]);

    useEffect(() => { fetchPlatforms(); }, [fetchPlatforms]);

    const onPaginationChanged = useCallback((params) => {
        if (params.api) {
            const newPageSize = params.api.paginationGetPageSize();
            const newPage     = params.api.paginationGetCurrentPage() + 1;
            if (newPageSize !== pageSize) {
                setPageSize(newPageSize);
                setCurrentPage(1);
            } else if (newPage !== currentPage) {
                setCurrentPage(newPage);
            }
        }
    }, [pageSize, currentPage]);

    const handleSave = async (e) => {
        e.preventDefault();
        if (!formData.name.trim()) { setErrors({ name: "Required" }); return; }
        setIsSaving(true);

        const submitData = new FormData();
        submitData.append('name', formData.name);
        submitData.append('status', formData.status);
        submitData.append('guide_description', formData.guide_description);
        if (formData.icon) submitData.append('icon', formData.icon);
        if (formData.platform_icon) submitData.append('platform_icon', formData.platform_icon);
        if (formData.guide_image) submitData.append('guide_image', formData.guide_image);

        try {
            if (currentId) {
                await axios.put(`${API_BASE_URL}/socialmedia/${currentId}`, submitData);
                toast.success("Updated Successfully");
            } else {
                await axios.post(`${API_BASE_URL}/socialmedia`, submitData);
                toast.success("Created Successfully");
            }
            setIsModalOpen(false);
            resetForm();
            lastFetchToken.current = "";
            fetchPlatforms();
        } catch (err) {
            toast.error(err.response?.data?.message || "Error saving");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure?")) return;
        try {
            await axios.delete(`${API_BASE_URL}/socialmedia/${id}`);
            toast.success("Deleted");
            lastFetchToken.current = "";
            fetchPlatforms();
        } catch (err) {
            toast.error("Delete failed");
        }
    };

    const resetForm = () => {
        setFormData({ name: "", status: 1, guide_description: "", icon: null,platform_icon:null, guide_image: null });
        setCurrentId(null);
        setErrors({});
        setShowGuides(false);
    };

    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            valueGetter: (params) => ((currentPage - 1) * pageSize) + (params.node.rowIndex ?? 0) + 1
        },
        {
            field: "name",
            headerName: "Platform Name",
            flex: 1,
            filter: true,
            cellRenderer: (params) => (
                <div
                    className="flex items-center gap-2 cursor-pointer leading-none"
                    onClick={() => {
                        setViewData(params.data);
                        setIsOffcanvasOpen(true);
                    }}
                >
                    <Globe size={14} className="text-gray-400 shrink-0" />
                    <span className="text-[14px]">
                        {params.value}
                    </span>
                </div>
            )
        },
        {
            field: "created_at",
            headerName: "Created At",
            width: 150,
            valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString() : "-"
        },
        {
            headerName: "Actions",
            width: 120,
            sortable: false,
            cellRenderer: (params) => (
                <div className="flex gap-4 justify-center items-center h-full">
                    <button
                        onClick={() => {
                            setFormData({
                                name: params.data.name,
                                status: params.data.status,
                                guide_description: params.data.guide_description || "",
                                icon: params.data.icon,
                                platform_icon:params.data.platform_icon,
                                guide_image: params.data.guide_image
                            });
                            setCurrentId(params.data.id);
                            if (params.data.guide_description && params.data.guide_description.trim().length>0){
                                setShowGuides(true);
                            }else{
                                setShowGuides(false);
                            }
                            setIsModalOpen(true);
                        }}
                        style={{ color: theme.primaryGradientStart }}
                        className="bg-transparent border-none p-0 cursor-pointer transition-transform hover:scale-110 outline-none"
                    >
                        <Edit size={16} />
                    </button>
                    <button
                        onClick={() => handleDelete(params.data.id)}
                        className="text-red-500 hover:text-red-700 bg-transparent border-none p-0 cursor-pointer transition-transform hover:scale-110 outline-none"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )
        }
    ], [currentPage, pageSize, theme]);

    const getPreviewUrl = (fileData) => {
        if (!fileData) return null;
        if (fileData instanceof File) {
            return URL.createObjectURL(fileData);
        }
        if (typeof fileData === 'string') {
            const storageUrl = import.meta.env.VITE_STORAGE_URL;
            const path = fileData.includes('uploads/') 
                ? fileData.split('uploads/')[1] 
                : fileData;
            
            const cleanPath = path.startsWith('/') ? path.slice(1) : path;
            return `${storageUrl}/${cleanPath}`;
        }
        return null;
    };

    const handleDeleteFile = (key) => {
        setFormData(prev => ({ ...prev, [key]: null }));
    };
    
    
    return (
        <div className="fade-in">
            <div className="flex items-center mb-6 justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Social Media Platforms</h1>
                    <div className="text-sm text-gray-500 hover:text-blue-600 flex items-center gap-1 mt-1">
                        <a href="/dashboard">Home</a>
                        <ChevronRight size={14} />
                        <span style={{ color: theme.primaryGradientStart, fontWeight: 500 }}>Social Media</span>
                    </div>
                </div>
                <ThemeUI.Button
                    onClick={() => { resetForm(); setIsModalOpen(true); }}
                    gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                    direction={theme.gradientDirection}
                    className="flex items-center gap-2 px-5 py-2.5 shadow-md"
                >
                    <Plus size={18} /> Add Platform
                </ThemeUI.Button>
            </div>

            <div
                className="rounded-xl border border-gray-100 overflow-hidden shadow-sm"
                style={{ "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})` }}
            >
                <AgGridReact
                    className="custom-ag-grid"
                    rowData={platforms}
                    columnDefs={columnDefs}
                    domLayout="autoHeight"
                    theme={themeQuartz.withParams({
                        spacing: 8,
                        headerHeight: 48,
                        headerTextColor: "white",
                        rowHeight: 50,
                        headerBackgroundColor: theme.primaryGradientStart
                    })}
                    pagination={true}
                    paginationPageSize={pageSize}
                    paginationPageSizeSelector={[10, 20, 50, 100]}
                    onPaginationChanged={onPaginationChanged}
                    loading={isLoading}
                    noRowsOverlayComponent={NoRowsOverlay}
                />
            </div>

            {/* VIEWER OFF-CANVAS */}
            <Offcanvas
                isOpen={isOffcanvasOpen}
                onClose={() => setIsOffcanvasOpen(false)}
                title="Platform Details"
            >
                {viewData && (
                    <div className="flex flex-col gap-6">
                        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                            <div
                                className="w-12 h-12 rounded-lg flex items-center justify-center text-white"
                                style={{ background: `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})` }}
                            >
                                <Globe size={24} />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-gray-800">{viewData.name}</h4>
                                <p className="text-sm text-gray-500">Platform ID: #{viewData.id}</p>
                            </div>
                        </div>

                        <div>
                            <h5 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">Setup Instructions</h5>
                            <div className="space-y-4">
                                {viewData.guide_description?.split('\n').map((step, idx) => (
                                    step && (
                                        <div key={idx} className="flex gap-3 items-start">
                                            <div
                                                className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white mt-0.5"
                                                style={{ backgroundColor: theme.primaryGradientStart }}
                                            >
                                                {idx + 1}
                                            </div>
                                            <p className="text-sm text-gray-600 leading-relaxed">{step}</p>
                                        </div>
                                    )
                                ))}
                            </div>
                        </div>

                        {viewData.guide_image && (
                            <div>
                                <h5 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">Visual Reference</h5>
                                <div className="rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                                    <img
                                        src={`${import.meta.env.VITE_STORAGE_URL}/${viewData.guide_image}`}
                                        alt="Guide"
                                        className="w-full h-auto object-cover"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Offcanvas>

            <Modal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                title={currentId ? "Edit Platform" : "Add New Platform"}
                size="full" 
>
                <form onSubmit={handleSave} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div>
                            <ThemeUI.FormField label="Social Media Name" error={errors.name}>
                                <ThemeUI.Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Facebook"
                                />
                            </ThemeUI.FormField>
                        </div>
                        <div>
                            <ThemeUI.FormField label="Icon" error={errors.icon}>
                                <ThemeUI.FileInput
                                    name="icon"
                                    onChange={(e) => handleFileChange(e, 'icon')}
                                    accept="image/*"
                                    preview={getPreviewUrl(formData.icon)}
                                    onDelete={() => handleDeleteFile('icon')}
                                    showDeleteIcon={!!formData.icon}
                                />
                            </ThemeUI.FormField>
                        </div>
                        <div>
                            <ThemeUI.FormField label="Platform Icon" error={errors.platform_icon}>
                                <ThemeUI.FileInput
                                    name="platform_icon"
                                    onChange={(e) => handleFileChange(e, 'platform_icon')}
                                    accept="image/*"
                                    preview={getPreviewUrl(formData.platform_icon)}
                                    onDelete={() => handleDeleteFile('platform_icon')}
                                    showDeleteIcon={!!formData.platform_icon}
                                />
                            </ThemeUI.FormField>
                        </div>
                        <div>
                            <ThemeUI.FormField label=" Guide Image" error={errors.guide_image}>
                                <ThemeUI.FileInput
                                    name="guide_image"
                                    onChange={(e) => handleFileChange(e, 'guide_image')}
                                    accept="image/*"
                                    preview={getPreviewUrl(formData.guide_image)}
                                    onDelete={() => handleDeleteFile('guide_image')}
                                    showDeleteIcon={!!formData.guide_image}
                                />
                            </ThemeUI.FormField>
                        </div>        
                    </div>

                   {/* --- Next Row: Guide Steps Section --- */}
                    <div className="flex flex-col items-start gap-3 w-full border-t border-gray-100 pt-4">
                        <div className="flex items-center justify-between w-full cursor-pointer group" onClick={() => setShowGuides(!showGuides)}>
                            <span className="text-sm font-semibold text-gray-700">Guide Steps</span>
                            <div className="p-1 rounded-full bg-gray-50 group-hover:bg-gray-100 transition-colors">
                                {showGuides ? <X size={16} className="text-red-500" /> : <Plus size={16} className="text-gray-500" />}
                            </div>
                        </div>

                        {showGuides && (
                            <div className="w-full flex flex-col gap-4 mt-2">
                                {(formData.guide_description || "").split('\n').map((step, index, allSteps) => (
                                    <div key={index} className="flex gap-3 items-end">
                                        <div className="flex-1">
                                            <ThemeUI.FormField label={`Step ${index + 1}`}>
                                                <ThemeUI.Input
                                                    value={step}
                                                    onChange={(e) => updateGuideStep(index, e.target.value)}
                                                    placeholder="Enter instruction..."
                                                />
                                            </ThemeUI.FormField>
                                        </div>
                                        <div className="flex items-center gap-2 pb-3 h-full">
                                        {index === allSteps.length - 1 && (
                                            <button
                                                type="button"
                                                onClick={addGuideStep}
                                                className="!bg-transparent !p-0 border-none shadow-none transition-transform hover:scale-110 outline-none min-w-0"
                                                style={{ background: 'transparent' }} 
                                                title="Add Step"
                                            >
                                                <Plus size={16} color={theme.primaryGradientStart} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => removeGuideStep(index)}
                                            className="!bg-transparent !p-0 border-none shadow-none transition-transform hover:scale-110 outline-none min-w-0"
                                            style={{ background: 'transparent' }} 
                                            title="Remove Step"
                                        >
                                            <Minus size={16} color="#ef4444" />
                                        </button>
                                    </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer Buttons */}
                    <div className="mt-8 flex justify-end gap-3 pt-4 border-t">
                        <ThemeUI.Button type="button" onClick={() => setIsModalOpen(false)} gradientColors={{ start: theme.secondaryGradientStart, end: theme.secondaryGradientEnd }}>Cancel</ThemeUI.Button>
                        <ThemeUI.Button type="submit" disabled={isSaving} gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}>
                            {isSaving ? "Saving..." : (currentId ? "Update" : "Save")}
                        </ThemeUI.Button>
                    </div>
                </form>
            </Modal>
        </div>
    )
}

export default SocialMedia;