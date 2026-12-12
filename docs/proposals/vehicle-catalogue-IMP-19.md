# IMP-19 – Proposed vehicle catalogue for Egypt (for team review, NOT merged)

Status: **proposal, 2026-12-12.** `backend/src/config/vehicle-catalogue.ts` is unchanged until the team approves
this list. After approval, the English names below become the stored values (adding entries is safe;
renaming or removing an existing one needs a data migration, see the header of that file) and the Arabic
labels go to the app's localisation file.

## How the list was built

- Market data, 2025 – H1 2026 (AMIC, Insurance Pool registrations, press summaries): Nissan leads (Sunny is
  the best-selling model), followed by Chevrolet, Chery, MG and Hyundai. Chinese brands were about half of
  2025 sales, and Jetour, Haval and Changan grew fastest in 2026. Sources:
  [Best Selling Cars Blog – Egypt H1 2026](https://bestsellingcarsblog.com/2026/08/egypt-h1-2026-nissan-back-to-1-changan-haval-among-best-performers-in-market-up-32-4/),
  [Egypt FY 2025](https://bestsellingcarsblog.com/2026/02/egypt-full-year-2025-nissan-sunny-threepeats-at-1-in-market-back-up-68-8/),
  [Hatla2ee – top brands March 2026](https://uae.hatla2ee.com/news/en/203375/top-10-best-selling-passenger-car-brands-in-egypt-during-march-2026/),
  [Hatla2ee – sales by country of origin 2025](https://eg.hatla2ee.com/news/en/203336/car-sales-in-egypt-ranked-by-country-of-origin-in-2025/),
  [InstaDriv – Chinese brands H1 2026](https://eg.instadriv.com/en/news/analyses-and-reports/chinese-brands-lead-egypt-car-sales-2026-2736),
  [Biddex market report 2026](https://biddex.com/en/blog/article/egypts-automotive-market-2026-how-the-market-has-evolved-biddex-report).
- The sources give brand and top-model volumes, not complete model lists. The **model lists for JAC, BAIC,
  Dongfeng, Geely, Jetour and Changan are from the brands' current Egyptian line-ups as commonly sold, and
  should be checked** by someone on the team against the dealers' sites before merging.
- Older cars still common on Egyptian roads were added as the decision asked (Lada, Daewoo, Fiat, Proton,
  and older Hyundai/Kia/Peugeot models).
- Arabic labels are the usual Egyptian spelling on dealer and classifieds sites. Model names stay in Latin
  letters, as Egyptian dealers write them.

**New makes (7):** BAIC, Changan, Dongfeng, Exeed, Haval, JAC, Jetour. **New models in
existing makes:** see "Change" column.

| Make (stored) | Arabic label | Models (stored) | Change |
|---|---|---|---|
| BAIC | بايك | X3, X5, X7, U5 Plus, BJ40 | new make |
| BMW | بي إم دبليو | 1 Series, 3 Series, 5 Series, X1, X3, X5 | unchanged |
| BYD | بي واي دي | F3, Seal, Atto 3, Song, Song Plus, Dolphin | + Song Plus, Dolphin |
| Changan | شانجان | Alsvin, Eado, CS15, CS35 Plus, CS55 Plus, CS75 Plus, UNI-K, UNI-T | new make |
| Chery | شيري | Tiggo 2, Tiggo 3, Tiggo 4, Tiggo 4 Pro, Tiggo 7, Tiggo 7 Pro, Tiggo 8, Tiggo 8 Pro, Arrizo 5, Envy | + Tiggo 4 Pro, 7 Pro, 8 Pro |
| Chevrolet | شيفروليه | Aveo, Cruze, Lanos, Optra, Captiva, Spark, N300, T-Series, Dmax | + T-Series, Dmax (pickups; T-Series is the #2 model in H1 2026) |
| Citroen | ستروين | C3, C4, C-Elysee, C5 Aircross | unchanged |
| Daewoo | دايو | Lanos, Nubira, Matiz, Cielo, Juliet | + Cielo, Juliet (older cars) |
| Dongfeng | دونج فينج | Aeolus A30, Aeolus AX7, Shine, Shine Max, Mage | new make |
| Exeed | إكسيد | LX, TXL, VX | new make (Chery group, assembled locally) |
| Fiat | فيات | 128, 131, Tipo, Punto, Uno, Shahin, Siena, Regata, Petra, 500 | + Siena, Regata, Petra (older cars) |
| Ford | فورد | Focus, Fiesta, Fusion, EcoSport, Kuga | unchanged |
| Geely | جيلي | Emgrand, Coolray, Pandino, Okavango, Geometry C, Tugella | + Okavango, Geometry C, Tugella |
| Haval | هافال | Jolion, H6, Dargo, H9 | new make |
| Honda | هوندا | Civic, City, Accord, CR-V | unchanged |
| Hyundai | هيونداي | Accent, Elantra, Verna, i10, i20, Matrix, Tucson, Creta, Santa Fe, Excel, Getz | + Excel, Getz (older cars) |
| JAC | جاك | J7, JS3, JS4, JS6, S3, T8 | new make |
| Jeep | جيب | Cherokee, Grand Cherokee, Wrangler, Renegade | unchanged |
| Jetour | جيتور | X70, X70 Plus, X90 Plus, Dashing, T2 | new make (#4 brand in March 2026) |
| Kia | كيا | Cerato, Rio, Picanto, Sportage, Sorento, Pegas, Soul, Sephia | + Sephia (older cars) |
| Lada | لادا | 2105, 2107, Granta, Niva, Vesta, Samara | + Vesta, Samara |
| Mazda | مازدا | 3, 6, CX-5 | unchanged |
| Mercedes-Benz | مرسيدس | A-Class, C-Class, E-Class, GLA, GLC | unchanged |
| MG | إم جي | MG 5, MG 6, ZS, HS, RX5, MG 4, One, GT | + MG 4, One, GT |
| Mitsubishi | ميتسوبيشي | Lancer, Attrage, Mirage, Pajero, Eclipse Cross, Xpander | unchanged |
| Nissan | نيسان | Sunny, Sentra, Qashqai, Juke, X-Trail, Tiida, Kicks | + Kicks |
| Opel | أوبل | Astra, Corsa, Insignia, Mokka, Grandland | unchanged |
| Peugeot | بيجو | 301, 308, 508, 2008, 3008, 5008, 405, 406 | + 405, 406 (older cars) |
| Proton | بروتون | Saga, Persona, Gen-2, Wira | + Wira (older cars) |
| Renault | رينو | Logan, Sandero, Megane, Fluence, Duster, Kadjar, Clio, Taliant | + Taliant |
| Seat | سيات | Ibiza, Leon, Toledo, Arona, Ateca | unchanged |
| Skoda | سكودا | Octavia, Fabia, Rapid, Superb, Kamiq, Karoq, Kodiaq | unchanged |
| Speranza | سبيرانزا | A113, A516, Tiggo | unchanged |
| Subaru | سوبارو | Impreza, XV, Forester | unchanged |
| Suzuki | سوزوكي | Swift, Alto, Ciaz, Dzire, Ertiga, Vitara, Maruti 800 | + Maruti 800 (older cars) |
| Toyota | تويوتا | Corolla, Yaris, Camry, Belta, Rush, Fortuner, C-HR, RAV4, Land Cruiser, Hilux | unchanged |
| Volkswagen | فولكس فاجن | Golf, Passat, Jetta, Polo, Tiguan | unchanged |

Totals if approved: 37 makes (was 30). Nothing is removed or renamed, so no
data migration is needed.

## Decisions the team needs to make

1. Approve, change or cut the list (especially the Chinese model lists marked "check" above).
2. Should pickups (Chevrolet T-Series, Dmax, Toyota Hilux) stay in? They are common work vehicles; the list
   has no vehicle-type field, so they are simply models.
3. Who owns keeping the list up to date after launch (proposal: the same owner as the price ranges, Shaimaa)?
