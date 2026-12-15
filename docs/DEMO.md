# Fenak – Proof-of-Concept demo (Milestone 6)

Five flows, end to end in the local Docker stack (IMP-35). There are no app screens yet, so the demo is
run with HTTP calls (curl / Postman), plus the automated smoke test that runs all five flows.
**All data is synthetic** (SEC-67): seeded people, companies and phone numbers are invented; the demo map
point is Tahrir Square.

## 0. Before the demo

```sh
npm run up        # wait for "Fenak is running: http://127.0.0.1:8080"
npm run smoke     # must end with "SMOKE TEST PASSED: 48 checks"
```

Rehearse once with `npm run reset` (fresh data). Registrations are limited to 20 per hour per address
(SD-06). `npm run smoke` clears the local rate-limit counters before it runs; after many manual sign-ups
in one hour, run `npm run smoke` (or `npm run reset`) to clear them.

### Test accounts

The demo password and the admins' authenticator secrets are generated into your local `.env` on the first
`npm run up` (they are never in git). Read them with:

```sh
grep -E "^DEMO_PASSWORD=" .env     # one password for every seeded account
npm run demo:totp                  # current 6-digit MFA code of the Verifier admin
npm run demo:totp -- super         # current 6-digit MFA code of the Super-admin
```

To show the codes in an authenticator app, add the secrets `DEMO_ADMIN_TOTP_SECRET` /
`DEMO_SUPER_ADMIN_TOTP_SECRET` from `.env` to Google Authenticator as "enter a setup key" (time based).

| Role | Phone (login) | Notes |
|---|---|---|
| Admin – Verifier | 01000000901 | password + MFA |
| Admin – Super-admin | 01000000902 | password + MFA; can reset MFA and run the document restore |
| Mechanic Karim | 01000000101 | verified, roadside opt-in, 1.0 km from the demo point |
| Mechanic Mahmoud | 01000000102 | verified, roadside opt-in, 1.9 km |
| Mechanic Youssef | 01000000103 | verified, roadside opt-in, 3.1 km, unrated |
| Mechanic Hany | 01000000104 | verified, **no** roadside opt-in, 3.8 km, best rating |
| Mechanic Tarek | 01000000105 | verified, roadside, 7.2 km (round 2) |
| Mechanics Sherif, Amr, Omar | 01000000106 – 108 | verified, roadside, 8 – 17 km (rounds 2 – 3) |
| Vendors | 01000000501 – 503 | two Verified, one Pending (its listings are hidden) |
| Customer, new mechanic | – | registered live in flow 1 |

### Sign-in modes

- **`OTP_PROVIDER=dev`** (default, works offline): the phone OTP token is `dev-otp:+2010xxxxxxxx`.
- **Real Firebase phone OTP** (decision 2026-12-12): in `.env` set `OTP_PROVIDER=firebase`,
  `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY` and `FIREBASE_TEST_NUMBERS=+201xxxxxxxxx:123456,+201yyyyyyyyy:123456`
  (two test numbers configured in the Firebase console by Aml), then `npm run up`. The smoke test and the
  helper below obtain the ID token from Firebase's REST API with the test number and its fixed code; no SMS
  is sent. **Not yet tried against the real project**: it needs Aml's project ID and key.
- **Google sign-in** is shown with a simulated token `dev-google:<uid>:<email>` (no Android app exists yet);
  the server path after token verification is the same code as for a real Google token.
- **Sign in with Apple** is refused (Android only, decision 2026-12-12).

Set a shell variable to save typing: `B=http://127.0.0.1:8080` and `P=<DEMO_PASSWORD>`. Add `-H 'x-lang: ar'`
to any call to show the Arabic error messages.

## Flow 1 – Sign-up and login (customer, mechanic, admin with MFA)

