const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const controller = require("../controllers/referralController");

router.get("/summary", auth, controller.getMyReferral);
router.get("/transactions", auth, controller.getTransactions);

module.exports = router;