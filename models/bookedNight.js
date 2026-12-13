const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const bookedNightSchema = new Schema({
    listing: { type: Schema.Types.ObjectId, ref: "Listing", required: true },
    booking: { type: Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    date: { type: String, required: true },
});

// Ek listing ki ek raat sirf ek baar book ho sakti hai
bookedNightSchema.index({ listing: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("BookedNight", bookedNightSchema);