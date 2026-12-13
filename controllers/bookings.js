const mongoose = require("mongoose");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const BookedNight = require("../models/bookedNight");
const { today, isValidDate, nightsBetween } = require("../utils/dates");

const MAX_NIGHTS = 30;

module.exports.createBooking = async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing not found");
        return res.redirect("/listings");
    }

    const fail = (message) => {
        req.flash("error", message);
        return res.redirect(`/listings/${listing._id}`);
    };

    if (listing.owner && listing.owner.equals(req.user._id)) {
        return fail("You cannot book your own listing");
    }

    const { checkIn, checkOut } = req.body?.booking || {};
    if (!isValidDate(checkIn) || !isValidDate(checkOut)) return fail("Choose valid dates");
    if (checkIn < today()) return fail("Check-in cannot be in the past");
    if (checkOut <= checkIn) return fail("Check-out must be after check-in");

    const dates = nightsBetween(checkIn, checkOut);
    if (dates.length > MAX_NIGHTS) return fail(`You can book at most ${MAX_NIGHTS} nights`);

    const bookingId = new mongoose.Types.ObjectId();
    await BookedNight.init(); // unique index ban chuka ho

    try {
        // pehle raatein "lock" karo, koi bhi taken ho to error aayega
        await BookedNight.insertMany(
            dates.map((date) => ({ listing: listing._id, booking: bookingId, date }))
        );
        await Booking.create({
            _id: bookingId,
            listing: listing._id,
            user: req.user._id,
            checkIn,
            checkOut,
            nights: dates.length,
            totalPrice: dates.length * (listing.price || 0),
        });
    } catch (err) {
        await BookedNight.deleteMany({ booking: bookingId }); // aadhi booking saaf karo
        if (err.code === 11000) return fail("Sorry, these dates are already booked");
        throw err;
    }

    req.flash("success", "Booking confirmed!");
    res.redirect("/bookings");
};

module.exports.index = async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id })
        .sort({ checkIn: 1 })
        .populate("listing", "title location")
        .lean();
    res.render("bookings/index.ejs", { bookings, today: today() });
};

module.exports.cancel = async (req, res) => {
    // user wali condition: doosre ki booking cancel nahi ho sakti
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking || booking.checkIn < today()) {
        req.flash("error", "This booking cannot be cancelled");
        return res.redirect("/bookings");
    }

    await BookedNight.deleteMany({ booking: booking._id });
    await booking.deleteOne();
    req.flash("success", "Booking cancelled");
    res.redirect("/bookings");
};