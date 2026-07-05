const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const BankDetailsController = require("../controllers/bankDetailsController");

// get
router.get("/", authMiddleware, BankDetailsController.getBankDetails);

// create/update
// create
router.post("/", authMiddleware, BankDetailsController.saveBankDetails);

// update by bankId
router.put("/:bankId", authMiddleware, BankDetailsController.updateBankDetails);

// delete by bankId
router.delete("/:bankId", authMiddleware, BankDetailsController.deleteBankDetails);

module.exports = router;