const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookingSchema = new Schema({
    listing: { type: Schema.Types.ObjectId, ref: "Listing", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    checkIn: { type: String, required: true }, // "YYYY-MM-DD"
    checkOut: { type: String, required: true },
    nights: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model("Booking", bookingSchema);