import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "axios"
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import { ChevronRight, Edit, Search, Plus, Trash2, Lock, Loader } from "lucide-react"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI" 
import Modal from "../../components/admin/modal"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"

ModuleRegistry.registerModules([AllCommunityModule])

function Role() {
    const { theme } = useTheme()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [roles, setRoles] = useState([])
    const [editingRole, setEditingRole] = useState(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [formData, setFormData] = useState({ name: "" })    
    const [pageSize, setPageSize] = useState(10)
    const [currentPage, setCurrentPage] = useState(1)
    const lastFetchToken = useRef("")
    const isFetching = useRef(false)

    const [rolePermissions, setRolePermissions] = useState({
        can_add: false, can_edit: false, can_delete: false, can_view: false
    })

    const getUserPermissions = useCallback(() => {
        try {
            const permissionsStr = localStorage.getItem('adminUserPermissions')
            if (permissionsStr) {
                const permissions = JSON.parse(permissionsStr)
                if (permissions.role) {
                    return {
                        can_add: !!permissions.role.can_add,
                        can_edit: !!permissions.role.can_edit,
                        can_delete: !!permissions.role.can_delete,
                        can_view: !!permissions.role.can_view
                    }
                }
            }
            return { can_add: false, can_edit: false, can_delete: false, can_view: false }
        } catch (error) {
            return { can_add: false, can_edit: false, can_delete: false, can_view: false }
        }
    }, [])

    useEffect(() => {
        setRolePermissions(getUserPermissions())
    }, [getUserPermissions])

    const fetchRoles = useCallback(async () => {
        const currentToken = `page-${currentPage}-limit-${pageSize}-q-${searchQuery}`;
        if (isFetching.current) return;
        
        isFetching.current = true;
        setIsLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/role`, {
                params: { 
                    search: searchQuery, 
                    page: currentPage,
                    limit: pageSize,
                    _t: Date.now() 
                }
            })
            
            if (response.data.success) {
                const dataArray = response.data.data?.roles || response.data.data || []
                setRoles(Array.isArray(dataArray) ? dataArray : [])
                lastFetchToken.current = currentToken;
            }
        } catch (err) {
            console.error("Fetch error:", err)
            setRoles([])
        } finally {
            setIsLoading(false)
            isFetching.current = false;
        }
    }, [searchQuery, currentPage, pageSize])

    useEffect(() => {
        fetchRoles()
    }, [fetchRoles])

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

    const handleSaveRole = async (e) => {
        if (e) e.preventDefault();
        if (!formData.name.trim()) return toast.error("Role name is required")
        setIsLoading(true)
        try {
            const url = editingRole?.isNew 
                ? `${API_BASE_URL}/role`
                : `${API_BASE_URL}/role/${editingRole.id}`
            const method = editingRole?.isNew ? "post" : "put"
            
            const response = await axios[method](url, { name: formData.name.trim() })
            if (response.data.success) {
                toast.success(editingRole?.isNew ? "Role created" : "Role updated")
                fetchRoles()
                setIsModalOpen(false)
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Action failed")
        } finally {
            setIsLoading(false)
        }
    }

    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            valueGetter: (params) => ((currentPage - 1) * pageSize) + (params.node.rowIndex ?? 0) + 1,
        },
        {
            headerName: "Role Name",
            field: "name", 
            flex: 1,
            cellRenderer: (params) => (
                <div className="flex items-center gap-2">
                    <span className="capitalize">{params.value || params.data.role_name}</span>
                    {params.data.is_protected && <Lock size={14} className="text-gray-400" />}
                </div>
            ),
        },
        {
            headerName: "Actions",
            width: 120,
            sortable: false,
            cellRenderer: (params) => (
                <div className="flex items-center gap-4 justify-center h-full">
                    {rolePermissions.can_edit && (
                        <button 
                            onClick={() => {
                                if(params.data.is_protected) return toast.error("System role protected")
                                setEditingRole(params.data)
                                setFormData({ name: params.data.name || params.data.role_name })
                                setIsModalOpen(true)
                            }}
                            className={params.data.is_protected ? "text-gray-300" : "hover:scale-110 transition-transform"}
                            style={{ color: params.data.is_protected ? undefined : theme.primaryGradientStart }}
                        >
                            <Edit size={16} />
                        </button>
                    )}
                    {rolePermissions.can_delete && (
                        <button 
                            onClick={async () => {
                                if (params.data.is_protected) return toast.error("Cannot delete system role")
                                if (window.confirm("Are you sure?")) {
                                    try {
                                        await axios.delete(`${API_BASE_URL}/role/${params.data.id}`)
                                        toast.success("Role deleted")
                                        fetchRoles()
                                    } catch(e) { toast.error("Delete failed") }
                                }
                            }}
                            className={params.data.is_protected ? "text-gray-300" : "text-red-500 hover:text-red-700 transition-colors"}
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                </div>
            ),
        }
    ], [rolePermissions, fetchRoles, currentPage, pageSize, theme])

    return (
        <div className="fade-in">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Role Management</h1>
                </div>
                <div className="text-sm text-gray-500 flex items-center gap-1">
                    <a href="/admin/settings" className="no-underline hover:text-blue-600 transition-colors">Settings</a> 
                    <ChevronRight size={14}/> 
                    <span style={{ color: theme.primaryGradientStart, fontWeight: 500 }}>Roles</span>
                </div>
            </div>
            <div className="flex items-center justify-between mb-6 gap-4">
                <div className="w-full sm:w-60">
                    <ThemeUI.Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search roles..."
                        leftElement={<Search size={18} className="text-gray-400" />}
                    />
                </div>
                {rolePermissions.can_add && (
                    <ThemeUI.Button 
                        onClick={() => {
                            setEditingRole({ isNew: true })
                            setFormData({ name: "" })
                            setIsModalOpen(true)
                        }}
                        gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                        direction={theme.gradientDirection}
                        className="flex items-center gap-2 px-5 py-2.5 shadow-md"
                    >
                        <Plus size={18} /> Add New Role
                    </ThemeUI.Button>
                )}
            </div>

            {/* Grid Section */}
            <div 
                className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm"
                style={{ "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})` }}
            >
                <AgGridReact
                    className="custom-ag-grid"
                    rowData={roles}
                    columnDefs={columnDefs}
                    domLayout="autoHeight"
                    theme={themeQuartz.withParams({
                        spacing: 8,
                        headerHeight: 48,
                        headerTextColor: "white",
                        headerBackgroundColor: theme.primaryGradientStart,
                        rowHeight: 50,
                    })}
                    pagination={true}
                    paginationPageSize={pageSize}
                    paginationPageSizeSelector={[10, 20, 50, 100]}
                    onPaginationChanged={onPaginationChanged}
                    loading={isLoading}
                    noRowsOverlayComponent={NoRowsOverlay}
                />
            </div>

            <Modal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                title={editingRole?.isNew ? "Create New Role" : "Update Role Name"}
            >
                <form onSubmit={handleSaveRole} className="p-6">
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-600">Role Display Name</label>
                        <ThemeUI.Input
                            value={formData.name}
                            onChange={(e) => setFormData({ name: e.target.value })}
                            placeholder="e.g. Senior Administrator"
                            disabled={isLoading}
                        />
                    </div>
                    
                    <div className="flex justify-end gap-3 mt-8 pt-4 border-t">
                        <ThemeUI.Button 
                            type="button" 
                            onClick={() => setIsModalOpen(false)} 
                            gradientColors={{ start: theme.secondaryGradientStart, end: theme.secondaryGradientEnd }}
                        >
                            Discard
                        </ThemeUI.Button>
                        <ThemeUI.Button 
                            type="submit"
                            disabled={isLoading}
                            gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }}
                        >
                            {isLoading ? <Loader className="animate-spin" size={20} /> : (editingRole?.isNew ? "Create Role" : "Save Changes")}
                        </ThemeUI.Button>
                    </div>
                </form>
            </Modal>
        </div>
    )
}

export default Role;