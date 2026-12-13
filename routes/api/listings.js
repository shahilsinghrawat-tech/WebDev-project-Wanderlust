const express = require("express");
const router = express.Router();
const wrapAsync = require("../../utils/wrapAsync");
const { validateId } = require("../../middleware");
const controller = require("../../controllers/api/listings");
const ExpressError = require("../../utils/ExpressError");

router.get("/", wrapAsync(controller.index));
router.get("/:id", validateId, wrapAsync(controller.show));

router.use((req, res, next) => next(new ExpressError(404, "Not found")));

// API ke errors HTML nahi, JSON mein
router.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    if (status === 500) console.error(err);
    res.status(status).json({
        error: status === 500 ? "Something went wrong" : err.message,
    });
});

module.exports = router;