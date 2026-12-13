# Wanderlust: Travel Listing and Booking Platform

**Live demo:** https://webdev-project-wanderlust.onrender.com

## Features
- Listings with image upload, maps, search, category filters and pagination
- Booking with date validation, cancellation and no double-booking
- Reviews, session authentication and owner-only access control
- Read-only JSON API

## Tech stack
Node.js, Express, MongoDB, Mongoose, EJS, Bootstrap, Passport.js,
Cloudinary, MapTiler, Jest, Supertest, GitHub Actions

## How double-booking is prevented
Each booked night is stored as its own record with a unique index on
`(listing, date)`. If two users book the same night at once, the database
accepts only one.

## API
| Endpoint | Description |
|---|---|
| `GET /api/listings?page=1&limit=12&q=goa&category=Rooms` | Paginated list |
| `GET /api/listings/:id` | Single listing with reviews |

## Performance
Local test, 100 listings, autocannon with 50 connections, `/listings`:

| | Before pagination | After |
|---|---|---|
| Requests/sec | 37.5 | 48.8 |
| Response size | ~103 KB | ~22 KB |

## Run locally
```bash
npm install
node app.js      # http://localhost:8080
npm test
```
`.env` needs: `ATLASDB_URL`, `SECRET`, `CLOUD_NAME`, `CLOUD_API_KEY`,
`CLOUD_API_SECRET`, `MAP_TOKEN`