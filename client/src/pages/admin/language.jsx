import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "axios"
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { ChevronRight, Loader, Edit, Trash2, Plus } from "lucide-react"
import Modal from "../../components/admin/modal"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"

ModuleRegistry.registerModules([AllCommunityModule])

function Language() {
    const { theme } = useTheme()
    const gridRef = useRef();
    const [languages, setLanguages] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [pageSize, setPageSize] = useState(10)
    const [currentPage, setCurrentPage] = useState(1)
    const isFetching = useRef(false)
    const [currentId, setCurrentId] = useState(null)
    const [formData, setFormData] = useState({
        language_name: "",
        status: 1
    })

    const [errors, setErrors] = useState({})

    // FETCH API 
    const fetchLanguages = useCallback(async () => {
        if (isFetching.current) return; // Prevent double fetching
        
        isFetching.current = true;
        setIsLoading(true)
        try {
            const response = await axios.get(`${API_BASE_URL}/languages`, {
                params: {
                    limit: pageSize,     
                    page: currentPage,   
                    status: 1,
                    _t: Date.now() 
                }
            })

            if (response.data.success) {
                setLanguages(response.data.data.languages || [])
            } else {
                setLanguages([])
            }

        } catch (err) {
            console.error("Error fetching languages:", err)
            toast.error(err.response?.data?.message || "Failed to load languages")
            setLanguages([])
        } finally {
            setIsLoading(false)
            isFetching.current = false;
        }
    }, [pageSize, currentPage]) 

    useEffect(() => {
        fetchLanguages()
    }, [fetchLanguages])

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

    const handleSave = async (e) => {
        e.preventDefault()
        if (!formData.language_name.trim()) {
            setErrors({ language_name: "Language name is required" })
            toast.warning("Language name is required")
            return
        }
        setErrors({})
        setIsSaving(true)

        try {
            const payload = { ...formData }
            if (currentId) {
                await axios.put(`${API_BASE_URL}/languages/${currentId}`, payload)
                toast.success("Language updated successfully")
            } else {
                payload.status = 1
                await axios.post(`${API_BASE_URL}/languages`, payload)
                toast.success("Language created successfully")
            }
            setIsModalOpen(false)
            resetForm()
            fetchLanguages()
        } catch (err) {
            console.error("Error saving language:", err)
            toast.error(err.response?.data?.message || "Failed to save language")
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this language?")) return
        try {
            await axios.delete(`${API_BASE_URL}/languages/${id}`)
            toast.success("Language deleted successfully")
            fetchLanguages()
        } catch (err) {
            console.error("Error deleting:", err)
            toast.error(err.response?.data?.message || "Failed to delete")
        }
    }

    const resetForm = () => {
        setFormData({ language_name: "", status: 1 })
        setCurrentId(null)
        setErrors({})
    }

    const openAddModal = () => {
        resetForm()
        setIsModalOpen(true)
    }

    const openEditModal = useCallback((data) => {
        setFormData({
            language_name: data.language_name,
            status: data.status
        })
        setCurrentId(data.id)
        setErrors({})
        setIsModalOpen(true)
    }, [])

    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            valueGetter: (params) => ((currentPage - 1) * pageSize) + (params.node.rowIndex ?? 0) + 1,
        },
        {
            field: "language_name",
            headerName: "Language Name",
            flex: 1,
            filter: true
        },
        {
            field: "created_at",
            headerName: "Created At",
            width: 150,
            valueFormatter: (params) => new Date(params.value).toLocaleDateString()
        },
        {
            headerName: "Actions",
            width: 120,
            sortable: false,
            cellRenderer: (params) => (
                <div className="flex gap-4 justify-center items-center h-full">
                    <button
                        onClick={() => openEditModal(params.data)}
                        className="bg-transparent border-none p-0 cursor-pointer transition-transform hover:scale-110 outline-none"
                        title="Edit"
                    >
                        <Edit size={16} color={theme.primaryGradientStart} />
                    </button>
                    <button
                        onClick={() => handleDelete(params.data.id)}
                        className="bg-transparent border-none p-0 cursor-pointer transition-transform hover:scale-110 outline-none"
                        title="Delete"
                    >
                        <Trash2 size={16} color="#ef4444" />
                    </button>
                </div>
            )
        }
    ], [theme, openEditModal]);

    const renderForm = () => (
        <form onSubmit={handleSave} className="p-6">
            <div className="space-y-4">
                <ThemeUI.FormField
                    label="Language Name"
                    name="language_name"
                    required
                    error={errors.language_name}
                >
                    <ThemeUI.Input
                        id="language_name"
                        name="language_name"
                        type="text"
                        value={formData.language_name}
                        onChange={(e) => {
                            setFormData({ ...formData, language_name: e.target.value })
                            if (errors.language_name) setErrors({ ...errors, language_name: null })
                        }}
                        placeholder="Enter language name (e.g. English, Spanish)"
                        autoFocus
                    />
                </ThemeUI.FormField>
            </div>

            <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-gray-100">
                <ThemeUI.Button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    gradientColors={{ start: theme.secondaryGradientStart, end: theme.secondaryGradientEnd }}
                    direction={theme.gradientDirection}
                    className="px-4 py-2"
                >
                    Cancel
                </ThemeUI.Button>
                <ThemeUI.Button
                    type="submit"
                    disabled={isSaving}
                    gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                    direction={theme.gradientDirection}
                    className="px-6 py-2 flex items-center gap-2"
                >
                    {isSaving && <Loader size={14} className="animate-spin" />}
                    {currentId ? "Update" : "Save"}
                </ThemeUI.Button>
            </div>
        </form>
    )

    return (
        <div className="fade-in">
            <div className="flex items-center mb-6 justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Languages</h1>
                    <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                        <a href="/dashboard" className="hover:text-blue-600 transition-colors">Home</a>
                        <ChevronRight size={14} />
                        <span style={{ color: theme.primaryGradientStart, fontWeight: 500 }}>
                            Languages
                        </span>
                    </div>
                </div>
                <ThemeUI.Button
                    onClick={openAddModal}
                    gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                    direction={theme.gradientDirection}
                    className="flex items-center gap-2 px-5 py-2.5 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5"
                >
                    <Plus size={18} /> Add Language
                </ThemeUI.Button>
            </div>
            <div
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
                style={{
                    "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`
                }}
            >
                <AgGridReact
                    ref={gridRef} 
                    className="custom-ag-grid"
                    rowData={languages}
                    columnDefs={columnDefs}
                    domLayout="autoHeight"
                    theme={themeQuartz.withParams({
                        spacing: 8,
                        headerHeight: 48,
                        headerTextColor: "white",
                        rowHeight: 50,
                        fontFamily: 'inherit'
                    })}
                    pagination={true}
                    paginationPageSize={pageSize}
                    paginationPageSizeSelector={[10, 20, 50, 100]}
                    onPaginationChanged={onPaginationChanged} 
                    loading={isLoading}
                    overlayLoadingTemplate={'<span class="p-4 text-gray-500">Loading...</span>'}
                    noRowsOverlayComponent={NoRowsOverlay}
                    noRowsOverlayComponentParams={{ text: "No Languages Found" }}
                />
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={currentId ? "Edit Language" : "Add New Language"}
                size="md"
            >
                {renderForm()}
            </Modal>
        </div>
    )
}

export default Language