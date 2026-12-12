const express = require("express");
const router = express.Router();
const multer = require("multer");
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, isOwner, validateListing, validateId } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

router.route("/")
    .get(wrapAsync(listingController.index))
    .post(
        isLoggedIn,
        upload.single("listing[image]"),
        validateListing,
        wrapAsync(listingController.createListing)
    );
    
    
//New route
// "/new" hamesha "/:id" se upar rahe
router.get("/new", isLoggedIn, listingController.renderNewForm);

router.route("/:id")
    .get(validateId, wrapAsync(listingController.showListing))
    .put(
        validateId,
        isLoggedIn,
        isOwner,
        upload.single("listing[image]"),
        validateListing,
        wrapAsync(listingController.updateListing)
    )
    .delete(validateId, isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));



// Edit Route
router.get("/:id/edit", validateId, isLoggedIn, isOwner, wrapAsync(listingController.renderEditForm));



module.exports = router;