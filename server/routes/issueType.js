const express = require("express");
const { issueController } = require("../controllers/issueTypeController");

const router = express.Router();

router.get("/", issueController.getIssueTypes);
router.post("/", issueController.createIssueType);
router.put("/:id", issueController.updateIssueType);
router.delete("/:id", issueController.deleteIssueType);

module.exports = router;