```sh
# customer signs up with phone OTP
curl -s $B/v1/auth/register -H 'content-type: application/json' -d '{"role":"customer","firstName":"Mona","lastName":"Demo","phone":"01011112222","password":"'$P'","otpToken":"dev-otp:+201011112222","language":"en","ageConfirmed":true,"consent":{"accepted":true,"noticeVersion":"2026-12-v1"}}'
#  → 201, accessToken + refreshToken; keep the accessToken as $CT
# mechanic signs up the same way with "role":"mechanic", phone 01033334444 → keep the token as $MT
# customer signs up with Google (simulated), then must verify a phone once (SD-02)
curl -s $B/v1/auth/social -H 'content-type: application/json' -d '{"idToken":"dev-google:demo123456:ola@example.com","profile":{"firstName":"Ola","lastName":"Demo","language":"en","ageConfirmed":true,"consent":{"accepted":true,"noticeVersion":"2026-12-v1"}}}'
# login
curl -s $B/v1/auth/login -H 'content-type: application/json' -d '{"phone":"01011112222","password":"'$P'"}'
# admin login: password + authenticator code; the session is in HttpOnly cookies (-c saves them)
curl -s -c admin.txt $B/v1/admin/auth/login -H 'content-type: application/json' -d '{"phone":"01000000901","password":"'$P'","mfaCode":"'$(npm run -s demo:totp)'"}'
#  without "mfaCode" → 401 MFA_REQUIRED.
# The cookies are Secure (__Host-), so curl will not send them back over plain http by itself:
# build the Cookie header and the CSRF header for the later admin calls.
ADM="cookie: $(awk '$6 ~ /fenak/ {printf "%s=%s; ", $6, $7}' admin.txt)"
CSRF=$(awk '$6 ~ /fenak_csrf/ {print $7}' admin.txt)
```

Talking points: one role per account; 18+ and consent required; admin tokens never in the body; lockout
and rate limits (SD-06); Apple refused.

## Flow 2 – Mechanic documents → ClamAV → encrypted store → AI check → admin decides

Use synthetic photos only (any JPEG of a test card or a generated image; never a real ID).

```sh
# main only (the tag milestone-6-demo has no such step): the separate selfie consent; without it → 409 SELFIE_CONSENT_REQUIRED
curl -s $B/v1/mechanic/consents/selfie -H "authorization: Bearer $MT" -H 'content-type: application/json' -d '{"noticeVersion":"2026-12-selfie-v1"}'
for t in ID_FRONT ID_BACK DRIVING_LICENCE SELFIE; do
  curl -s "$B/v1/mechanic/documents?docType=$t&fileName=$t.jpg" -H "authorization: Bearer $MT" --data-binary @synthetic-$t.jpg; echo
done
#  → 201 each, with "aiFindings" (sharpness, glare, exposure – advisory) and "warnings"
#    (an ID photo under 1,000 px gives "retake_clearer_photo", IMP-25; under 600 px is refused)
# show the virus check: the EICAR test file is refused (422 UPLOAD_REJECTED, reason malware)
curl -s $B/v1/mechanic/verification/submit -X POST -H "authorization: Bearer $MT"     # → pending
curl -s -H "$ADM" $B/v1/admin/verifications                                         # queue, oldest first
curl -s -H "$ADM" $B/v1/admin/verifications/<mechanicId>                            # documents + findings
curl -s -H "$ADM" $B/v1/admin/documents/<documentId> -o viewed.jpg                  # decrypted, hash-checked
curl -s -H "$ADM" -H "x-csrf-token: $CSRF" -H 'content-type: application/json' \
  $B/v1/admin/verifications/<mechanicId>/approve \
  -d '{"checklist":{"idMatchesSelfie":true,"idReadable":true,"licenceValid":true,"detailsMatchProfile":true}}'
```

Talking points: the API never touches document storage or keys (only the document service, over mutual
TLS with a pinned identity); the Storage zone holds ciphertext only; the AI result is a hint and the admin
decides; every view and decision is in the access log / audit log. Show `npm run logs document-service`
for the pipeline steps.

## Flow 3 – Routine request → matching → mechanic accepts

**Mechanic locations expire after 30 minutes** (matching ignores older positions, `locationMaxAgeSec`). The
seed sets them at `npm run up`; `npm run smoke` refreshes them automatically. For a manual demo more than
30 minutes after start-up, either run `npm run smoke` once just before, or let the mechanics you need report
their position as the mechanic app would (Hany shown; same call for 01000000101 – 108):

```sh
HANY=$(curl -s $B/v1/auth/login -H 'content-type: application/json' -d '{"phone":"01000000104","password":"'$P'"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
curl -s -X PATCH $B/v1/mechanic/work -H "authorization: Bearer $HANY" -H 'content-type: application/json' -d '{"isAvailable":true,"lat":30.0245,"lng":31.2035}'
```

