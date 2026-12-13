# Event Ticket Booking System

A full-stack MERN application for discovering events, searching and filtering listings, booking tickets, and managing bookings. Administrators can create, update, delete events, and add capacity.

## Technology
- **Frontend:** React 18, Vite, React Router, Axios, Tailwind CSS
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB (persistent database; an in-memory database is not used by the application)
- **Authentication:** bcrypt password hashing, JWT bearer tokens, role-based authorization
- **Testing:** Jest, Supertest, mongodb-memory-server for isolated automated tests only

## Features
- Register and log in; JWT-protected APIs.
- Admin/user roles. The first admin is provisioned only when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured; do not expose these credentials.
- Upcoming event list and filters for name, venue, category, date range, and price range.
- Admin event CRUD and add-seats endpoint.
- Ticket booking validates positive whole-number counts, event start time, and available capacity.
- Atomic MongoDB conditional seat decrement prevents concurrent overbooking.
- Booking stores user, event, ticket count, price snapshot, total, booking timestamp, and status.
- Owners may cancel before event start; cancellation is idempotency-protected and restores seats exactly once.
- Responsive React SPA with auth, event discovery, booking history, and admin forms.

## Prerequisites
- Node.js 20 or newer and npm
- MongoDB 6+ running locally or a MongoDB Atlas connection string

## Configuration
Create `server/.env` (never commit real secrets):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/event_ticket_booking
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-this-before-running
```
The admin account is created at server startup only when both admin variables are present and the email does not already exist; an existing account is promoted to admin without resetting its password. Use a unique strong password and remove these variables after provisioning if desired.

Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

## Run locally
1. Start MongoDB.
2. Backend:
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Edit .env and set a strong JWT_SECRET and MongoDB URI
   npm run dev
   ```
3. Frontend (another terminal):
   ```bash
   cd client
   npm install
   cp .env.example .env
   npm run dev
   ```
4. Open http://localhost:5173. Register a user or sign in with the configured admin account.

## API
All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/events` | Public | List upcoming events |
| GET | `/events/search` | Public | Search/filter upcoming events |
| POST | `/events` | Admin | Create event |
| PUT | `/events/:id` | Admin | Update event |
| DELETE | `/events/:id` | Admin | Delete event (only if no confirmed bookings) |
| POST | `/events/:id/book` | User | Book tickets: `{ "tickets": 2 }` |
| POST | `/events/:id/add-seats` | Admin | Increase capacity: `{ "seats": 50 }` |
| GET | `/bookings/me` | User | Current user's bookings |
| POST | `/bookings/:id/cancel` | Owner | Cancel before event starts |

Event fields: `eventCode` (unique), `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`. All monetary values are non-negative numbers. Event codes are normalized to uppercase.

## Tests and test report
Run backend tests:
```bash
cd server
npm install
npm test
npm run test:coverage
```
Tests use a disposable MongoDB memory server only as a test fixture; the running application always connects to the configured persistent MongoDB database. The repository's `TEST_REPORT.md` records the test commands and must be updated with the actual output from your environment. No test execution is claimed by this initial source publication.

## Screenshots
Add genuine screenshots of the running application to `docs/screenshots/` before submission. The folder README lists the expected views. Screenshots are intentionally not fabricated.

## TDD and commit history
The commit sequence is organized to show test-first work, implementation, and refactoring. Review `server/tests/` and the commit history for the progression. Keep future changes in small, descriptive commits.

## My AI Usage
- **Tool:** ChatGPT (OpenAI).
- **How it was used:** Helped interpret the supplied Incubyte assessment, plan the MERN architecture, scaffold implementation and test cases, review business rules, and prepare documentation.
- **Human responsibility:** The repository owner must run the application and tests, inspect and understand the implementation, correct any issues found, add genuine screenshots, and be ready to explain every design decision in an interview.
- **Reflection:** AI assistance accelerated initial planning and boilerplate creation. It does not replace verification: database configuration, runtime behavior, test results, security settings, and final deliverables must be checked locally.

## AI chat history requirement
The assessment requires the complete, unedited AI conversation history for every session used on this assessment under `prompts/` (or public share links). ChatGPT's complete export is not available to this GitHub integration, so do not treat a summary or this README as a substitute. Export the relevant ChatGPT conversation(s) and place the original export files in `prompts/`. Redact secrets and personal information as permitted by the assessment. Do not submit edited or summarized transcripts.

## Before submission checklist
- [ ] Configure a persistent MongoDB instance and strong secrets.
- [ ] Run backend and frontend; verify all workflows manually.
- [ ] Run tests and replace the pending test report with actual output.
- [ ] Add real screenshots in `docs/screenshots/`.
- [ ] Add the complete, unedited AI chat export(s) in `prompts/`.
- [ ] Review the code and be prepared to discuss it.
- [ ] Deploy if desired and document the live URL.
