const express            = require('express');
const router             = express.Router();
const languageController = require('../controllers/languageController');

// Fetch all language 
router.get('/', languageController.getLanguage);

// Get Content Language by ID
router.get('/:id', languageController.getLanguageById);

// Create a Content Language 
router.post('/', languageController.createLanguage);

// Update a Content Language 
router.put('/:id', languageController.updateLanguage);

// Delete a Content Language
router.delete('/:id', languageController.deleteLanguage);

module.exports = router;