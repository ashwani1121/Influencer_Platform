const { Op }               = require('sequelize');
const { sequelize }        = require('../models');
const { ContentCategory }  = require('../models'); 
const contentCatController = {

    // Get all content categories with pagination, search, and filters
    getContentCategory: async (req, res) => {
        try{
            const { 
                page   = 1, 
                limit  = 10, 
                search = '', 
                status = '' 
            } = req.query;
            const whereClause = {};
            if(search){
                whereClause.category_name = {
                    [Op.like]: `%${search}%`
                };
            }
            if(status !== ''){
                whereClause.status = parseInt(status);
            }
            const offset = (parseInt(page) - 1) * parseInt(limit);
            // Fetch categories with pagination
            const { count, rows: categories } = await ContentCategory.findAndCountAll({
                where: whereClause,
                limit: parseInt(limit),
                offset: offset,
                order: [['created_at', 'DESC']]
            });
            return res.status(200).json({
                success: true,
                message: 'Content categories fetched successfully',
                data: {
                    categories,
                    pagination: {
                        total: count,
                        page: parseInt(page),
                        limit: parseInt(limit),
                        totalPages: Math.ceil(count / parseInt(limit))
                    }
                }
            });
        }catch(err){
            console.error('getContentCategory error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Get content category by ID 
    getContentCategoryById: async (req, res) => {
        try{
            const { id }   = req.params;
            const category = await ContentCategory.findByPk(id);
            if(!category){
                return res.status(404).json({
                    success: false,
                    message: 'Content category not found'
                });
            }
            return res.status(200).json({
                success: true,
                message: 'Content category fetched successfully',
                data: category
            });
        }catch(err){
            console.error('getContentCategoryById error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch content category'
            });
        }
    },

    // Create a content category 
    createContentCategory: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const { category_name } = req.body;
            // Validation
            if(!category_name || category_name.trim() === ''){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Category name is required'
                });
            }
            // Trim and normalize the category name
            const normalizedName = category_name.trim();
            // Check if category already exists (case-insensitive)
            const existingCategory = await ContentCategory.findOne({
                where: sequelize.where(
                    sequelize.fn('LOWER', sequelize.col('category_name')),
                    sequelize.fn('LOWER', normalizedName)
                )
            });
            if(existingCategory){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Content category already exists'
                });
            }
            // Create category
            const category = await ContentCategory.create({
                category_name   : normalizedName,
                status          : 1,
                created_by      : req.user?.id || null,
                updated_by      : null,
                created_at      : new Date(),
                updated_at      : new Date()
            }, { transaction });
            await transaction.commit();
            return res.status(201).json({
                success: true,
                message: 'Content category created successfully',
                data: category
            });
        }catch(err){
            await transaction.rollback();
            console.error('createContentCategory error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Update a content category 
    updateContentCategory: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const { category_name, status } = req.body;
            const category = await ContentCategory.findByPk(id);
            if(!category){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Content category not found'
                });
            }
            // Check if new category name already exists (case-insensitive)
            if(category_name && category_name.trim() !== ''){
                const normalizedName = category_name.trim();
                // Only check if the name is actually changing
                if(normalizedName.toLowerCase() !== category.category_name.toLowerCase()){
                    const existingCategory = await ContentCategory.findOne({
                        where: {
                            [Op.and]: [
                                sequelize.where(
                                    sequelize.fn('LOWER', sequelize.col('category_name')),
                                    sequelize.fn('LOWER', normalizedName)
                                ),
                                { id: { [Op.ne]: id } }
                            ]
                        }
                    });
                    if(existingCategory){
                        await transaction.rollback();
                        return res.status(400).json({
                            success: false,
                            message: 'Content category name already exists'
                        });
                    }
                }
                // Update category
                await category.update({
                    category_name   : normalizedName,
                    status          : status !== undefined ? status : category.status,
                    updated_by      : req.user?.id || null,
                    updated_at      : new Date()
                }, { transaction });
            }else{
                // Update only status if category_name is not provided
                await category.update({
                    status          : status !== undefined ? status : category.status,
                    updated_by      : req.user?.id || null,
                    updated_at      : new Date()
                }, { transaction });
            }
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Content category updated successfully',
                data: category
            });
        }catch(err){
            await transaction.rollback();
            console.error('updateContentCategory error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // Delete a content category  
    deleteContentCategory: async (req, res) => {
        const transaction  = await sequelize.transaction();
        try{
            const { id }   = req.params;
            const category = await ContentCategory.findByPk(id);
            if(!category){
                await transaction.rollback();
                return res.status(404).json({
                    success: false,
                    message: 'Content category not found'
                });
            }
            await category.update({
                status: 0,
                updated_by: req.user?.id || null,
                updated_at: new Date()
            }, { transaction });
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: 'Content category deleted successfully'
            });
        }catch(err){
            await transaction.rollback();
            console.error('deleteContentCategory error:', err);
            res.status(500).json({
                success: false,
                message: 'Failed to delete content category'
            });
        }
    }
};
module.exports = contentCatController;