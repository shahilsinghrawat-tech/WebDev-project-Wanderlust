const Listing = require("../../models/listing");
const ExpressError = require("../../utils/ExpressError");
const buildListingQuery = require("../../utils/buildListingQuery");

const MAX_LIMIT = 50;

// "abc", "0", "-5" jaise input par 400
const positiveInt = (value, fallback, name) => {
    if (value === undefined) return fallback;
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 1) {
        throw new ExpressError(400, `${name} must be a positive integer`);
    }
    return number;
};

module.exports.index = async (req, res) => {
    const page = positiveInt(req.query.page, 1, "page");
    const limit = Math.min(positiveInt(req.query.limit, 12, "limit"), MAX_LIMIT);
    const query = buildListingQuery(req.query);

    const [data, total] = await Promise.all([
        Listing.find(query)
            .select("title price location country category image.url")
            .sort({ _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        Listing.countDocuments(query),
    ]);

    res.json({
        data,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
};

module.exports.show = async (req, res) => {
    const listing = await Listing.findById(req.params.id)
        .select("-__v -image.filename")
        .populate("owner", "username -_id")       // sirf username
        .populate({
            path: "reviews",
            select: "rating comment createdAt author -_id",
            populate: { path: "author", select: "username -_id" },
        })
        .lean();

    if (!listing) throw new ExpressError(404, "Listing not found");
    res.json({ data: listing });
};