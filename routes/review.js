const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
const { validateReview, isLoggedIn, isReviewAuthor, validateId } = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");

router.post("/", validateId, isLoggedIn, validateReview, wrapAsync(reviewController.createReview));

router.delete("/:reviewId", validateId, isLoggedIn, isReviewAuthor, wrapAsync(reviewController.destroyReview));

module.exports = router;