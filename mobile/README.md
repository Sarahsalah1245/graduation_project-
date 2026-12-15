# Fenak mobile app (customer and mechanic)

Flutter app for Android (IMP-34). MVVM with Provider and ChangeNotifier ViewModels (register TD-04).
Arabic is the default language and the layout is right-to-left; English is left-to-right.

## Run on a phone over USB

```bash
npm run up                             # from the repository root: the local stack (OTP_PROVIDER=dev)
adb reverse tcp:8080 tcp:8080          # the phone reaches the local stack on 127.0.0.1:8080
flutter run --dart-define=OTP_MODE=dev # add --dart-define=MAPS_API_KEY=... only from your own .env
```

**DEV OTP:** no SMS is sent. Every phone code is `123456` (shown in the DEV OTP banner); the app sends
the server the `dev-otp:<phone>` token, which only a stack with `OTP_PROVIDER=dev` accepts. "Continue with
Google" signs in a simulated Google customer per installation (`dev-google:dev-<device id>`, needs
`DEV_GOOGLE_SIGN_IN=true`). Real Firebase phone OTP and Google sign-in are on hold until the team's
Firebase keys arrive. Demo accounts: `docs/DEMO.md` (password from your `.env`).

**App version:** `pubspec.yaml` `version` is sent as `x-app-version`; the server answers 426 below
`MIN_APP_VERSION` (default 1.0.0) and the app shows a blocking update screen.

| `--dart-define` | Default | Meaning |
|---|---|---|
| `API_BASE_URL` | `http://127.0.0.1:8080` | NGINX of the local stack (through `adb reverse`) |
| `MAPS_API_KEY` | empty | Without a key the app shows a labelled, not-live map preview |
| `OTP_MODE` | `dev` | `dev` = simulated OTP with a "DEV OTP" banner; `firebase` is on hold |

No key is ever committed.

Screenshots of the S2 screens on the phone, against the local stack: `docs/screenshots/s2/` (status and
navigation bars cropped; the test customer's number blurred). S3 screens (cars, photo, phone change): `docs/screenshots/s3/`, same rules.

## Checks

```bash
flutter analyze
dart format --set-exit-if-changed lib test
flutter test --exclude-tags golden   # what CI runs
flutter test --tags golden           # golden images, on the developer's Windows machine
flutter test --tags golden --update-goldens   # only after an approved visual change
```

## Layout

| Path | What |
|---|---|
| `lib/core/theme/` | Design tokens (from Figma `8LRJr1CFforcN0jiD9GtHL`), typography, Material theme |
| `lib/core/widgets/` | Shared widgets: button, text field, status badge, cards, service tile, confirmation dialog, emergency button, bottom navigation, map preview, loading / empty / error / offline / DEV OTP states |
| `lib/core/locale/` | Language controller (Arabic default, saved on the device) |
| `lib/core/api/` | API client (dio): headers, single-flight token refresh, error codes |
| `lib/core/auth/` | Auth endpoints, session controller, DEV OTP and DEV Google services |
| `lib/core/routing/` | go_router and the role gate (IA-01): which screen each account may open |
| `lib/core/storage/` | Secure storage for tokens, device id and language (TD-04) |
| `lib/core/config/` | `--dart-define` settings |
| `lib/features/` | Screens and ViewModels by feature |
| `lib/l10n/` | `app_ar.arb`, `app_en.arb` and the generated localisations |
| `assets/fonts/` | Cairo and Inter, static instances of the OFL fonts (licences included) |
| `docs/` | `step0-plan.md`, `screen-map.md`, `design-system.md` |
