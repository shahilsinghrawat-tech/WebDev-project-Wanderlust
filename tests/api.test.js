const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("@maptiler/client", () => ({ config: {}, geocoding: { forward: jest.fn() } }));

let mongo, app, Listing;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    process.env.ATLASDB_URL = mongo.getUri();
    process.env.SECRET = "test-secret";
    app = require("../app");
    Listing = require("../models/listing");
    await mongoose.connect(process.env.ATLASDB_URL);
}, 120000);

afterEach(() => Listing.deleteMany({}));

afterAll(async () => {
    await app.locals.store.close();
    await mongoose.disconnect();
    await mongo.stop();
});

const makeListing = () =>
    Listing.create({
        title: "Test Villa",
        location: "Goa",
        country: "India",
        price: 1000,
        category: "Rooms",
        geometry: { type: "Point", coordinates: [73.8, 15.4] },
    });

test("list returns data and pagination info", async () => {
    await Promise.all([makeListing(), makeListing(), makeListing()]);
    const res = await request(app).get("/api/listings?limit=2").expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
});

test("limit is capped at 50", async () => {
    const res = await request(app).get("/api/listings?limit=100000").expect(200);
    expect(res.body.pagination.limit).toBe(50);
});

test("bad page gives 400 JSON", async () => {
    const res = await request(app).get("/api/listings?page=abc").expect(400);
    expect(res.body.error).toBe("page must be a positive integer");
});

test("single listing is returned", async () => {
    const listing = await makeListing();
    const res = await request(app).get(`/api/listings/${listing._id}`).expect(200);
    expect(res.body.data.title).toBe("Test Villa");
});

test("invalid and missing ids give 404 JSON", async () => {
    await request(app).get("/api/listings/abc").expect(404).expect("Content-Type", /json/);
    await request(app).get(`/api/listings/${new mongoose.Types.ObjectId()}`).expect(404);
});