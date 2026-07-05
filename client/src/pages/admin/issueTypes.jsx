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

function IssueTypes() {
    const { theme } = useTheme()
    const gridRef = useRef()

    const [issueTypes, setIssueTypes] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const [pageSize, setPageSize] = useState(10)
    const [currentPage, setCurrentPage] = useState(1)
    const isFetching = useRef(false)

    const [currentId, setCurrentId] = useState(null)

    const [formData, setFormData] = useState({
        issue_type_name: "",
        status: 1
    })

    const [errors, setErrors] = useState({})

    // FETCH
    const fetchIssueTypes = useCallback(async () => {
        if (isFetching.current) return

        isFetching.current = true
        setIsLoading(true)

        try {
            const res = await axios.get(
                `${API_BASE_URL}/issue-types`,
                {
                    params: {
                        limit: pageSize,
                        page: currentPage,
                        status: 1,
                        _t: Date.now()
                    }
                }
            )

            if (res.data.success) {
                setIssueTypes(res.data.data.issueTypes || [])
            } else {
                setIssueTypes([])
            }
        } catch (err) {
            console.error(err)
            toast.error(err.response?.data?.message || "Failed to load issue types")
            setIssueTypes([])
        } finally {
            setIsLoading(false)
            isFetching.current = false
        }
    }, [pageSize, currentPage])

    useEffect(() => {
        fetchIssueTypes()
    }, [fetchIssueTypes])

    // PAGINATION
    const onPaginationChanged = useCallback((params) => {
        if (!params.api) return

        const newPageSize = params.api.paginationGetPageSize()
        const newPage = params.api.paginationGetCurrentPage() + 1

        if (newPageSize !== pageSize) {
            setPageSize(newPageSize)
            setCurrentPage(1)
        } else if (newPage !== currentPage) {
            setCurrentPage(newPage)
        }
    }, [pageSize, currentPage])

    // SAVE
    const handleSave = async (e) => {
        e.preventDefault()

        if (!formData.issue_type_name.trim()) {
            setErrors({ issue_type_name: "Issue type name required" })
            toast.warning("Issue type name required")
            return
        }

        setIsSaving(true)
        setErrors({})

        try {
            if (currentId) {
                await axios.put(
                    `${API_BASE_URL}/issue-types/${currentId}`,
                    formData
                )
                toast.success("Issue type updated")
            } else {
                await axios.post(
                    `${API_BASE_URL}/issue-types`,
                    formData
                )
                toast.success("Issue type created")
            }

            setIsModalOpen(false)
            resetForm()
            fetchIssueTypes()
        } catch (err) {
            console.error(err)
            toast.error(err.response?.data?.message || "Save failed")
        } finally {
            setIsSaving(false)
        }
    }

    // DELETE
    const handleDelete = async (id) => {
        if (!window.confirm("Delete this issue type?")) return

        try {
            await axios.delete(`${API_BASE_URL}/issue-types/${id}`)
            toast.success("Deleted")
            fetchIssueTypes()
        } catch (err) {
            toast.error(err.response?.data?.message || "Delete failed")
        }
    }

    const resetForm = () => {
        setFormData({ issue_type_name: "", status: 1 })
        setCurrentId(null)
        setErrors({})
    }

    const openAddModal = () => {
        resetForm()
        setIsModalOpen(true)
    }

    const openEditModal = useCallback((data) => {
        setFormData({
            issue_type_name: data.issue_type_name,
            status: data.status
        })
        setCurrentId(data.id)
        setIsModalOpen(true)
    }, [])

    // GRID
    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            valueGetter: (params) =>
                ((currentPage - 1) * pageSize) +
                (params.node.rowIndex ?? 0) + 1,
        },
        {
            field: "issue_type_name",
            headerName: "Issue Type",
            flex: 1,
            filter: true
        },
        {
            field: "created_at",
            headerName: "Created At",
            width: 150,
            valueFormatter: (p) =>
                new Date(p.value).toLocaleDateString()
        },
        {
            headerName: "Actions",
            width: 120,
            sortable: false,
            cellRenderer: (params) => (
                <div className="flex gap-4 justify-center items-center h-full">
                    <button onClick={() => openEditModal(params.data)}>
                        <Edit size={16} color={theme.primaryGradientStart} />
                    </button>
                    <button onClick={() => handleDelete(params.data.id)}>
                        <Trash2 size={16} color="#ef4444" />
                    </button>
                </div>
            )
        }
    ], [theme, openEditModal])

    // FORM
    const renderForm = () => (
        <form onSubmit={handleSave} className="p-6">
            <ThemeUI.FormField
                label="Issue Type Name"
                name="issue_type_name"
                required
                error={errors.issue_type_name}
            >
                <ThemeUI.Input
                    value={formData.issue_type_name}
                    onChange={(e) =>
                        setFormData({ ...formData, issue_type_name: e.target.value })
                    }
                    placeholder="Enter issue type"
                />
            </ThemeUI.FormField>

            <div className="mt-8 flex justify-end gap-3 pt-4 border-t">
                <ThemeUI.Button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    gradientColors={{
                        start: theme.secondaryGradientStart,
                        end: theme.secondaryGradientEnd
                    }}
                    direction={theme.gradientDirection}
                >
                    Cancel
                </ThemeUI.Button>

                <ThemeUI.Button
                    type="submit"
                    disabled={isSaving}
                    gradientColors={{
                        start: theme.primaryGradientStart,
                        end: theme.primaryGradientEnd
                    }}
                    direction={theme.gradientDirection}
                >
                    {isSaving && <Loader size={14} className="animate-spin mr-2" />}
                    {currentId ? "Update" : "Save"}
                </ThemeUI.Button>
            </div>
        </form>
    )

    return (
        <div className="fade-in">
            {/* HEADER */}
            <div className="flex items-center mb-6 justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Issue Types</h1>
                    <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                        <a href="/dashboard">Home</a>
                        <ChevronRight size={14} />
                        <span style={{ color: theme.primaryGradientStart }}>
                            Issue Types
                        </span>
                    </div>
                </div>

                <ThemeUI.Button
                    onClick={openAddModal}
                    gradientColors={{
                        start: theme.primaryGradientStart,
                        end: theme.primaryGradientEnd
                    }}
                    direction={theme.gradientDirection}
                >
                    <Plus size={18} /> Add Issue Type
                </ThemeUI.Button>
            </div>

            {/* GRID */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <AgGridReact
                    ref={gridRef}
                    rowData={issueTypes}
                    columnDefs={columnDefs}
                    domLayout="autoHeight"
                    theme={themeQuartz.withParams({
                        headerHeight: 48,
                        rowHeight: 50
                    })}
                    pagination
                    paginationPageSize={pageSize}
                    paginationPageSizeSelector={[10, 20, 50, 100]}
                    onPaginationChanged={onPaginationChanged}
                    loading={isLoading}
                    noRowsOverlayComponent={NoRowsOverlay}
                    noRowsOverlayComponentParams={{ text: "No Issue Types Found" }}
                />
            </div>

            {/* MODAL */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={currentId ? "Edit Issue Type" : "Add Issue Type"}
                size="md"
            >
                {renderForm()}
            </Modal>
        </div>
    )
}

export default IssueTypes