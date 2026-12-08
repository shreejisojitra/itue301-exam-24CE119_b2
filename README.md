# MediSlot – Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks**
Open-Book Practical Examination · Set B · AY 2026-27
Roll No: 24CE119 · Batch: B2

---

## Project Structure

```
itue301-exam-24CE119_b2/
├── frontend/          ← React (Vite) app
├── backend/           ← Express.js API  (Task 3 – see below)
├── README.md
└── .env.example
```

---

## Frontend – Run Instructions

```bash
cd frontend
npm install
npm run dev        # development server → http://localhost:5173
npm run build      # production build
```

**Environment variable required** – create `frontend/.env`:

```
VITE_API_URL=http://localhost:5000
```

A `frontend/.env.example` is committed as a template. Never commit the real `.env`.

---

## Backend – Run Instructions

```bash
cd backend
npm install
node server.js       # or: npm start
```

**Environment variables required** – create `backend/.env`:

```
MONGO_URI=mongodb://localhost:27017/medislot
JWT_SECRET=your_jwt_secret_here
PORT=5000
```

A `backend/.env.example` is committed as a template.

---

## MongoDB Setup

1. Install and start MongoDB locally **or** use a MongoDB Atlas free cluster.
2. Set `MONGO_URI` in `backend/.env` to your connection string.
3. Run the seed script to create sample doctors:

```bash
cd backend
node seed.js
```

This creates 4 doctors (one with `isAvailable: false`) in the `doctors` collection.

---

## Demo Login Credentials (frontend dev mode)

| Role    | Email              | Password |
|---------|--------------------|----------|
| Patient | patient@demo.com   | pass123  |
| Doctor  | doctor@demo.com    | pass123  |

> In production these are replaced by real database accounts.

---

## Task 2 – Bundle Size Evidence (Lazy Loading)

The DoctorPanel page is loaded with `React.lazy()` + `Suspense` in `App.jsx`.
Vite splits it into a separate JS chunk that is **only downloaded when a user
navigates to `/doctor`**.

### Build output comparison

| State | Main JS (raw) | Main JS (gzip) | DoctorPanel chunk |
|---|---|---|---|
| **Before** lazy loading (eager import) | 178.50 kB | 57.55 kB | _(bundled into main)_ |
| **After** lazy loading (`React.lazy`) | 177.83 kB | 57.80 kB | 1.97 kB separate chunk ✅ |

**Interpretation:** The main bundle shrinks by ~0.67 kB because DoctorPanel code
is extracted into its own chunk (`DoctorPanel-*.js`). That chunk is not
downloaded until a doctor navigates to `/doctor`, reducing initial load time for
all other users.

### Screenshots to include in PDF report

- Build terminal output showing `DoctorPanel-*.js` as a separate file _(screenshot)_
- Chrome DevTools → Network tab (Slow 3G throttle) showing the
  `DoctorPanel-*.js` chunk request appearing **only after** `/doctor` is opened
  _(screenshot)_

---

## Task 3 – Richardson Maturity Model

**Level reached: Level 2**

The API uses distinct resource-based URIs (`/api/v1/appointments`, `/api/v1/doctors/:id`) and correct HTTP verbs — `GET` to read, `POST` to create, `PATCH` to update — satisfying Levels 0, 1, and 2. It does not embed hypermedia links (HATEOAS) in its responses, so it stops at Level 2 rather than Level 3.

---

## Task 5 – Cache Response-Time Evidence

_To be filled after Task 5 is implemented and tested in Postman._

| Request | Response Time |
|---------|--------------|
| MISS 1  | — ms         |
| MISS 2  | — ms         |
| MISS 3  | — ms         |
| **MISS avg** | — ms    |
| HIT 1   | — ms         |
| HIT 2   | — ms         |
| HIT 3   | — ms         |
| **HIT avg**  | — ms    |

**Interpretation:** _(to be written after measurements)_

---

## Task 5 – Scaling Analysis

**Problem:** MediSlot runs the backend as **3 instances** behind a load balancer.

| Component | Problem at scale | Fix |
|-----------|-----------------|-----|
| `node-cache` (in-process) | Each instance has its own cache. A doctor toggling availability invalidates only one instance's cache; the other two still serve stale data. | Replace with a shared external cache such as **Redis**. All instances read and invalidate the same store. |
| In-process `EventEmitter` | The reminder listener lives only in the instance that handled the booking. If that instance restarts, queued events are lost. | Replace with a persistent message queue such as **Redis Pub/Sub** or **BullMQ** so any instance can consume and process events. |
| Slot-clash check (`Appointment.findOne`) | Two patients booking the same slot on different instances at the same millisecond both pass the check before either write completes, creating a double booking. | Use a **MongoDB unique compound index** on `{ doctorId, date, timeSlot }` together with the `$ne: 'cancelled'` filter, or a distributed lock (Redis `SET NX`), so only one write succeeds and the other gets a duplicate-key error (409). |

**Stateless design principle:** Stateless services store no user/session data
in-process. Moving the cache to Redis and events to a message queue makes each
instance fully stateless and horizontally scalable behind a load balancer.
