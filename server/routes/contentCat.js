const express = require('express');
const router  = express.Router();
const contentCatController = require('../controllers/contentCatController');

// Fetch all roles 
router.get('/', contentCatController.getContentCategory);

// Get Content Category by ID
router.get('/:id', contentCatController.getContentCategoryById);

// Create a Content Category 
router.post('/', contentCatController.createContentCategory);

// Update a Content Category 
router.put('/:id', contentCatController.updateContentCategory);

// Delete a Content Category
router.delete('/:id', contentCatController.deleteContentCategory);

module.exports = router;