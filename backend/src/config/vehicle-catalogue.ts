/**
 * Fixed vehicle make/model list (OQ-17: "A fixed make/model list"; INC-05: no free text, so the parts
 * compatibility filter and the expertise-by-make score (OQ-18) stay reliable).
 * Contents are a starting list of makes and models common in Egypt – IMP-19 (proposed): the team reviews
 * and extends it. Adding entries is safe; renaming or removing one needs a data migration for stored vehicles.
 * English names are the stored values; the app shows Arabic labels from its own localisation file.
 */
export const VEHICLE_CATALOGUE: Readonly<Record<string, readonly string[]>> = {
  BMW: ['1 Series', '3 Series', '5 Series', 'X1', 'X3', 'X5'],
  BYD: ['F3', 'Seal', 'Atto 3', 'Song'],
  Chery: ['Tiggo 2', 'Tiggo 3', 'Tiggo 4', 'Tiggo 7', 'Tiggo 8', 'Arrizo 5', 'Envy'],
  Chevrolet: ['Aveo', 'Cruze', 'Lanos', 'Optra', 'Captiva', 'Spark', 'N300'],
  Citroen: ['C3', 'C4', 'C-Elysee', 'C5 Aircross'],
  Daewoo: ['Lanos', 'Nubira', 'Matiz'],
  Fiat: ['128', '131', 'Tipo', 'Punto', 'Uno', 'Shahin', '500'],
  Ford: ['Focus', 'Fiesta', 'Fusion', 'EcoSport', 'Kuga'],
  Geely: ['Emgrand', 'Coolray', 'Pandino'],
  Honda: ['Civic', 'City', 'Accord', 'CR-V'],
  Hyundai: ['Accent', 'Elantra', 'Verna', 'i10', 'i20', 'Matrix', 'Tucson', 'Creta', 'Santa Fe'],
  Jeep: ['Cherokee', 'Grand Cherokee', 'Wrangler', 'Renegade'],
  Kia: ['Cerato', 'Rio', 'Picanto', 'Sportage', 'Sorento', 'Pegas', 'Soul'],
  Lada: ['2105', '2107', 'Granta', 'Niva'],
  Mazda: ['3', '6', 'CX-5'],
  'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'GLA', 'GLC'],
  MG: ['MG 5', 'MG 6', 'ZS', 'HS', 'RX5'],
  Mitsubishi: ['Lancer', 'Attrage', 'Mirage', 'Pajero', 'Eclipse Cross', 'Xpander'],
  Nissan: ['Sunny', 'Sentra', 'Qashqai', 'Juke', 'X-Trail', 'Tiida'],
  Opel: ['Astra', 'Corsa', 'Insignia', 'Mokka', 'Grandland'],
  Peugeot: ['301', '308', '508', '2008', '3008', '5008'],
  Proton: ['Saga', 'Persona', 'Gen-2'],
  Renault: ['Logan', 'Sandero', 'Megane', 'Fluence', 'Duster', 'Kadjar', 'Clio'],
  Seat: ['Ibiza', 'Leon', 'Toledo', 'Arona', 'Ateca'],
  Skoda: ['Octavia', 'Fabia', 'Rapid', 'Superb', 'Kamiq', 'Karoq', 'Kodiaq'],
  Speranza: ['A113', 'A516', 'Tiggo'],
  Subaru: ['Impreza', 'XV', 'Forester'],
  Suzuki: ['Swift', 'Alto', 'Ciaz', 'Dzire', 'Ertiga', 'Vitara'],
  Toyota: ['Corolla', 'Yaris', 'Camry', 'Belta', 'Rush', 'Fortuner', 'C-HR', 'RAV4', 'Land Cruiser', 'Hilux'],
  Volkswagen: ['Golf', 'Passat', 'Jetta', 'Polo', 'Tiguan'],
};

const lower = new Map(
  Object.entries(VEHICLE_CATALOGUE).map(([make, models]) => [
    make.toLowerCase(),
    { make, models: new Map(models.map((m) => [m.toLowerCase(), m])) },
  ]),
);

/** Returns the canonical spelling of a listed make/model pair, or null if the pair is not on the list. */
export function canonicalVehicle(make: string, model: string): { make: string; model: string } | null {
  const m = lower.get(make.trim().toLowerCase());
  const mod = m?.models.get(model.trim().toLowerCase());
  return m && mod ? { make: m.make, model: mod } : null;
}

/** Canonical spelling of a listed make, or null (mechanic car-make expertise, OQ-18). */
export function canonicalMake(make: string): string | null {
  return lower.get(make.trim().toLowerCase())?.make ?? null;
}
