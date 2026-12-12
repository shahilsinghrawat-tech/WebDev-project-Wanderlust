const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

(async () => {
    const mongo = await MongoMemoryServer.create();
    process.env.ATLASDB_URL = mongo.getUri(); // app load hone se pehle
    process.env.SECRET = "loadtest-secret";

    const app = require("../app");
    const Listing = require("../models/listing");
    await mongoose.connect(process.env.ATLASDB_URL);

    const listings = Array.from({ length: 100 }, (_, i) => ({
        title: `Villa ${i}`,
        description: "Load test listing",
        location: "Goa",
        country: "India",
        price: 1000 + i,
        category: "Rooms",
        image: { url: "https://example.com/upload/a.jpg", filename: "a" },
        geometry: { type: "Point", coordinates: [73.8, 15.4] },
    }));
    await Listing.insertMany(listings);

    app.listen(8080, () => console.log("Load test server ready on 8080"));
})();