const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("@maptiler/client", () => ({ config: {}, geocoding: { forward: jest.fn() } }));

let mongo, app, Listing, User, Booking, BookedNight;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    process.env.ATLASDB_URL = mongo.getUri();
    process.env.SECRET = "test-secret";
    app = require("../app");
    Listing = require("../models/listing");
    User = require("../models/user");
    Booking = require("../models/booking");
    BookedNight = require("../models/bookedNight");
    await mongoose.connect(process.env.ATLASDB_URL);
}, 120000);

afterEach(async () => {
    await Promise.all([Listing, User, Booking, BookedNight].map((m) => m.deleteMany({})));
});

afterAll(async () => {
    await app.locals.store.close();
    await mongoose.disconnect();
    await mongo.stop();
});

// aaj se n din baad ki date
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const loginAs = async (username) => {
    await User.register(new User({ username, email: `${username}@test.com` }), "pass123");
    const agent = request.agent(app);
    await agent.post("/login").type("form").send({ username, password: "pass123" });
    return agent;
};

const makeListing = () =>
    Listing.create({
        title: "Test Villa",
        description: "Nice place",
        location: "Goa",
        country: "India",
        price: 1000,
        image: { url: "https://example.com/upload/a.jpg", filename: "a" },
        owner: new mongoose.Types.ObjectId(),
        geometry: { type: "Point", coordinates: [73.8, 15.4] },
    });

const book = (agent, listing, from, to) =>
    agent
        .post(`/listings/${listing._id}/bookings`)
        .type("form")
        .send({ booking: { checkIn: inDays(from), checkOut: inDays(to) } });

test("booking saves nights and total price", async () => {
    const listing = await makeListing();
    const agent = await loginAs("guest");
    await book(agent, listing, 10, 13).expect("Location", "/bookings");

    const booking = await Booking.findOne();
    expect(booking.nights).toBe(3);
    expect(booking.totalPrice).toBe(3000);
    const page = await agent.get("/bookings").expect(200);
    expect(page.text).toContain("Test Villa");
});

test("two users booking the same dates at once: only one wins", async () => {
    const listing = await makeListing();
    const [a, b] = [await loginAs("first"), await loginAs("second")];

    await Promise.all([book(a, listing, 10, 13), book(b, listing, 10, 13)]);

    expect(await Booking.countDocuments()).toBe(1);
    expect(await BookedNight.countDocuments()).toBe(3);
});

test("overlapping dates are rejected, check-out day is free", async () => {
    const listing = await makeListing();
    const agent = await loginAs("guest");
    await book(agent, listing, 10, 13);
    await book(agent, listing, 8, 11); // overlap
    expect(await BookedNight.countDocuments()).toBe(3);

    await book(agent, listing, 13, 15); // pichli booking ke check-out din se
    expect(await Booking.countDocuments()).toBe(2);
});

test("past and reversed dates are rejected", async () => {
    const listing = await makeListing();
    const agent = await loginAs("guest");
    await book(agent, listing, -3, 2);
    await book(agent, listing, 10, 10);
    expect(await Booking.countDocuments()).toBe(0);
});

test("only the guest can cancel, and dates become free", async () => {
    const listing = await makeListing();
    const guest = await loginAs("guest");
    const stranger = await loginAs("stranger");
    await book(guest, listing, 10, 12);
    const { _id } = await Booking.findOne();

    await stranger.delete(`/bookings/${_id}`);
    expect(await Booking.countDocuments()).toBe(1);

    await guest.delete(`/bookings/${_id}`);
    expect(await Booking.countDocuments()).toBe(0);
    expect(await BookedNight.countDocuments()).toBe(0);
});

test("listing page shows the booking form", async () => {
    const listing = await makeListing();
    const host = await User.create({ username: "host", email: "h@test.com" });
    await listing.updateOne({ owner: host._id });
    const agent = await loginAs("guest");
    const res = await agent.get(`/listings/${listing._id}`).expect(200);
    expect(res.text).toContain("Book now");
});