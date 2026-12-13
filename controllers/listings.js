const Booking = require("../models/booking");
const { today } = require("../utils/dates");
const Listing = require("../models/listing");
const maptilerClient = require("@maptiler/client");
const buildListingQuery = require("../utils/buildListingQuery");
const ExpressError = require("../utils/ExpressError");
maptilerClient.config.apiKey = process.env.MAP_TOKEN;


module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: {
                path: "author",
            },
        })
        .populate("owner");
    if (!listing) {
        req.flash("error", "Listing you requested for does not exist");
        return res.redirect("/listings");
    }
    console.log(listing);
    res.render("listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res, next) => {
    if (!req.file) {
        req.flash("error", "Image is required");
        return res.redirect("/listings/new");
    }
    const address = `${req.body.listing.location}, ${req.body.listing.country}`;
    const geoData = await maptilerClient.geocoding.forward(address);
    const newListing = new Listing(req.body.listing);

    let url = req.file.path;
    let filename = req.file.filename;

    // console.log(url, "..", filename)
    newListing.image = { url, filename };
    newListing.owner = req.user._id;

    if (geoData && geoData.features && geoData.features.length > 0) {
        newListing.geometry = geoData.features[0].geometry;
    } else {
        newListing.geometry = { type: 'Point', coordinates: [0, 0] };
    }

    await newListing.save();

    console.log(newListing);

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
}

module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested for does not exist");
        return res.redirect("/listings");
    }
    let originalImageUrl = listing.image.url;
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/h_300,w_250");
    res.render("listings/edit.ejs", { listing, originalImageUrl });
};


module.exports.updateListing = async (req, res) => {
    // console.log("BODY:", req.body);
    // console.log("FILE:", req.file);

    if (!req.body.listing) {
        throw new ExpressError(400, "Send valid data for listing");
    }

    let { id } = req.params;

    const address = `${req.body.listing.location}, ${req.body.listing.country}`;

    const geoData = await maptilerClient.geocoding.forward(address);

    if (geoData && geoData.features && geoData.features.length > 0) {
        req.body.listing.geometry = geoData.features[0].geometry;
    } else {
        req.body.listing.geometry = { type: 'Point', coordinates: [0, 0] };
    }

    let listing = await Listing.findByIdAndUpdate(
        id,
        { ...req.body.listing },
        { new: true }
    );

    console.log("Updated Listing:", listing);

    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename };
        await listing.save();
    }


    req.flash("success", "Listing Updated");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    // aane wali bookings ho to delete mat karo
    if (await Booking.exists({ listing: id, checkOut: { $gt: today() } })) {
        req.flash("error", "This listing has upcoming bookings");
        return res.redirect(`/listings/${id}`);
    }
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};


const PER_PAGE = 12;

module.exports.index = async (req, res) => {
    const { category, q } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const dbQuery = buildListingQuery(req.query);

    const [allListings, total] = await Promise.all([
        Listing.find(dbQuery)
            .sort({ _id: -1 })               // nayi listing pehle
            .skip((page - 1) * PER_PAGE)     // pichle pages chhodo
            .limit(PER_PAGE)
            .lean(),                         // halke plain objects
        Listing.countDocuments(dbQuery),
    ]);

    res.render("listings/index.ejs", {
        allListings,
        currentCategory: category || "",
        q: q || "",
        page,
        totalPages: Math.ceil(total / PER_PAGE),
    });
};