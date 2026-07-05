/**
 * Budget Calculation Utilities for Campaign Management
 * Handles platform-specific AND language-specific pricing
 * CUMULATIVE APPROACH: Sum all tier payments per platform-language combination
 */

/**
 * Parse composite key (platformId_languageId or just platformId)
 * @param {string} key - Composite key
 * @returns {Object} { platformId, languageId }
 */
const parseCompositeKey = (key) => {
    const parts = String(key).split('_');
    return {
        platformId: parts[0],
        languageId: parts[1] || null
    };
};

/**
 * Calculate total campaign budget from platform-language-specific pricing tiers
 * @param {Object} pricingTiers - Object with composite keys (platformId_languageId)
 * @param {number|null} maxInfluencers - Maximum number of influencers (multiplier)
 * @returns {Object} { totalBudget, platformBudgets, languageBudgets, perInfluencerBudget }
 */
const calculateCampaignBudget = (pricingTiers, maxInfluencers = null) => {
    if (!pricingTiers || typeof pricingTiers !== 'object') {
        return {
            totalBudget: 0,
            platformBudgets: {},
            languageBudgets: {},
            platformLanguageBudgets: {},
            perInfluencerBudget: 0,
            breakdown: []
        };
    }

    let perInfluencerTotal = 0;
    const platformBudgets = {};
    const languageBudgets = {};
    const platformLanguageBudgets = {};
    const breakdown = [];

    // Calculate budget for each platform-language combination
    Object.keys(pricingTiers).forEach(compositeKey => {
        const tiers = pricingTiers[compositeKey];
        const { platformId, languageId } = parseCompositeKey(compositeKey);
        
        if (!Array.isArray(tiers)) {
            return;
        }

        // **CUMULATIVE: Sum ALL payment amounts in the tiers**
        const comboPerInfluencer = tiers.reduce((sum, tier) => {
            const payment = parseFloat(tier.payment) || 0;
            return sum + payment;
        }, 0);

        perInfluencerTotal += comboPerInfluencer;

        // Calculate total for this combination based on max influencers
        const comboTotal = maxInfluencers && maxInfluencers > 0
            ? comboPerInfluencer * maxInfluencers
            : comboPerInfluencer;

        // Store platform-language specific budget
        platformLanguageBudgets[compositeKey] = {
            platformId,
            languageId,
            perInfluencer: comboPerInfluencer,
            total: comboTotal,
            tierCount: tiers.length
        };

        // Aggregate by platform
        if (!platformBudgets[platformId]) {
            platformBudgets[platformId] = {
                perInfluencer: 0,
                total: 0,
                languageCount: 0,
                tierCount: 0
            };
        }
        platformBudgets[platformId].perInfluencer += comboPerInfluencer;
        platformBudgets[platformId].total += comboTotal;
        platformBudgets[platformId].languageCount += 1;
        platformBudgets[platformId].tierCount += tiers.length;

        // Aggregate by language (if language exists)
        if (languageId) {
            if (!languageBudgets[languageId]) {
                languageBudgets[languageId] = {
                    perInfluencer: 0,
                    total: 0,
                    platformCount: 0,
                    tierCount: 0
                };
            }
            languageBudgets[languageId].perInfluencer += comboPerInfluencer;
            languageBudgets[languageId].total += comboTotal;
            languageBudgets[languageId].platformCount += 1;
            languageBudgets[languageId].tierCount += tiers.length;
        }

        breakdown.push({
            compositeKey,
            platformId,
            languageId,
            perInfluencer: comboPerInfluencer,
            total: comboTotal,
            tiers: tiers.map(t => ({
                views: t.views,
                payment: parseFloat(t.payment) || 0
            }))
        });
    });

    // Calculate total budget
    const totalBudget = maxInfluencers && maxInfluencers > 0
        ? perInfluencerTotal * maxInfluencers
        : perInfluencerTotal;

    return {
        totalBudget: parseFloat(totalBudget.toFixed(2)),
        platformBudgets,
        languageBudgets,
        platformLanguageBudgets,
        perInfluencerBudget: parseFloat(perInfluencerTotal.toFixed(2)),
        breakdown,
        maxInfluencers: maxInfluencers || null
    };
};

/**
 * Validate campaign budget against pricing tiers
 * @param {Object} pricingTiers - Pricing tiers object
 * @param {number|null} maxInfluencers - Max influencers
 * @param {number|null} manualBudget - Manually entered budget (optional)
 * @returns {Object} Validation result with calculated budget
 */
const validateCampaignBudget = (pricingTiers, maxInfluencers, manualBudget = null) => {
    const calculated = calculateCampaignBudget(pricingTiers, maxInfluencers);
    
    // If no pricing tiers, budget must be 0
    if (calculated.totalBudget === 0 && manualBudget && manualBudget > 0) {
        return {
            valid: false,
            message: 'Cannot set budget without pricing tiers',
            calculated: calculated.totalBudget,
            provided: manualBudget
        };
    }

    // If manual budget provided, validate it matches calculated
    if (manualBudget !== null && manualBudget !== undefined) {
        const difference = Math.abs(manualBudget - calculated.totalBudget);
        
        // Allow small floating point differences (< 1 cent)
        if (difference > 0.01) {
            return {
                valid: false,
                message: `Budget mismatch: Provided budget (${manualBudget}) doesn't match calculated budget (${calculated.totalBudget}). Difference: ${difference.toFixed(2)}`,
                calculated: calculated.totalBudget,
                provided: manualBudget,
                difference: difference
            };
        }
    }

    return {
        valid: true,
        message: 'Budget validated successfully',
        ...calculated
    };
};