```sh
curl -s $B/v1/vehicles -H "authorization: Bearer $CT" -H 'content-type: application/json' -d '{"make":"Hyundai","model":"Elantra","year":2018}'   # → vehicle id $V
curl -s $B/v1/service-types -H "authorization: Bearer $CT"     # pick "brakes" → $S
curl -s $B/v1/requests -H "authorization: Bearer $CT" -H 'content-type: application/json' \
  -d '{"vehicleId":"'$V'","serviceTypeId":"'$S'","lat":30.0444,"lng":31.2357,"address":"Demo point","idempotencyKey":"demo-routine-0001"}'
#  → "results": up to 5 mechanics, ranked by 0.3 distance / 0.4 rating / 0.3 expertise, radius 5 km
#    (widens to 10 and 20 km when fewer are found). No phone, no documents, distance only.
curl -s $B/v1/requests/<requestId>/select -H "authorization: Bearer $CT" -H 'content-type: application/json' -d '{"mechanicId":"<Hany id>"}'
# Hany (login 01000000104) sees the offer, distance only, then accepts:
curl -s $B/v1/jobs/offers -H "authorization: Bearer $HANY"
curl -s -X POST $B/v1/jobs/offers/<offerId>/accept -H "authorization: Bearer $HANY"   # → accepted + exact location
```

Talking points: the ranking is a swappable strategy (FR-MAT-04); the offer times out after 3 minutes;
sending the same request again with the same idempotency key does not create a second one.

## Flow 4 – Roadside emergency, Socket.IO alerts, 90-second rounds

Open three mechanic sockets (Karim, Mahmoud, Youssef) – the smoke test does this automatically; for a
live demo run `npm run smoke` and point at section 4 of its output, or connect with any Socket.IO client to
`ws://127.0.0.1:8080/socket.io/` with `auth: { token: <mechanic access token> }`.

```sh
curl -s $B/v1/requests/emergency -H "authorization: Bearer $CT" -H 'content-type: application/json' \
  -d '{"vehicleId":"'$V'","lat":30.0444,"lng":31.2357,"idempotencyKey":"demo-emergency-0001"}'
```

What happens: within a fraction of a second the **3 nearest opted-in mechanics within 5 km** receive
`emergency:alert`; Hany (no opt-in) and Tarek (7 km) do not. If nobody accepts, round 2 (10 km) follows
after 90 s and round 3 (20 km) after another 90 s; after that the customer gets `request:no_mechanic`.
The first valid acceptance wins atomically; the others get `offer:closed`, the customer
`request:accepted`. A second emergency from the same customer is refused while one is open.

## Flow 5 – Parts filtered by the customer's car

```sh
curl -s "$B/v1/parts?vehicleId=$V" -H "authorization: Bearer $CT"
```

Elantra 2018 → oil filter, front brake pads, 60 Ah battery, each with offers from the two **Verified**
vendors, cheapest first; the Pending vendor is hidden (BR-V2); spark plugs (other cars) are not listed.
Ordering, payment and delivery are out of scope (S11A, BR-V6). Payments stay in Paymob test mode and are
not part of this demo.

## Flow 1 in the apps (from S2, not part of the `milestone-6-demo` tag)

- **Phone (Android, USB):** `adb reverse tcp:8080 tcp:8080`, then `cd mobile && flutter run --dart-define=OTP_MODE=dev`.
  First start: language (G-01) → welcome. Register a customer or a mechanic with any free `010…` number;
  the phone code is `123456` (DEV OTP banner, no SMS). A new customer lands on the "Add your car" gate
  (C-16 is S3); a new mechanic on the review gate (M-02 upload is S4). Log in as the seeded verified
  mechanic `01000000101` to see the three job tabs; Account shows profile, language, privacy notices
  and logout. "Forgot password?" runs G-06 with the same code.
- **Admin (browser):** `cd web && npm install && npm run dev:admin`, open `http://127.0.0.1:5173`, sign in with
  `01000000901` + `DEMO_PASSWORD`, then the code from `npm run demo:totp` (or a recovery code). The
  dashboard shows the counts from `GET /v1/admin/dashboard`. Arabic (RTL) is the default; the button at
  the top switches to English.

## If something goes wrong

| Symptom | Fix |
|---|---|
| `npm run up` waits a long time on clamav | first start downloads virus signatures (2 – 5 min) |
| Upload answers 503 `UPLOAD_UNAVAILABLE` | `npm run logs document-service clamav openbao`; `npm run up` again |
| Admin login 401 with the right code | the code changes every 30 s; also check the PC clock |
| 429 `RATE_LIMITED` | rehearsed too often within the hour: `npm run smoke` clears the local counters, or wait |
| Anything else | `npm run reset` (fresh data) and `npm run smoke` |
