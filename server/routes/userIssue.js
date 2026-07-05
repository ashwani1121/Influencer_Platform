const express = require("express");
const { userIssueController } = require("../controllers/issueController");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// user submit issue
router.post("/", authMiddleware, userIssueController.createIssue);

// admin get all
router.get("/", authMiddleware, userIssueController.getAllIssues);

// get issues by user
router.get("/user", authMiddleware, userIssueController.getUserIssues);

// update status
router.put("/:id", authMiddleware, userIssueController.updateIssueStatus);

// delete
router.delete("/:id", authMiddleware, userIssueController.deleteIssue);

module.exports = router;