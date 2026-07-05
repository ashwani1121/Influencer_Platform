const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const reviewController = require("../controllers/reviewController");


// =====================================
// CREATE REVIEW
// =====================================
router.post("/", auth, reviewController.createReview);


// =====================================
// GET MY GIVEN REVIEWS
// =====================================
router.get("/my", auth, reviewController.getMyReviews);


// =====================================
// GET REVIEWS OF A USER
// =====================================
router.get("/user/:userId", reviewController.getUserReviews);


// =====================================
// GET ALL REVIEWS
// ?type=advertiser
// ?type=influencer
// =====================================
router.get("/", reviewController.getAllReviews);


module.exports = router;