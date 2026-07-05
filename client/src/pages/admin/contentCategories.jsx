import React, { useState, useEffect, useCallback, useMemo, useRef} from "react";
import axios from "axios";
import { API_BASE_URL } from "../../utils/config";
import { toast } from "react-toastify";
import { useTheme } from "../../context/themeContext";
import { ThemeUI } from "../../context/themeUI";
import { ChevronRight, Loader, Edit, Trash2, Plus } from "lucide-react";
import Modal from "../../components/admin/modal";
import NoRowsOverlay from "../../components/admin/noRowsOverlay";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
} from "ag-grid-community";
ModuleRegistry.registerModules([AllCommunityModule]);
function contentCategories() {
  const { theme }                       = useTheme();
  const gridRef = useRef();
  const isFetching = useRef(false);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [categories, setCategories]     = useState([]);
  const [isLoading, setIsLoading]       = useState(false);
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [isSaving, setIsSaving]         = useState(false);
  const [currentId, setCurrentId]       = useState(null);
  const [formData, setFormData]         = useState({
    category_name: "",
    status: 1,
  });
  const [errors, setErrors] = useState({});
  const fetchCategories = useCallback(async () => {
    if (isFetching.current) return;
    isFetching.current=true;
    setIsLoading(true);
    try {
      const response = await axios.get(
        `${API_BASE_URL}/content-categories`,
        {
          params: {
            limit: pageSize,
            Page:currentPage,
            status: 1,
            _t:Date.now()
          },
        },
      );
      if (response.data.success) {
        setCategories(response.data.data.categories || []);
      }else{
        setCategories([]);
      }
    }catch(err){
      console.error("Error fetching content-categories:", err);
      toast.error(
        err.response?.data?.message || "Failed to load content-categories",
      );
      setCategories([]);
    }finally{
      setIsLoading(false);
      isFetching.current = false;
    }
  }, [pageSize, currentPage]);
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);
  const handleSave = async (e) => {
    e.preventDefault();

    if (!formData.category_name.trim()) {
      setErrors({ category_name: "Category name is required" });
      toast.warning("Category name is required");
      return;
    }
    setErrors({});
    setIsSaving(true);
    try {
      const payload = { ...formData };
      if (currentId) {
        await axios.put(
          `${API_BASE_URL}/content-categories/${currentId}`,
          payload,
        );
        toast.success("Category updated successfully");
      } else {
        payload.status = 1;
        await axios.post(
          `${API_BASE_URL}/content-categories`,
          payload,
        );
        toast.success("Category created successfully");
      }
      setIsModalOpen(false);
      resetForm();
      fetchCategories();
    } catch (err) {
      console.error("Error saving category:", err);
      toast.error(err.response?.data?.message || "Failed to save category");
    } finally {
      setIsSaving(false);
    }
  };
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?"))
      return;
    try{
      await axios.delete(
        `${API_BASE_URL}/content-categories/${id}`,
      );
      toast.success("Category deleted successfully");
      fetchCategories();
    }catch(err){
      console.error("Error deleting:", err);
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };
  const resetForm = () => {
    setFormData({ category_name: "", status: 1 });
    setCurrentId(null);
    setErrors({});
  };
  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };
  const openEditModal = (data) => {
    setFormData({
      category_name: data.category_name,
      status: data.status,
    });
    setCurrentId(data.id);
    setErrors({});
    setIsModalOpen(true);
  };
  const columnDefs = useMemo(
    () => [
      {
        headerName: "S.No",
        width: 80,
        valueGetter: (params) => ((currentPage - 1) * pageSize) + (params.node.rowIndex ?? 0) + 1,
      },
      {
        field: "category_name",
        headerName: "Category Name",
        flex: 1,
        filter: true,
      },
      {
        field: "created_at",
        headerName: "Created At",
        width: 150,
        valueFormatter: (params) => new Date(params.value).toLocaleDateString(),
      },
      {
        headerName: "Actions",
        width: 160,
        sortable: false,
        cellRenderer: (params) => (
          <div className="flex gap-2 justify-center items-center h-full">
            <ThemeUI.Button
              onClick={() => openEditModal(params.data)}
              gradientColors={{
                start: theme.primaryGradientStart,
                end: theme.primaryGradientEnd,
              }}
              direction={theme.gradientDirection}
              className="p-1.5 rounded-lg shadow-sm hover:shadow-md transition-all"
              title="Edit"
            >
              <Edit size={16} color="white" />
            </ThemeUI.Button>

            <ThemeUI.Button
              onClick={() => handleDelete(params.data.id)}
              gradientColors={{ start: "#ef4444", end: "#b91c1c" }}
              direction={theme.gradientDirection}
              className="p-1.5 rounded-lg shadow-sm hover:shadow-md transition-all"
              title="Delete"
            >
              <Trash2 size={16} color="white" />
            </ThemeUI.Button>
          </div>
        ),
      },
    ],
    [theme],
  );
  const renderForm = () => (
    <form onSubmit={handleSave} className="p-6">
      <div className="space-y-4">
        <ThemeUI.FormField
          label="Category Name"
          name="category_name"
          required
          error={errors.category_name}
        >
          <ThemeUI.Input
            id="category_name"
            name="category_name"
            type="text"
            value={formData.category_name}
            onChange={(e) => {
              setFormData({ ...formData, category_name: e.target.value });
              if (errors.category_name)
                setErrors({ ...errors, category_name: null });
            }}
            placeholder="Enter category name"
            autoFocus
          />
        </ThemeUI.FormField>
      </div>
      <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-gray-100">
        <ThemeUI.Button
          type="button"
          onClick={() => setIsModalOpen(false)}
          gradientColors={{
            start: theme.secondaryGradientStart,
            end: theme.secondaryGradientEnd,
          }}
          direction={theme.gradientDirection}
          className="px-4 py-2"
        >
          Cancel
        </ThemeUI.Button>
        <ThemeUI.Button
          type="submit"
          disabled={isSaving}
          gradientColors={{
            start: theme.primaryGradientStart,
            end: theme.primaryGradientEnd,
          }}
          direction={theme.gradientDirection}
          className="px-6 py-2 flex items-center gap-2"
        >
          {isSaving && <Loader size={14} className="animate-spin" />}
          {currentId ? "Update" : "Save"}
        </ThemeUI.Button>
      </div>
    </form>
  );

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
      <div className="flex items-center mb-6 justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Content Categories
          </h1>
          <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
            <a
              href="/dashboard"
              className="hover:text-blue-600 transition-colors"
            >
              Home
            </a>
            <ChevronRight size={14} />
            <span
              style={{ color: theme.primaryGradientStart, fontWeight: 500 }}
            >
              Content Categories
            </span>
          </div>
        </div>
        <ThemeUI.Button
          onClick={openAddModal}
          gradientColors={{
            start: theme.primaryGradientStart,
            end: theme.primaryGradientEnd,
          }}
          direction={theme.gradientDirection}
          className="flex items-center gap-2 px-5 py-2.5 shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5"
        >
          <Plus size={18} /> Add Content Category
        </ThemeUI.Button>
      </div>
      <div
        className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
        style={{
          "--header-gradient": `linear-gradient(${theme.gradientDirection}, ${theme.primaryGradientStart}, ${theme.primaryGradientEnd})`,
        }}
      >
        <AgGridReact
          className="custom-ag-grid"
          rowData={categories}
          columnDefs={columnDefs}
          domLayout="autoHeight"
          theme={themeQuartz.withParams({
            spacing: 8,
            headerHeight: 48,
            headerTextColor: "white",
            rowHeight: 50,
            fontFamily: "inherit",
          })}
          pagination={true}
          paginationPageSize={pageSize}
          paginationPageSizeSelector={[10, 20, 50, 100]}
          onPaginationChanged={onPaginationChanged}
          loading={isLoading}
          overlayLoadingTemplate={
            '<span class="p-4 text-gray-500">Loading...</span>'
          }
          noRowsOverlayComponent={NoRowsOverlay}
          noRowsOverlayComponentParams={{ text: "No Content Categories Found" }}
        />
      </div>
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentId ? "Edit Category" : "Add New Category"}
        size="md"
      >
        {renderForm()}
      </Modal>
    </div>
  );
}
export default contentCategories;
