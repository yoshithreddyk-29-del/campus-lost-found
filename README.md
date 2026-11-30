# Campus Lost & Found Portal

**Course:** Web Technology and Internet Programming – Sai University (B.Tech CS, 2026–27)
**Author:** _<your name, roll number>_
**Live URL:** _<add after deployment>_

A full-stack, database-driven web app where students can report lost/found items, search listings, submit claims and track recovery requests.

## Tech stack
| Layer | Tools |
|---|---|
| Frontend | HTML5, CSS3 (responsive, dark-mode aware), JavaScript ES6+ modules, Fetch API, async/await |
| Backend | Node.js, Express.js (REST API, middleware) |
| Database | MongoDB (Mongoose ODM) |
| Auth & security | JWT, bcrypt password hashing, role-based authorization, Helmet (CSP), rate limiting, input validation, XSS-safe rendering, upload type/size limits |
| Testing | Postman (23 requests with automated tests) |

## Features (mapped to the assignment)
1. **Home page** – recent items, keyword search, filters, pagination.
2. **Authentication** – register, login, logout, protected routes (client + server).
3. **Reports** – lost/found form: name, category, description, location, date, optional image.
4. **Search & filters** – keyword, category, location, listing type.
5. **Claims** – submit, approve/reject (item owner or admin); approving marks item `claimed` and auto-rejects other pending claims.
6. **User dashboard** – my listings (edit/close/reopen/delete), claims I made (withdraw), claims on my items (review).
7. **Admin dashboard** – statistics, bar charts, manage all listings/claims/users, change item status.
8. **Custom features** – **duplicate-item alerts** (warns about similar open listings while reporting, and flags possible matches between lost & found), **date sorting**, and **dashboard charts**.

## Run locally
Prerequisites: Node.js 18+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
npm install
cp .env.example .env      # then edit MONGODB_URI and JWT_SECRET
npm run seed              # 12 sample items, 4 users, 2 claims
npm start                 # http://localhost:3000
```

Demo accounts created by the seed:

| Role | Email | Password |
|---|---|---|
| Admin | admin@sai.edu | Admin@123 |
| Student | rahul@sai.edu | Student@123 |
| Student | priya@sai.edu | Student@123 |

## REST API
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Create account |
| POST | /api/auth/login | public | Login, returns JWT |
| GET | /api/auth/me | user | Current user |
| POST | /api/auth/logout | user | Logout (client discards token) |
| GET | /api/items?search&category&location&type&sort&page | public | Search/filter/sort items |
| GET | /api/items/meta | public | Categories |
| GET | /api/items/mine | user | My listings |
| GET | /api/items/duplicates?title&category&type | user | Duplicate-item alert |
| GET | /api/items/:id | public | Item details |
| POST | /api/items | user | Create item (multipart) |
| PUT | /api/items/:id | owner/admin | Update item |
| DELETE | /api/items/:id | owner/admin | Delete item |
| GET | /api/items/:id/claims | owner/admin | Claims on an item |
| POST | /api/claims | user | Submit claim |
| GET | /api/claims/mine · /received | user | My claims / claims on my items |
| PATCH | /api/claims/:id/status | owner/admin | Approve / reject |
| DELETE | /api/claims/:id | claimant | Withdraw claim |
| GET | /api/admin/stats · items · claims · users | admin | Admin data |
| PATCH | /api/admin/items/:id/status | admin | Change item status |

## Postman testing
1. Start the server and run `npm run seed` (the admin test needs the seeded admin account).
2. Import `postman/Campus_Lost_Found.postman_collection.json`.
3. Set the collection variable `baseUrl` (local or deployed URL).
4. Open **Collection Runner → Run**. All 23 test cases run in order and assert status codes/bodies.
5. Take a screenshot of the results for the report, or export the run results (JSON) as evidence.

Covers: successful requests, invalid input, item retrieval, search, update, claim submission, duplicate claim, forbidden actions and unauthorized access.

## Deployment (Render + MongoDB Atlas)
1. Create a free cluster on MongoDB Atlas, add a database user, allow network access `0.0.0.0/0`, copy the connection string.
2. Push this repo to GitHub.
3. On Render: **New → Web Service** → connect the repo.
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `MONGODB_URI`, `JWT_SECRET` (long random string), `JWT_EXPIRES_IN=7d`
4. After the first deploy, run the seed once against Atlas (locally: set `MONGODB_URI` to the Atlas string, then `npm run seed`).
5. Note: on free hosting the disk is ephemeral, so uploaded images disappear on redeploy/restart (item data stays in MongoDB). Mention this in the report, or use a cloud image store if required.

## Project structure
```
server.js            Express app, security middleware, routes
config/db.js         MongoDB connection
models/              User, Item, Claim (Mongoose schemas + validation)
middleware/          auth (JWT/roles), upload (multer), error handler
routes/              auth, items, claims, admin
public/              HTML pages, css/style.css, js/ (ES modules)
postman/             Postman collection
seed.js              Sample data (12 items)
```

## AI-use disclosure
_Edit this section to match what you actually did, e.g.: "An AI assistant (Claude) was used to generate the initial project scaffold; I reviewed, tested and understood the code, and modified …"_
