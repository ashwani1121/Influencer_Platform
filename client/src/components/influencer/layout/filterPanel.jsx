import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronDown, ChevronUp, Calendar, DollarSign, Users, Target, Sparkles } from 'lucide-react';
import axios from "../../../utils/axios";
import { API_BASE_URL } from "../../../utils/config";

const FilterPanel = ({ isOpen, onClose, onApplyFilters, activeFilters = {} }) => {
    const [filters, setFilters] = useState({
        platforms: [],
        contentTypes: [],
        categories: [],
        languages: [],
        budgetRange: { min: '', max: '' },
        deadlineRange: { start: '', end: '' },
        participantsRange: { min: '', max: '' },
        deliverables: { min: '', max: '' },
        sortBy: 'newest'
    });

    const [expandedSections, setExpandedSections] = useState({
        platforms: true,
        contentTypes: true,
        categories: false,
        languages: false,
        advanced: false
    });

    // Available options (would typically come from API)
    const [availableOptions, setAvailableOptions] = useState({
        platforms: [],
        contentTypes: ['Video', 'Image', 'Story', 'Reel', 'Post', 'Live', 'Short'],
        categories: [],
        languages: []
    });

    const [loading, setLoading] = useState(false);

    // Fetch filter options from API
    useEffect(() => {
        const fetchFilterOptions = async () => {
            setLoading(true);
            try {
                const [platformsRes, categoriesRes, languagesRes] = await Promise.all([
                    axios.get(`${API_BASE_URL}/socialmedia`, { params: { status: 1 } }),
                    axios.get(`${API_BASE_URL}/categories`, { params: { status: 1 } }),
                    axios.get(`${API_BASE_URL}/languages`, { params: { status: 1 } })
                ]);

                setAvailableOptions(prev => ({
                    ...prev,
                    platforms: platformsRes.data?.data?.socialmedia || [],
                    categories: categoriesRes.data?.data?.categories || [],
                    languages: languagesRes.data?.data?.languages || []
                }));
            } catch (error) {
                console.error('Error fetching filter options:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isOpen) {
            fetchFilterOptions();
        }
    }, [isOpen]);

    // Initialize filters from activeFilters prop
    useEffect(() => {
        if (activeFilters && Object.keys(activeFilters).length > 0) {
            setFilters(prev => ({ ...prev, ...activeFilters }));
        }
    }, [activeFilters]);

    const toggleSection = (section) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section]
        }));
    };

    const handleCheckboxChange = (category, value) => {
        setFilters(prev => {
            const currentValues = prev[category] || [];
            const newValues = currentValues.includes(value)
                ? currentValues.filter(v => v !== value)
                : [...currentValues, value];
            return { ...prev, [category]: newValues };
        });
    };

    const handleRangeChange = (category, field, value) => {
        setFilters(prev => ({
            ...prev,
            [category]: { ...prev[category], [field]: value }
        }));
    };

    const handleSortChange = (value) => {
        setFilters(prev => ({ ...prev, sortBy: value }));
    };

    const clearAllFilters = () => {
        setFilters({
            platforms: [],
            contentTypes: [],
            categories: [],
            languages: [],
            budgetRange: { min: '', max: '' },
            deadlineRange: { start: '', end: '' },
            participantsRange: { min: '', max: '' },
            deliverables: { min: '', max: '' },
            sortBy: 'newest'
        });
    };

    const applyFilters = () => {
        onApplyFilters(filters);
        onClose();
    };

    const getActiveFilterCount = () => {
        let count = 0;
        if (filters.platforms.length > 0) count += filters.platforms.length;
        if (filters.contentTypes.length > 0) count += filters.contentTypes.length;
        if (filters.categories.length > 0) count += filters.categories.length;
        if (filters.languages.length > 0) count += filters.languages.length;
        if (filters.budgetRange.min || filters.budgetRange.max) count++;
        if (filters.deadlineRange.start || filters.deadlineRange.end) count++;
        if (filters.participantsRange.min || filters.participantsRange.max) count++;
        if (filters.deliverables.min || filters.deliverables.max) count++;
        return count;
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div 
                className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity duration-300"
                onClick={onClose}
            />
            
            {/* Filter Panel */}
            <div className="fixed right-0 top-0 h-full w-full sm:w-[480px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out">
                {/* Header */}
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-[#2B0A66] to-[#4A1A8A] rounded-xl flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">Filters</h2>
                                <p className="text-xs text-gray-500">Refine your campaign search</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            aria-label="Close filters"
                        >
                            <X className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                    
                    {getActiveFilterCount() > 0 && (
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                            <span className="text-sm text-gray-600">
                                {getActiveFilterCount()} filter{getActiveFilterCount() !== 1 ? 's' : ''} active
                            </span>
                            <button
                                onClick={clearAllFilters}
                                className="text-sm text-[#2B0A66] hover:text-[#1F0748] font-medium transition-colors"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </div>

                {/* Scrollable Content */}
                <div className="overflow-y-auto h-[calc(100vh-180px)] px-6 py-4">
                    {/* Sort By */}
                    <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-900 mb-3">
                            Sort By
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { value: 'newest', label: 'Newest First' },
                                { value: 'deadline', label: 'Deadline' },
                                { value: 'popular', label: 'Most Popular' },
                                { value: 'budget', label: 'Budget' }
                            ].map(option => (
                                <button
                                    key={option.value}
                                    onClick={() => handleSortChange(option.value)}
                                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                                        filters.sortBy === option.value
                                            ? 'bg-[#2B0A66] text-white shadow-md'
                                            : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Platforms */}
                    <FilterSection
                        title="Platforms"
                        isExpanded={expandedSections.platforms}
                        onToggle={() => toggleSection('platforms')}
                        count={filters.platforms.length}
                    >
                        <div className="grid grid-cols-2 gap-3">
                            {availableOptions.platforms.map(platform => (
                                <label
                                    key={platform.id}
                                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                        filters.platforms.includes(platform.id)
                                            ? 'border-[#2B0A66] bg-[#F3ECFF]'
                                            : 'border-gray-200 hover:border-gray-300 bg-white'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={filters.platforms.includes(platform.id)}
                                        onChange={() => handleCheckboxChange('platforms', platform.id)}
                                        className="w-4 h-4 text-[#2B0A66] rounded focus:ring-[#2B0A66]"
                                    />
                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                        {platform.icon && (
                                            <img src={platform.icon} alt="" className="w-5 h-5 object-contain" />
                                        )}
                                        <span className="text-sm font-medium text-gray-900 truncate">
                                            {platform.name}
                                        </span>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </FilterSection>

                    {/* Content Types */}
                    <FilterSection
                        title="Content Types"
                        isExpanded={expandedSections.contentTypes}
                        onToggle={() => toggleSection('contentTypes')}
                        count={filters.contentTypes.length}
                    >
                        <div className="flex flex-wrap gap-2">
                            {availableOptions.contentTypes.map(type => (
                                <button
                                    key={type}
                                    onClick={() => handleCheckboxChange('contentTypes', type)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                        filters.contentTypes.includes(type)
                                            ? 'bg-[#2B0A66] text-white shadow-md'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </FilterSection>

                    {/* Categories */}
                    <FilterSection
                        title="Categories"
                        isExpanded={expandedSections.categories}
                        onToggle={() => toggleSection('categories')}
                        count={filters.categories.length}
                    >
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {availableOptions.categories.map(category => (
                                <label
                                    key={category.id}
                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                                >
                                    <input
                                        type="checkbox"
                                        checked={filters.categories.includes(category.id)}
                                        onChange={() => handleCheckboxChange('categories', category.id)}
                                        className="w-4 h-4 text-[#2B0A66] rounded focus:ring-[#2B0A66]"
                                    />
                                    <span className="text-sm text-gray-900 font-medium">
                                        {category.category_name}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </FilterSection>

                    {/* Languages */}
                    <FilterSection
                        title="Languages"
                        isExpanded={expandedSections.languages}
                        onToggle={() => toggleSection('languages')}
                        count={filters.languages.length}
                    >
                        <div className="grid grid-cols-2 gap-2">
                            {availableOptions.languages.map(lang => (
                                <label
                                    key={lang.id}
                                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                                >
                                    <input
                                        type="checkbox"
                                        checked={filters.languages.includes(lang.id)}
                                        onChange={() => handleCheckboxChange('languages', lang.id)}
                                        className="w-4 h-4 text-[#2B0A66] rounded focus:ring-[#2B0A66]"
                                    />
                                    <span className="text-sm text-gray-900">
                                        {lang.language_name}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </FilterSection>

                    {/* Advanced Filters */}
                    <FilterSection
                        title="Advanced Filters"
                        isExpanded={expandedSections.advanced}
                        onToggle={() => toggleSection('advanced')}
                        icon={<Target className="w-4 h-4" />}
                    >
                        {/* Deadline Range */}
                        <div className="mb-4">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Calendar className="w-4 h-4" />
                                Deadline Range
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="date"
                                    value={filters.deadlineRange.start}
                                    onChange={(e) => handleRangeChange('deadlineRange', 'start', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="Start date"
                                />
                                <input
                                    type="date"
                                    value={filters.deadlineRange.end}
                                    onChange={(e) => handleRangeChange('deadlineRange', 'end', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="End date"
                                />
                            </div>
                        </div>

                        {/* Participants Range */}
                        <div className="mb-4">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Users className="w-4 h-4" />
                                Participants
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="number"
                                    value={filters.participantsRange.min}
                                    onChange={(e) => handleRangeChange('participantsRange', 'min', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="Min"
                                    min="0"
                                />
                                <input
                                    type="number"
                                    value={filters.participantsRange.max}
                                    onChange={(e) => handleRangeChange('participantsRange', 'max', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="Max"
                                    min="0"
                                />
                            </div>
                        </div>

                        {/* Deliverables */}
                        <div className="mb-4">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                <Target className="w-4 h-4" />
                                Deliverables Count
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="number"
                                    value={filters.deliverables.min}
                                    onChange={(e) => handleRangeChange('deliverables', 'min', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="Min"
                                    min="0"
                                />
                                <input
                                    type="number"
                                    value={filters.deliverables.max}
                                    onChange={(e) => handleRangeChange('deliverables', 'max', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#2B0A66] focus:border-transparent"
                                    placeholder="Max"
                                    min="0"
                                />
                            </div>
                        </div>
                    </FilterSection>
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
                    <div className="flex gap-3">
                        <button
                            onClick={clearAllFilters}
                            className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
                        >
                            Reset
                        </button>
                        <button
                            onClick={applyFilters}
                            className="flex-1 px-4 py-3 bg-gradient-to-r from-[#2B0A66] to-[#4A1A8A] text-white font-semibold rounded-xl hover:shadow-lg transition-all"
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

// Filter Section Component
const FilterSection = ({ title, isExpanded, onToggle, children, count = 0, icon }) => {
    return (
        <div className="mb-6 pb-6 border-b border-gray-200 last:border-0">
            <button
                onClick={onToggle}
                className="flex items-center justify-between w-full mb-3 group"
            >
                <div className="flex items-center gap-2">
                    {icon}
                    <h3 className="text-sm font-bold text-gray-900">{title}</h3>
                    {count > 0 && (
                        <span className="px-2 py-0.5 bg-[#2B0A66] text-white text-xs font-bold rounded-full">
                            {count}
                        </span>
                    )}
                </div>
                {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                )}
            </button>
            {isExpanded && <div className="mt-3">{children}</div>}
        </div>
    );
};

export default FilterPanel;