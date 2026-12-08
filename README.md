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

Endpoint: `GET /api/v1/doctors`
Cache: `node-cache`, TTL = 60 s, key = `doctors:all`
Cache was invalidated before each MISS by calling `PATCH /api/v1/doctors/:id` (which calls `cache.del('doctors:all')`).
Response times measured with a PowerShell `Stopwatch` on localhost; `X-Cache` header confirmed in every response.

| Request | X-Cache | Response Time |
|---------|---------|--------------|
| MISS 1  | MISS    | 37 ms        |
| MISS 2  | MISS    | 23 ms        |
| MISS 3  | MISS    | 20 ms        |
| **MISS avg** |    | **27 ms**    |
| HIT 1   | HIT     | 12 ms        |
| HIT 2   | HIT     |  8 ms        |
| HIT 3   | HIT     |  9 ms        |
| **HIT avg**  |    | **10 ms**    |

**Interpretation:** Cache HITs are ~2.7× faster than MISSes (10 ms vs 27 ms) because they skip the MongoDB network round-trip entirely and return the in-process JavaScript object directly. The difference becomes more significant under load or with a remote database.

---

## Task 5 – EventEmitter Async Evidence

After `POST /api/v1/appointments` saves a document it emits `appointment-booked`.
`reminderListener.js` handles the event asynchronously (2-second simulated SMS delay).

Console log extracted from a live server run:

```
[REMINDER] start  2026-12-08T09:03:51.935Z | Appt: MS1796720631934424 | Dr. Priya Sharma | 2026-12-31 @ 09:00
[POST] / 201 5ms                           ← API sends 201 response (5 ms after request)
                                           ← 2 seconds pass in the background
[REMINDER] done   2026-12-08T09:03:53.943Z | SMS sent for appointment MS1796720631934424
```

**Key observation:** The `requestLogger` line `[POST] / 201 5ms` appears **before**
`[REMINDER] done`, proving the API never waited for the reminder before responding.

---

## Task 5 – Scaling Analysis

**Problem:** MediSlot will run the backend as **3 instances** behind a load balancer.
Here is what breaks and what to do about it.

**node-cache (in-process memory)**
Each instance holds its own private cache. When a doctor toggles availability on
Instance A, only Instance A invalidates its cache key. Instances B and C continue
serving stale doctor data until their 60-second TTL expires. Fix: replace
`node-cache` with a shared **Redis** cache. All instances read from and write to the
same store, so a single `cache.del('doctors:all')` on any instance clears it for
everyone.

**In-process EventEmitter**
The `appointment-booked` event and its listener exist only inside the Node.js
process that handled the POST request. If that process restarts mid-reminder the
event is lost silently. Under load, two different instances cannot share events at
all. Fix: replace the EventEmitter with a persistent distributed message queue
such as **BullMQ** (backed by Redis) or **RabbitMQ**. Any instance can publish
a job and any worker instance can consume it; jobs survive restarts.

**Slot-clash check race condition**
Two patients booking the same slot on two different instances at the same
millisecond both execute `Appointment.findOne(...)` and find no clash, then both
write successfully — creating a double booking. The application-level check is not
atomic. Fix: rely on the **MongoDB unique compound index** `{ doctorId, date,
timeSlot }` as the final safety net. If two writes race, MongoDB allows exactly one
to succeed; the other gets a duplicate-key error (code 11000) which the error
handler maps to 409. This is the correct stateless solution — the database
enforces the constraint regardless of how many app instances exist.

**Stateless design principle:** A stateless service stores no request-specific
data in process memory. Moving the cache to Redis and events to a message queue
removes all shared in-process state, so the load balancer can route any request
to any instance safely and instances can be scaled up or replaced without data loss.
