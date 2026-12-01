# Satya Multi-Speciality Hospital Management System

```
satya-hms/
├── frontend/              # Browser UI (served as static files)
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── api.js         # fetch wrapper for the backend
│       ├── state.js       # UI state + applySnapshot()
│       ├── actions.js     # event handlers -> call the API
│       ├── render.js      # all HTML templates / view layer
│       └── main.js        # bootstrap
└── backend/               # Node + Express REST API
    ├── server.js
    ├── package.json
    └── src/
        ├── db.js                      # JSON-file persistence (data/db.json)
        ├── data/seed.js               # doctors, surgeons, demo records
        ├── services/
        │   ├── aiService.js           # doctor match, medicine & surgery suggestions
        │   ├── billingService.js      # bill calculation
        │   └── snapshot.js            # recompute billing + return full state
        └── routes/                    # auth, ai, appointments, consultations,
                                       # surgeries, services (lab/scan/pharmacy), billing
```

## Run
```bash
cd backend
npm install
npm start
```
Open http://localhost:3000 (Express serves the frontend too).

> **Fresh start:** every login (and logout) clears all patient data - patients, queue, surgeries, lab/scan/pharmacy orders and bills.

To host the frontend separately, set `window.API_BASE = 'http://localhost:3000'` before `js/api.js`.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/doctors, /api/surgeons, /api/state | reference data + current records |
| POST | /api/auth/login | login (resets patient queue) |
| POST | /api/ai/match-doctor | AI doctor recommendation |
| POST | /api/ai/consultation-suggestions | AI medicines + surgery suggestion |
| POST | /api/appointments | book consultation |
| POST | /api/consultations/:id/complete | save diagnosis, route orders |
| POST | /api/surgeries/:id/surgeon | change the surgeon of a pending surgery |
| POST | /api/ai/match-surgeon | AI surgeon recommendation (problem + doctorName) |
| POST | /api/surgeries/:id/perform | mark surgery done |
| POST | /api/services/:blood\|scan/:id/pay | mark lab/scan paid |
| POST | /api/pharmacy/:id/pay | mark medicine paid |
| POST | /api/billing/:patientId/method, /confirm | payment method / confirm UPI payment |
| POST | /api/billing/:patientId/cash | record cash received (validates amount, stores change) |
| GET | /api/billing/config | is Razorpay configured? (key id only, never the secret) |
| POST | /api/billing/:patientId/razorpay/order | create a Razorpay order for the exact bill total |
| POST | /api/billing/:patientId/razorpay/verify | verify Razorpay signature -> bill marked paid automatically |

## Payments (Cash / Card / UPI)
- **Card (Razorpay)** - opens Razorpay Checkout; when the payment succeeds the server verifies the
  signature and the bill is marked **paid automatically** (no manual confirm).
- **Cash** - enter the amount received; change is calculated and stored with the bill.
- **UPI QR** - show the QR, then confirm when the money arrives.

### Razorpay setup
1. Create a free account at https://dashboard.razorpay.com and copy your **Test** API keys
   (Account & Settings -> API Keys).
2. In `backend/`, copy `.env.example` to `.env` and paste the keys:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxx
   ```
3. Restart the server (`npm start`). Test cards: https://razorpay.com/docs/payments/payments/test-card-details/
4. For live money, swap in your `rzp_live_...` keys. Never put the secret in the frontend.

### UPI QR details
Set in `backend/.env` (see `.env.example`): `UPI_VPA`, `UPI_PAYEE_NAME`, `UPI_BANK_NAME`.
The payee **name** is encoded in the QR and shown by the UPI app on scanning. The **bank** shown by a UPI
app comes from the account linked to the UPI ID, so use the hospital's State Bank of India-linked UPI ID.

## Admin dashboard (separate page)
Open `http://localhost:3000/admin.html` (patients use `/index.html`). Set `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `backend/.env`.

Sections: Overview (stats + live patient login/logout log), Patients, Doctors (add / edit / delete doctors and surgeons),
Billing (patient - problem - surgery - total - UPI/Cash/Card, plus daily / weekly / monthly / yearly pie charts and CSV export),
Surgeries, Lab & Scans, Pharmacy. The page checks for changes every 5 seconds.

Patient login / logout no longer wipes hospital records; each one is logged for the admin. Use
"Delete all patient records" on the Overview tab to clear patient data (doctors and surgeons are kept).

API (Bearer token from `POST /api/admin/login`): `GET /api/admin/overview`, `POST|PUT|DELETE /api/admin/doctors[/:id]`,
`POST|PUT|DELETE /api/admin/surgeons[/:id]`, `POST /api/admin/reset`, `POST /api/admin/logout`.

## Doctor & surgeon matching
One shared category table (eye, heart, lung, neuro, bone/joint, abdominal, kidney/urinary, women's health, ENT, dental, skin, diabetes/hormone, mental health, child health) drives **both** the appointment doctor
and the surgery surgeon, so they always belong to the same field.
- **Appointment:** the problem text picks the doctor (eye -> Ophthalmology, chest -> Cardiology, ...).
- **Surgery:** the surgeon is picked from the patient's problem, then the consulting doctor's specialty
  (then doctor-written notes). If the consulting doctor is also a surgeon in that field, the same person is kept.
- Sub-specialists are preferred when the problem is specific (back pain -> Spine, knee/hip -> Joint Replacement, retina -> Vitreo-Retinal, ulcer -> Gastrointestinal, angina -> Interventional Cardiology, veins -> Vascular).
- Works with admin-edited names (e.g. "Eye Surgeon" instead of "Ophthalmic Surgeon").
- The surgeon dropdown lists **Recommended for this problem** first, then the other surgeons.
- In the Surgery queue each pending surgery shows its surgeon, a "related / not a specialist" hint, and a dropdown to change
  the surgeon before pressing **Perform Surgery** (the fee follows the surgeon). If no surgeon was saved, the related one is assigned automatically.
- If the problem has no specialist surgeon in the records (e.g. skin), the General Surgeon is used and a message says so.

## Workflow shortcuts
- **Save Diagnosis & Auto-Route Orders** -> lab tests, scans and medicines are added to the patient's bill immediately; if surgery was routed, the app opens the Surgery section.
- **Perform Surgery** -> surgery fee is added and the app opens that patient's bill in Billing.
- **Reports** shows the itemised bill and payment status; the PDF and Print include it.


## Deploy (Render backend + Vercel frontend)

1. Push this folder to GitHub (`.env` is git-ignored, never commit it).
2. **Render** -> New -> Web Service -> pick the repo. Root Directory `backend`, Build `npm install`, Start `npm start`
   (or use "Blueprint" and the included `render.yaml`). Add the environment variables from `backend/.env.example`.
3. Copy the Render URL (https://xxxx.onrender.com) and paste it into `frontend/js/config.js` as `BACKEND_URL`. Commit + push.
4. **Vercel** -> Add New -> Project -> pick the repo. Root Directory `frontend`, Framework "Other", no build command. Deploy.
5. Open `https://your-project.vercel.app` (patients) and `/admin.html` (admin).

Render-only: skip steps 3-4 and leave `BACKEND_URL` empty; open `https://xxxx.onrender.com`.
