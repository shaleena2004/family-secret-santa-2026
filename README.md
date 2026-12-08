# Family Secret Santa 2026

A private, production-ready Christmas Secret Santa web application built for a Sri Lankan family of ~32 participants (adults and young children), powered by **React + Vite + Tailwind CSS**, **Node.js + Express.js**, and **MongoDB Atlas (Mongoose)**.

---

## Key Features & Security Architecture

- **Invite-Only Authentication**: No public registration or guest access. Family members log in using organizer-assigned usernames (e.g., `amma01`, `putha01`) and passwords.
- **Secure Password & JWT Auth**:
  - Passwords hashed with **bcrypt** (`passwordHash` excluded from queries by default).
  - Stateless **JWT** access tokens with server-side logout revocation (`RevokedToken` TTL collection) and `tokenVersion` invalidation on password resets.
  - **Helmet**, **CORS**, **Zod** request validation, and **express-rate-limit** protection.
- **Parents & Children Sharing One Device**: Every adult and child has an individual account; members can easily log out and switch accounts on the same phone.
- **Zero-Knowledge Organizer Privacy**:
  - No admin endpoint exists to view assignments or query recipient names.
  - Not even the administrator/organizer can view who received whom.
  - The organizer participates in the draw just like every other family member.
- **Cryptographically Secure Draw**:
  - Uses Node.js `crypto.randomInt` CSPRNG Fisher-Yates derangement inside an atomic **MongoDB transaction**.
  - Enforces unique indexes on `(eventId, giverId)` and `(eventId, recipientId)` plus self-assignment validation.
  - Guarantees no self-gifts, exact 1-to-1 bijection across adults, children, and the organizer, and one-time execution.
- **One-Time Assignment Reveal**:
  - `POST /api/member/reveal` derives `giverId` strictly from the verified JWT session, atomically sets `hasRevealed` and `revealedAt` inside a MongoDB transaction, and returns only that member's assigned recipient once.
  - After the first reveal, refreshing or logging back in keeps the recipient name hidden.

---

## Project Structure

```text
family-secret-santa-2026/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── controllers/     # Express route controllers
│   │   ├── middleware/      # JWT auth, admin RBAC, Zod validation, rate limits, errors
│   │   ├── models/          # Mongoose schemas (User, Event, Assignment, RevokedToken)
│   │   ├── routes/          # REST API route definitions
│   │   ├── services/        # Business logic & MongoDB transactions
│   │   ├── utils/           # CSPRNG derangement, serializers, Zod schemas, errors
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entrypoint
│   ├── tests/               # Backend unit & MongoDB replica-set integration tests
│   ├── .env.example
│   └── package.json
├── src/                     # React + Vite + Tailwind frontend
├── tests/                   # Frontend & security policy tests
├── .env.example
├── package.json
└── vercel.json
```

---

## 1. Set Up MongoDB Atlas

MongoDB transactions require a **replica set** (every MongoDB Atlas cluster — including the free **M0** tier — is a replica set out of the box).

1. Sign in at [cloud.mongodb.com](https://cloud.mongodb.com) and create a new project (e.g., `family-secret-santa-2026`).
2. Click **Build a Database**, choose the free **M0** shared cluster, select a nearby region (e.g., **Singapore `ap-southeast-1`** or **Mumbai `ap-south-1`**), and create the cluster.
3. Under **Security → Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
4. Under **Security → Network Access**:
   - For local development, click **Add Current IP Address**.
   - For cloud backend hosting (Render/Railway/Fly), allow your backend egress IPs (or `0.0.0.0/0` if your host uses dynamic IPs, paired with a strong database password).
5. Click **Database → Connect → Drivers (Node.js)** and copy the `mongodb+srv://...` connection string. Append the database name before `?`, e.g.:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/family_secret_santa_2026?retryWrites=true&w=majority`

---

## 2. Install Dependencies

Install both frontend and backend dependencies:

```bash
npm install
npm --prefix backend install
```

---

## 3. Configure Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Fill in `backend/.env`:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/family_secret_santa_2026?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-random-64-character-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_BOOTSTRAP_SECRET=replace-with-a-strong-random-bootstrap-secret
PORT=5001
NODE_ENV=development
```

> **Tip:** Generate strong random secrets with:
> `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Frontend (`.env`)

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:5001
```

> **Security Warning:** Never place `MONGODB_URI`, `JWT_SECRET`, or `ADMIN_BOOTSTRAP_SECRET` in the root `.env` or anywhere with a `VITE_` prefix.

---

## 4. Run Locally

Start the Express backend and Vite frontend in two terminals:

Terminal 1 (Backend API):
```bash
npm --prefix backend run dev
```

Terminal 2 (Frontend):
```bash
npm run dev
```

Verify the backend health endpoint:
```bash
curl http://localhost:5001/api/health
```

---

## 5. Create the Initial Administrator (One-Time Bootstrap)

Run this one-time `curl` command using the `ADMIN_BOOTSTRAP_SECRET` configured in `backend/.env`. Once the first admin is created, `/api/auth/bootstrap-admin` permanently locks itself (`409 ADMIN_ALREADY_EXISTS`):

```bash
curl -X POST "http://localhost:5001/api/auth/bootstrap-admin" \
  -H "Content-Type: application/json" \
  -H "x-bootstrap-secret: REPLACE_WITH_YOUR_ADMIN_BOOTSTRAP_SECRET" \
  -d '{
    "full_name": "Family Organizer",
    "username": "organizer01",
    "password": "ChooseAStrongPassword!2026",
    "participant_type": "adult"
  }'
```

---

## 6. Run Tests & Production Build

Run all frontend, security, and backend MongoDB replica-set integration tests:

```bash
npm test
```

Build the frontend for production:

```bash
npm run build
```

---

## 7. Add the 32 Family Members & Run the Draw

1. Open `/login` and sign in as your organizer account (`organizer01`).
2. You will land on the **Organizer Console** (`/admin`).
3. Click **Event Details** to configure the gift exchange date, venue, and budget (`Rs. 1,000 – Rs. 2,000`).
4. Click **Add Participant** to create accounts for all ~32 family members (adults and children).
   - Usernames and strong temporary passwords are generated automatically.
   - Open **Session Credentials** to copy personalized WhatsApp invites or download the CSV sheet before closing your browser tab.
5. Verify the counter shows your family participants ready (e.g., `32 / 32 Active Participants Ready`), then click **Generate Secret Santa Draw**.
6. Click **My Secret Santa** in the top navigation bar to reveal your own personal recipient once!

---

## 8. Production Deployment

### A. Deploy Express Backend (Render / Railway / Fly.io)

1. Deploy the `backend/` directory as a Node.js web service:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
2. Set the backend environment variables on your hosting provider:
   - `MONGODB_URI` (your MongoDB Atlas connection string)
   - `JWT_SECRET` (strong 64+ char secret)
   - `JWT_EXPIRES_IN=7d`
   - `ADMIN_BOOTSTRAP_SECRET` (strong random secret)
   - `CLIENT_URL` (your deployed Vercel URL, e.g., `https://family-secret-santa.vercel.app`)
   - `NODE_ENV=production`
3. After deploying, run the one-time bootstrap `curl` request against your live backend URL (`https://your-backend-url/api/auth/bootstrap-admin`).

### B. Deploy Frontend to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in [vercel.com](https://vercel.com).
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variable in Vercel Project Settings:
   - `VITE_API_URL=https://your-backend-url` (no trailing slash)
5. Click **Deploy**. (`vercel.json` is already configured for React Router SPA rewrites and security headers.)
6. Make sure `CLIENT_URL` in your backend host matches your live Vercel domain!
