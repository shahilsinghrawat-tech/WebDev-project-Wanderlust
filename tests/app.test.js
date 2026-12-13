const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Test mein asli Map API call nahi karni
jest.mock("@maptiler/client", () => ({
    config: {},
    geocoding: { forward: jest.fn() },
}));

let mongo, app, Listing, Review, User;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    // app load hone se PEHLE test database set karo
    process.env.ATLASDB_URL = mongo.getUri();
    process.env.SECRET = "test-secret";

    app = require("../app");
    Listing = require("../models/listing");
    Review = require("../models/review");
    User = require("../models/user");
    await mongoose.connect(process.env.ATLASDB_URL);
}, 120000);

afterEach(async () => {
    await Promise.all([Listing, Review, User].map((m) => m.deleteMany({})));
});

afterAll(async () => {
    await app.locals.store.close();
    await mongoose.disconnect();
    await mongo.stop();
});

const makeUser = (username) =>
    User.register(new User({ username, email: `${username}@test.com` }), "pass123");

const loginAs = async (username) => {
    const agent = request.agent(app); // agent cookie yaad rakhta hai
    await agent.post("/login").type("form").send({ username, password: "pass123" });
    return agent;
};

const makeListing = (owner) =>
    Listing.create({
        title: "Test Villa",
        description: "Nice place",
        location: "Goa",
        country: "India",
        price: 1000,
        category: "Rooms",
        owner: owner._id,
        image: { url: "https://example.com/upload/a.jpg", filename: "a" },
        geometry: { type: "Point", coordinates: [73.8, 15.4] },
    });

test("invalid listing id gives 404", async () => {
    await request(app).get("/listings/abc").expect(404);
});

test("search with special characters does not crash", async () => {
    await request(app).get("/listings?q=(").expect(200);
});

test("search finds listing by location", async () => {
    await makeListing(await makeUser("owner"));
    const res = await request(app).get("/listings?q=goa").expect(200);
    expect(res.text).toContain("Test Villa");
});

test("logged-out user is sent to login", async () => {
    const res = await request(app).get("/listings/new").expect(302);
    expect(res.headers.location).toBe("/login");
});

test("non-owner cannot delete a listing", async () => {
    const listing = await makeListing(await makeUser("owner"));
    await makeUser("stranger");
    const agent = await loginAs("stranger");

    await agent.delete(`/listings/${listing._id}`).expect(302);
    expect(await Listing.findById(listing._id)).not.toBeNull();
});

test("logged-in user can add a review", async () => {
    const listing = await makeListing(await makeUser("owner"));
    await makeUser("guest");
    const agent = await loginAs("guest");

    await agent
        .post(`/listings/${listing._id}/reviews`)
        .type("form")
        .send({ review: { rating: 5, comment: "Great stay" } })
        .expect(302);

    expect(await Review.countDocuments()).toBe(1);
});

test("listings are paginated, 12 per page", async () => {
    const owner = await makeUser("owner");
    await Promise.all(Array.from({ length: 13 }, () => makeListing(owner)));
    const count = (res) => res.text.split('class="listing-link"').length - 1;

    const first = await request(app).get("/listings").expect(200);
    const second = await request(app).get("/listings?page=2").expect(200);

    expect(count(first)).toBe(12);
    expect(count(second)).toBe(1);
});

test("bad page number falls back to page 1", async () => {
    await makeListing(await makeUser("owner"));
    const res = await request(app).get("/listings?page=-5").expect(200);
    expect(res.text).toContain("Test Villa");
});

test("owner cannot review own listing", async () => {
    const listing = await makeListing(await makeUser("owner"));
    const agent = await loginAs("owner");

    await agent
        .post(`/listings/${listing._id}/reviews`)
        .type("form")
        .send({ review: { rating: 5, comment: "My place is great" } })
        .expect(302);

    expect(await Review.countDocuments()).toBe(0);
});