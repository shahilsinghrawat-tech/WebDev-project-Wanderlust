const DAY = 24 * 60 * 60 * 1000;

// Aaj ki date India ke time se, "YYYY-MM-DD"
const today = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// "2027-02-30" jaisi galat date ko reject karta hai
const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// check-in se check-out se pehle tak ki har raat
const nightsBetween = (checkIn, checkOut) => {
    const nights = [];
    const end = Date.parse(`${checkOut}T00:00:00Z`);
    for (let t = Date.parse(`${checkIn}T00:00:00Z`); t < end; t += DAY) {
        nights.push(new Date(t).toISOString().slice(0, 10));
    }
    return nights;
};

module.exports = { today, isValidDate, nightsBetween };