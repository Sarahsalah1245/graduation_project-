# Fenak mobile design system

Status: **waiting for the owner's look approval** (one-time stop before sprint S2). Phone screenshots: `docs/screenshots/design-approval/` (Galaxy A17, Arabic and English).

Visual reference: Figma file `8LRJr1CFforcN0jiD9GtHL` (variables `--fenak-*`, Foundations frame `2:10`,
components page `2:3`, C-01 frame `12:2`). Screens without a Figma frame (G-01, G-05) are built from the
spec with the same tokens and widgets.

## Tokens (`lib/core/theme/fenak_tokens.dart`)

| Token | Value | Source |
|---|---|---|
| primary | `#087F5B` | `--fenak-action-primary` |
| primary pressed | `#066A4B` | Foundations |
| brand subtle | `#E6F4EE` | `--fenak-bg-brand-subtle` |
| background | `#F7F9F8` | `--fenak-bg-default` |
| surface | `#FFFFFF` | `--fenak-bg-surface` |
| surface subtle (disabled) | `#EEF2EF` | `--fenak-bg-subtle` (Button / Input components) |
| border | `#DCE4DF` | `--fenak-border-default` |
| text primary / secondary | `#17211D` / `#65736C` | `--fenak-text-*` |
| emergency | `#D92D20` | `--fenak-status-emergency` (emergency and critical danger only) |
| warning / info | `#B54708` / `#175CD3` | Foundations, Status Badge |
| spacing | 4 · 8 · 12 · 16 · 24 · 32 | Foundations |
| radius | 8 · 12 · 16 · 24 · full | `--fenak-radius-*` |
| touch targets | 48 – 56 px | Foundations; checked by widget tests |
| dark tokens | `#101916` `#18231F` `#202D27` `#F1F5F2` `#B0BDB5` | Foundations (dark theme optional, not built) |

Fonts: Cairo (Arabic) and Inter (Latin), regular 400, semibold 600 and bold 700, bundled as static
instances of the OFL variable fonts (licences in `assets/fonts/`).

## Widgets (`lib/core/widgets/`)

| Widget | Figma | Used by (planned) |
|---|---|---|
| `FenakButton` (primary / secondary / emergency, S / M / L, disabled, loading) | Button `9:26` | every screen |
| `FenakTextField` (default / focused / error / disabled) | Input Field `9:52` | G-02 – G-06, C-15, C-16, M-02, M-04 |
| `StatusBadge` (success / warning / info / emergency) | Status Badge `9:35` | C-05, C-08, M-01, M-03 |
| `FenakCard`, `ServiceTile`, `ProviderCard` | `9:77`, `11:14`, `9:78` | C-01, C-03, C-04, C-14 |
| `FenakConfirmationDialog` / `showFenakConfirmation` | Confirmation Dialog `9:101` | C-01 emergency, C-04, M-03 |
| `EmergencyButton` (56 px, NFR-008) | C-01 `12:23` | C-01 |
| `FenakBottomNav` (IA-01 tabs) | Bottom Navigation Item `11:21` | C-01 tabs, mechanic tabs |
| `MapPreviewPlaceholder` (labelled, not live) | C-01 `12:14` | C-01, C-03, C-05 until a Maps key exists |
| `LoadingView`, `MessageView`, `InfoBanner.offline`, `InfoBanner.devOtp` | — | all list and OTP screens |

## Launcher icon

Brand green `#087F5B` background with a white Inter Bold "F" and a dot (the in-app wordmark font), replacing
Flutter's default blue icon (owner request 2026-12-12). Adaptive icon for Android 8+ with a monochrome layer
for themed icons (`res/mipmap-anydpi-v26/ic_launcher.xml`, `res/drawable/ic_launcher_foreground.xml`,
`res/drawable/ic_launcher_monochrome.xml`, `res/values/ic_launcher_colors.xml`) and PNG fallbacks in
`res/mipmap-*/ic_launcher.png`. The vector path is the glyph outline taken from `assets/fonts/Inter-Bold.ttf`.

## Differences from the Figma draft (spec wins)

- C-01 bottom navigation: Home, My requests, **Parts**, Account (register IA-01) instead of the draft's "My cars".
- The map preview carries an on-screen "not a live map" label (Master Prompt §14).
- Bottom-navigation items show icons as well as the Figma dot and label, for recognisability.
- Buttons in the confirmation dialog use the 12 px radius of the Button component.

## Approval screenshots

Golden images (Arabic and English): `test/goldens/` — `style_guide_*`, `g01_language_*`, `g05_login_*`,
`c01_home_*`. Phone screenshots: `docs/screenshots/design-approval/` (07 = launcher icon).

Owner decision 2026-12-12: all screens approved; launcher icon changed from blue to brand green.
