# Hostel & PG Finder

Hostel & PG Finder is a MERN platform for finding and managing student hostels and paying guest accommodation. The repository contains a React single page application, an Express REST API, MongoDB models, reusable domain helpers, and role based dashboards.

## Technology

- **Frontend:** React 18, Vite, Tailwind CSS, Axios, React Router, Leaflet and OpenStreetMap tiles
- **Backend:** Node.js 20+, Express 4, Mongoose, JWT authentication
- **Tests:** Node.js built in `node:test` and Supertest
- **Database:** MongoDB (local or Atlas)

## Architecture and folders

The browser client calls the `/api` REST endpoints exposed by the server. Mongoose models persist users, properties, bookings, and reviews. Controllers and services implement the API behavior; middleware handles authentication, validation, sanitization, rate limits, and errors.

```text
client/
  public/                  Static assets
  src/components/          Shared UI, map picker, booking, review, and admin components
  src/context/             Authentication context
  src/hooks/               React hooks
  src/layouts/              Shared page layout
  src/pages/                Discovery, login, profile, booking, and property pages
  src/pages/dashboards/     Student, owner, and admin dashboards
  src/services/             Axios API services
  src/utils/                Frontend constants
server/
  scripts/                  Demo data seed script
  src/config/               Database connection
  src/controllers/           HTTP request handlers, including student and owner operations
  src/middleware/            Auth, validation, security, and error handling
  src/models/                User, Property, Booking, Review, and resident operation records
  src/routes/                REST API route groups, including /api/operations
  src/services/              Booking, review, upload, and admin services
  src/utils/                 Reusable domain and validation helpers
  tests/                     Unit and route integration tests
docs/                        Architecture and developer notes
.github/workflows/ci.yml     GitHub Actions test and build workflow
```

## Features by role

The student and owner dashboards connect to role protected `/api/operations/*` routes backed by MongoDB operation records. Properties use the dedicated property model and API. The product scope below groups the actions available in each dashboard.

### Public discovery

- Browse and filter PG listings; compare properties and maintain a shortlist.
- Select listing coordinates with a Leaflet map pin picker and view nearby landmarks.
- Review weekly food menus and property details.

### Student resident dashboard

- View leases, itemized rent invoices, utility bill splits, and mess attendance.
- Book laundry slots and manage Wi-Fi quota and device MAC registration.
- Manage parking and appliance add-ons, gate parcels, outpass requests, and emergency SOS.

### PG owner and warden operations dashboard

- Manage listings, rooms, and menus; review room transfer requests with prorated rent deltas.
- Track gate parcels, approve outpasses, and record night roll-call.
- Complete move-in and move-out handover inspections and calculate security deposit settlements.
- Export operational records to CSV.

### Admin verification and moderation dashboard

- Review property verification submissions and approve or reject listings.
- Audit listing completeness scores and moderate reviews and ratings.

## Local setup

### Requirements

- Node.js 20 or later and npm
- MongoDB running locally, or a MongoDB Atlas connection string

### Install

```bash
git clone https://github.com/purush777196/Hostel-and-PG-finder.git
cd Hostel-and-PG-finder
npm run install:all
```

The monorepo has separate lockfiles for the root tools, server, and client. `install:all` installs each package directory.

### Configure environment

Copy the templates, then set a private JWT secret before using authentication:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` includes:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hostel_pg_finder
JWT_SECRET=replace_with_strong_jwt_secret
CLIENT_URL=http://localhost:5173
```

Set `JWT_EXPIRES_IN` in production (the included value is `7d`); the auth controller uses the same default in development. Cloudinary variables are optional and only needed for image uploads. `MONGODB_URI` remains accepted as a legacy alias for `MONGO_URI`.

`client/.env` includes:

```env
VITE_API_URL=http://localhost:5000
```

The client adds `/api` automatically. The legacy `VITE_API_BASE_URL` setting remains supported.

### Seed demo accounts and start the app

With MongoDB available, seed the three demo users and start both development servers:

```bash
npm run seed:demo
npm run dev
```

The client runs at [http://localhost:5173](http://localhost:5173) and the API at [http://localhost:5000](http://localhost:5000). You can also start them separately with `npm run client` and `npm run server`.

The `/login` page has one click Student, Owner, and Admin demo buttons. The demo accounts are `student.demo@pgfinder.local`, `owner.demo@pgfinder.local`, and `admin.demo@pgfinder.local`; their shared seeded password is `DemoPass123!`. The demo-login endpoint can also create an account on demand. Do not use these demo credentials in a production environment.

## REST API reference

All routes are mounted under `/api`. Protected routes require a bearer JWT unless indicated otherwise.

| Route group | Selected endpoints | Purpose |
| --- | --- | --- |
| `/api/auth` | `POST /register`, `POST /login`, `POST /demo-login`, `GET /me`, `PUT /profile`, `POST /logout` | Account registration, sign in, demo access, and profile/session operations |
| `/api/properties` | `GET /:id`, `POST /`, `GET /my-listings`, `GET /analytics`, `PUT /:id`, `PATCH /:id/status`, `PATCH /:id/beds`, verification document routes | Property detail lookup and owner listing management; collection search is not currently exposed |
| `/api/bookings` | `POST /`, `GET /my`, `GET /owner`, `PATCH /:id/status` | Booking and visit requests and status changes |
| `/api/reviews` | `GET /:propertyId`, `POST /:propertyId`, `PATCH /:reviewId`, `DELETE /:reviewId` | Property reviews and moderation actions |
| `/api/admin` | `GET /dashboard`, `GET /properties/pending`, `PATCH /properties/:id/approve`, `PATCH /properties/:id/reject` | Admin dashboard and property verification |
| `/api/operations` | Student resident operations plus owner/warden leases, invoices, room transfers, parcels, outpasses, inspections, move-out, maintenance, housekeeping, SOS, announcements, parking, and CSV export routes | Student and owner operations, scoped to the authenticated account |
| `/api/health` | `GET /` | Service health check |

## Tests and production build

Run from the repository root:

```bash
npm test
npm run build
```

`npm test` runs the server's Node.js unit and Supertest route integration suites. `npm run build` creates the optimized frontend bundle in `client/dist/`. GitHub Actions runs both checks on pushes and pull requests targeting `main`.

## Documentation

- [Architecture notes](docs/architecture.md)
- [Development setup](docs/development-setup.md)

## License

This project is licensed under the ISC License.