/**
 * Get budget breakdown for display
 * @param {Object} pricingTiers - Pricing tiers
 * @param {number|null} maxInfluencers - Max influencers
 * @param {Object} platforms - Platform data with names and icons
 * @param {Object} languages - Language data with names
 * @returns {Object} Formatted breakdown for UI display
 */
const getBudgetBreakdownForDisplay = (pricingTiers, maxInfluencers, platforms = {}, languages = {}) => {
    const calculation = calculateCampaignBudget(pricingTiers, maxInfluencers);
    
    const formattedBreakdown = calculation.breakdown.map(item => {
        const platform = platforms[item.platformId] || { name: `Platform ${item.platformId}` };
        const language = item.languageId ? (languages[item.languageId] || { language_name: `Language ${item.languageId}` }) : null;
        
        return {
            compositeKey: item.compositeKey,
            platformId: item.platformId,
            platformName: platform.name,
            platformIcon: platform.icon,
            languageId: item.languageId,
            languageName: language ? language.language_name : 'All Languages',
            perInfluencer: item.perInfluencer,
            total: item.total,
            tiers: item.tiers,
            tierCount: item.tiers.length,
            formattedPerInfluencer: `₹${item.perInfluencer.toFixed(2)}`,
            formattedTotal: `₹${item.total.toFixed(2)}`
        };
    });

    return {
        combinations: formattedBreakdown,
        platformSummary: Object.keys(calculation.platformBudgets).map(pid => ({
            platformId: pid,
            platformName: platforms[pid]?.name || `Platform ${pid}`,
            ...calculation.platformBudgets[pid],
            formattedPerInfluencer: `₹${calculation.platformBudgets[pid].perInfluencer.toFixed(2)}`,
            formattedTotal: `₹${calculation.platformBudgets[pid].total.toFixed(2)}`
        })),
        languageSummary: Object.keys(calculation.languageBudgets).map(lid => ({
            languageId: lid,
            languageName: languages[lid]?.language_name || `Language ${lid}`,
            ...calculation.languageBudgets[lid],
            formattedPerInfluencer: `₹${calculation.languageBudgets[lid].perInfluencer.toFixed(2)}`,
            formattedTotal: `₹${calculation.languageBudgets[lid].total.toFixed(2)}`
        })),
        totalBudget: calculation.totalBudget,
        perInfluencerBudget: calculation.perInfluencerBudget,
        maxInfluencers: calculation.maxInfluencers,
        formattedTotal: `₹${calculation.totalBudget.toFixed(2)}`,
        formattedPerInfluencer: `₹${calculation.perInfluencerBudget.toFixed(2)}`
    };
};

/**
 * Calculate remaining budget based on current participants
 * @param {number} totalBudget - Total campaign budget
 * @param {number} currentParticipants - Current number of participants
 * @param {number} perInfluencerBudget - Budget per influencer
 * @returns {Object} Remaining budget information
 */
const calculateRemainingBudget = (totalBudget, currentParticipants, perInfluencerBudget) => {
    const spent = currentParticipants * perInfluencerBudget;
    const remaining = totalBudget - spent;
    const percentageUsed = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
    
    return {
        totalBudget,
        spent,
        remaining,
        percentageUsed: parseFloat(percentageUsed.toFixed(2)),
        currentParticipants,
        formattedSpent: `₹${spent.toFixed(2)}`,
        formattedRemaining: `₹${remaining.toFixed(2)}`
    };
};

/**
 * Estimate campaign cost range based on pricing tiers
 * @param {Object} pricingTiers - Pricing tiers
 * @param {number} minInfluencers - Minimum expected influencers
 * @param {number} maxInfluencers - Maximum expected influencers
 * @returns {Object} Cost range estimation
 */
const estimateCostRange = (pricingTiers, minInfluencers = 1, maxInfluencers = 100) => {
    const minCalc = calculateCampaignBudget(pricingTiers, minInfluencers);
    const maxCalc = calculateCampaignBudget(pricingTiers, maxInfluencers);
    
    return {
        minimum: minCalc.totalBudget,
        maximum: maxCalc.totalBudget,
        perInfluencer: minCalc.perInfluencerBudget,
        formattedRange: `₹${minCalc.totalBudget.toFixed(2)} - ₹${maxCalc.totalBudget.toFixed(2)}`,
        formattedPerInfluencer: `₹${minCalc.perInfluencerBudget.toFixed(2)}`
    };
};

module.exports = {
    calculateCampaignBudget,
    validateCampaignBudget,
    getBudgetBreakdownForDisplay,
    calculateRemainingBudget,
    estimateCostRange,
    parseCompositeKey
};