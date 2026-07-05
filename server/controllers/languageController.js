const { Op }               = require('sequelize');
const { sequelize }        = require('../models');
const { Language }         = require('../models'); 
const languageController   = {

    // Get all Languages with pagination, search, and filters
    getLanguage: async (req, res) => {
        try{
            const { 
                page   = 1, 
                limit  = 10, 
                search = '', 
                status = '' 
            } = req.query;
            const whereClause = {};
            if(search){
                whereClause.language_name = {
                    [Op.like]: `%${search}%`
                };
            }
            if(status !== ''){
                whereClause.status = parseInt(status);
            }
            const offset = (parseInt(page) - 1) * parseInt(limit);
            // Fetch languages with pagination
            const { count, rows: languages } = await Language.findAndCountAll({
                where: whereClause,
                limit: parseInt(limit),
                offset: offset,
                order: [['created_at', 'DESC']]
            });
            return res.status(200).json({
                success: true,
                message: 'Languages fetched successfully',
                data: {
                    languages,
                    pagination: {
                        total: count,
                        page: parseInt(page),
                        limit: parseInt(limit),
                        totalPages: Math.ceil(count / parseInt(limit))
                    }
                }
            });
        }catch(err){
            console.error('getLanguage error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Get Language by ID 
    getLanguageById: async (req, res) => {
        try{
            const { id }   = req.params;
            const language = await Language.findByPk(id);
            if(!language){
                return res.status(404).json({
                    success: false,
                    message: 'Language not found'
                });
            }
            return res.status(200).json({
                success: true,
                message: 'Language fetched successfully',
                data: language
            });
        }catch(err){
            console.error('getLanguageById error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch Language'
            });
        }
    },

    // Create a Language
    createLanguage: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { language_name } = req.body;
            // Validation
            if(!language_name || language_name.trim() === ''){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Language name is required'
                });
            }
            // Trim and normalize the Language name
            const normalizedName   = language_name.trim();
            // Check if Language already exists (case-insensitive)
            const existingLanguage = await Language.findOne({
                where: sequelize.where(
                    sequelize.fn('LOWER', sequelize.col('language_name')),
                    sequelize.fn('LOWER', normalizedName)
                )
            });
            if(existingLanguage){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Language already exists'
                });
            }
            // Create Language
            const language = await Language.create({
                language_name   : normalizedName,
                status          : 1,
                created_by      : req.user?.id || null,
                updated_by      : null,
                created_at      : new Date(),
                updated_at      : new Date()
            }, { transaction });
            await transaction.commit();
            return res.status(201).json({
                success: true,
                message: 'Language created successfully',
                data: language
            });
        }catch(err){
            await transaction.rollback();
            console.error('createLanguage error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Update a Language
    updateLanguage: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const { language_name, status } = req.body;
            const language = await Language.findByPk(id);
            if(!language){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Language not found'
                });
            }
            // Prepare update object
            const updateData = {
                updated_by: req.user?.id || null,
                updated_at: new Date()
            };
            // Check if new language name is provided and validate
            if(language_name && language_name.trim() !== ''){
                const normalizedName = language_name.trim();
                // Only check if the name is actually changing
                if(normalizedName.toLowerCase() !== language.language_name.toLowerCase()){
                    const existingLanguage = await Language.findOne({
                        where: {
                            [Op.and]: [
                                sequelize.where(
                                    sequelize.fn('LOWER', sequelize.col('language_name')),
                                    sequelize.fn('LOWER', normalizedName)
                                ),
                                { id: { [Op.ne]: id } }
                            ]
                        }
                    });
                    if(existingLanguage){
                        await transaction.rollback();
                        return res.status(400).json({
                            success: false,
                            message: 'Language name already exists'
                        });
                    }
                }
                updateData.language_name = normalizedName;
            }
            // Update status if provided
            if(status !== undefined){
                updateData.status = status;
            }
            await language.update(updateData, { transaction });
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Language updated successfully',
                data: language
            });
        }catch(err){
            await transaction.rollback();
            console.error('updateLanguage error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Delete a Language
    deleteLanguage: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const language = await Language.findByPk(id);
            if(!language){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Language not found'
                });
            }
            await language.update({
                status: 0,
                updated_by: req.user?.id || null,
                updated_at: new Date()
            }, { transaction });
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Language deleted successfully'
            });
        }catch(err){
            await transaction.rollback();
            console.error('deleteLanguage error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to delete Language'
            });
        }
    }
};
module.exports = languageController;