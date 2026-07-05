const express = require("express");
const router = express.Router();
const configController = require("../controllers/configurationController");
const { uploadMiddleware } = require("../middleware/upload");

router.get("/", configController.getConfiguration);
router.put("/", configController.updateConfiguration);
// Banner Images
router.post(
  "/banner-images",
  uploadMiddleware.bannerImages.array("images"),
  configController.updateConfiguration
)
module.exports = router;