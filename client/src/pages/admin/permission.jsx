import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import axios from "axios"
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify"
import { useTheme } from "../../context/themeContext"
import { ThemeUI } from "../../context/themeUI"
import { ChevronRight, Loader, Eye, ChevronLeft, ChevronsLeft, ChevronsRight } from "lucide-react"
import Modal from "../../components/admin/modal"
import NoRowsOverlay from "../../components/admin/noRowsOverlay"
import { AgGridReact } from "ag-grid-react"
import { AllCommunityModule, ModuleRegistry, themeQuartz } from "ag-grid-community"

ModuleRegistry.registerModules([AllCommunityModule])

function Permission() {
    const { theme } = useTheme()
    const gridRef = useRef(null)

    const [roles, setRoles] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [selectedRole, setSelectedRole] = useState(null)
    const [permissions, setPermissions] = useState([])
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [totalRows, setTotalRows] = useState(0)

    const totalPages = Math.ceil(totalRows / pageSize)

    const fetchRoles = useCallback(async () => {
        setIsLoading(true)
        try {
            const response = await axios.get(
                `${API_BASE_URL}/permission`,
                {
                    params: {
                        limit: pageSize,
                        page: page,
                        _t: Date.now()
                    }
                }
            )
            if (response.data.success) {
                setRoles(response.data.data)
                const total = response.data.meta?.total || 0
                setTotalRows(total)

                if (gridRef.current?.api) {
                    gridRef.current.api.paginationSetRowCount(total);
                }
            }
        } catch (err) {
            console.error("Failed to fetch roles:", err);
        } finally {
            setIsLoading(false)
        }
    }, [page, pageSize])

    useEffect(() => {
        fetchRoles()
    }, [fetchRoles])

    const columnDefs = useMemo(() => [
        {
            headerName: "S.No",
            width: 80,
            pinned: 'left',
            valueGetter: (params) => ((page - 1) * pageSize) + (params.node.rowIndex + 1),
            cellStyle: { border: 'none' }
        },
        {
            headerName: "Role Name",
            field: "role_name",
            sortable: true,
            flex: 1,
            minWidth: 200,
            valueFormatter: (params) =>
                params.value
                    ? params.value.charAt(0).toUpperCase() + params.value.slice(1)
                    : "",
            cellStyle: { border: 'none' }
        },
        {
            headerName: "Actions",
            field: "actions",
            width: 120,
            cellStyle: { border: 'none' },
            cellRenderer: (params) => (
                <div className="flex items-center gap-2 h-full">
                    <button
                        className="p-1.5 rounded transition-opacity hover:opacity-70 border-none outline-none bg-transparent"
                        onClick={() => openPermissionsModal(params.data)}
                        style={{ color: theme.primaryGradientStart }}
                    >
                        <Eye size={16} />
                    </button>
                </div>
            ),
        }
    ], [theme.primaryGradientStart, page, pageSize])

    const fetchRolePermissions = async (roleId) => {
        try {
            const response = await axios.get(`${API_BASE_URL}/permission/role/${roleId}`)
            if (response.data.success) setPermissions(response.data.data)
        } catch (err) { toast.error("Failed to fetch permissions") }
    }

    const handlePermissionChange = (moduleName, action, value) => {
        setPermissions((prev) =>
            prev.map((perm) => (perm.module_name === moduleName ? { ...perm, permissions: { ...perm.permissions, [action]: value } } : perm))
        )
    }

    const handleSelectAll = (moduleName, value) => {
        setPermissions((prev) =>
            prev.map((perm) => (perm.module_name === moduleName ? { ...perm, permissions: { can_add: value, can_edit: value, can_delete: value, can_view: value } } : perm))
        )
    }

    const handleSavePermissions = async () => {
        if (!selectedRole) return
        setIsSaving(true)
        try {
            const permissionData = permissions.map((perm) => ({
                module_name: perm.module_name,
                ...perm.permissions,
            }))
            await axios.put(`${API_BASE_URL}/permission/role/${selectedRole.id}`, { permissions: permissionData })
            toast.success("Permissions updated successfully")
            setIsModalOpen(false)
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to save permissions")
        } finally { setIsSaving(false) }
    }

    const openPermissionsModal = async (role) => {
        setSelectedRole(role)
        setPermissions([])
        setIsModalOpen(true)
        await fetchRolePermissions(role.id)
    }

    const renderPermissionsForm = () => {
        if (!permissions.length) return <div className="p-8 text-center text-gray-500">Loading...</div>
        return (
            <div className="flex flex-col h-full bg-white">
                <div className="flex-1 overflow-auto p-4">
                    <div className="overflow-x-auto border rounded-lg shadow-sm">
                        <table className="w-full border-collapse min-w-[850px]">
                            <thead className="sticky top-0 z-10">
                                <tr style={{ background: `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})` }}>
                                    <th className="border-b border-white/10 p-3 text-left font-medium text-white w-16">S.No</th>
                                    <th className="border-b border-white/10 p-3 text-left font-medium text-white">Module</th>
                                    <th className="border-b border-white/10 p-3 text-center font-medium text-white w-24">Add</th>
                                    <th className="border-b border-white/10 p-3 text-center font-medium text-white w-24">Edit</th>
                                    <th className="border-b border-white/10 p-3 text-center font-medium text-white w-24">Delete</th>
                                    <th className="border-b border-white/10 p-3 text-center font-medium text-white w-24">View</th>
                                    <th className="border-b border-white/10 p-3 text-center font-medium text-white w-24">Select All</th>
                                </tr>
                            </thead>
                            <tbody>
                                {permissions.map((permission, index) => (
                                    <tr key={permission.module_name} className={`transition-colors hover:bg-gray-50 ${index % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}>
                                        <td className="border-b border-gray-100 p-3 text-center text-gray-500">{index + 1}</td>
                                        <td className="border-b border-gray-100 p-3 font-medium text-gray-700 capitalize">{permission.module_label || permission.module_name}</td>
                                        {["can_add", "can_edit", "can_delete", "can_view"].map(act => (
                                            <td key={act} className="border-b border-gray-100 p-3 text-center">
                                                <input type="checkbox" checked={permission.permissions[act]} onChange={(e) => handlePermissionChange(permission.module_name, act, e.target.checked)} style={{ accentColor: theme.primaryGradientStart }} className="w-4 h-4 cursor-pointer" />
                                            </td>
                                        ))}
                                        <td className="border-b border-gray-100 p-3 text-center bg-gray-50/50">
                                            <input type="checkbox" checked={Object.values(permission.permissions).every(v => v)} onChange={(e) => handleSelectAll(permission.module_name, e.target.checked)} style={{ accentColor: theme.secondaryGradientStart }} className="w-4 h-4 cursor-pointer" />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="border-t p-4 flex justify-end gap-3 bg-white">
                    <ThemeUI.Button onClick={() => setIsModalOpen(false)} gradientColors={{ start: theme.secondaryGradientStart, end: theme.secondaryGradientEnd }} direction={theme.gradientDirection} className="px-6 py-2"> Cancel </ThemeUI.Button>
                    <ThemeUI.Button onClick={handleSavePermissions} disabled={isSaving} gradientColors={{ start: theme.primaryGradientStart, end: theme.primaryGradientEnd }} direction={theme.gradientDirection} className="px-6 py-2 flex items-center gap-2">
                        {isSaving && <Loader size={16} className="animate-spin" />}
                        {isSaving ? "Saving..." : "Save Permissions"}
                    </ThemeUI.Button>
                </div>
            </div>
        )
    }

    return (
        <div className="fade-in px-4">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
                <h1 className="text-2xl font-bold text-gray-800">Role Based Permission</h1>

                <nav className="text-sm text-gray-500 flex items-center gap-1">
                    <a href="/dashboard" className="no-underline hover:text-blue-600 transition-colors">Home</a>
                    <ChevronRight size={14} />
                    <span style={{ color: theme.primaryGradientStart, fontWeight: 600 }}>Role Permissions</span>
                </nav>
            </div>

            <div
                className="bg-white rounded-xl border border-gray-100 overflow-hidden relative flex flex-col shadow-sm"
                style={{
                    height: "calc(100vh - 220px)",
                    minHeight: "500px",
                    "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`
                }}
            >
                <div className="flex-1 min-h-0">
                    <AgGridReact
                        ref={gridRef}
                        className="custom-ag-grid h-full"
                        rowData={roles}
                        columnDefs={columnDefs}
                        loading={isLoading}
                        domLayout="normal"
                        suppressCellFocus={true}
                        suppressRowClickSelection={true}
                        suppressMovableColumns={true}
                        theme={themeQuartz.withParams({
                            spacing: 8,
                            headerHeight: 48,
                            headerTextColor: "white",
                            headerBackgroundColor: theme.primaryGradientStart,
                            rowHeight: 52,
                            fontFamily: 'inherit',
                            focusShadow: 'none',
                        })}
                        pagination={true}
                        suppressPaginationPanel={true}
                        paginationPageSize={pageSize}
                        noRowsOverlayComponent={NoRowsOverlay}
                        noRowsOverlayComponentParams={{ text: "No Roles Found" }}
                    />
                </div>

                {/* Pagination Controls */}
                <div className="px-6 py-3 border-t bg-white flex items-center justify-end text-[13px] text-gray-600 font-medium gap-8">
                    <div className="flex items-center gap-2">
                        <span>Page Size:</span>
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                            className="bg-white border border-gray-200 rounded px-2 py-1 outline-none cursor-pointer"
                        >
                            {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
                        </select>
                    </div>

                    <div className="whitespace-nowrap">
                        <b>{((page - 1) * pageSize) + 1}</b> to <b>{Math.min(page * pageSize, totalRows)}</b> of <b>{totalRows}</b>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            disabled={page === 1 || isLoading}
                            onClick={() => setPage(1)}
                            className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-20 transition-all"
                        >
                            <ChevronsLeft size={16} />
                        </button>
                        <button
                            disabled={page === 1 || isLoading}
                            onClick={() => setPage(prev => prev - 1)}
                            className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-20 transition-all"
                        >
                            <ChevronLeft size={16} />
                        </button>

                        <div className="px-3 flex items-center gap-1">
                            <span>Page</span>
                            <span className="font-bold" style={{ color: theme.primaryGradientStart }}>{page}</span>
                            <span>of</span>
                            <span className="font-bold">{totalPages || 1}</span>
                        </div>

                        <button
                            disabled={page >= totalPages || isLoading}
                            onClick={() => setPage(prev => prev + 1)}
                            className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-20 transition-all"
                        >
                            <ChevronRight size={16} />
                        </button>
                        <button
                            disabled={page >= totalPages || isLoading}
                            onClick={() => setPage(totalPages)}
                            className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-20 transition-all"
                        >
                            <ChevronsRight size={16} />
                        </button>
                    </div>
                </div>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Permissions for ${selectedRole?.role_name || ''}`} size="full">
                {renderPermissionsForm()}
            </Modal>
        </div>
    )
}

export default Permission;