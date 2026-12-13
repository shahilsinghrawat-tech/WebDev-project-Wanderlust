const escapeRegex = require("./escapeRegex");

module.exports = ({ category, q }) => {
    if (q) {
        const safe = escapeRegex(String(q));
        return {
            $or: ["location", "country", "title"].map((field) => ({
                [field]: { $regex: safe, $options: "i" },
            })),
        };
    }
    return category ? { category: String(category) } : {};
};