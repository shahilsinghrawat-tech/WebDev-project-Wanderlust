const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, validateId } = require("../middleware");
const controller = require("../controllers/bookings");

router.post("/listings/:id/bookings", validateId, isLoggedIn, wrapAsync(controller.createBooking));
router.get("/bookings", isLoggedIn, wrapAsync(controller.index));
router.delete("/bookings/:id", validateId, isLoggedIn, wrapAsync(controller.cancel));

module.exports = router;