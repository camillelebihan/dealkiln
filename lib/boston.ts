/** Boston-area reference data: places with coordinates, universities, sectors. */

export type Place = { name: string; lat: number; lon: number; kind: 'city' | 'neighborhood'; city?: string };

export const PLACES: Place[] = [
  // Cities and towns
  { name: 'Boston', lat: 42.3601, lon: -71.0589, kind: 'city' },
  { name: 'Cambridge', lat: 42.3736, lon: -71.1097, kind: 'city' },
  { name: 'Somerville', lat: 42.3876, lon: -71.0995, kind: 'city' },
  { name: 'Watertown', lat: 42.3709, lon: -71.1828, kind: 'city' },
  { name: 'Waltham', lat: 42.3765, lon: -71.2356, kind: 'city' },
  { name: 'Lexington', lat: 42.4473, lon: -71.2245, kind: 'city' },
  { name: 'Burlington', lat: 42.5048, lon: -71.1956, kind: 'city' },
  { name: 'Bedford', lat: 42.4906, lon: -71.276, kind: 'city' },
  { name: 'Woburn', lat: 42.4793, lon: -71.1523, kind: 'city' },
  { name: 'Medford', lat: 42.4184, lon: -71.1062, kind: 'city' },
  { name: 'Newton', lat: 42.337, lon: -71.2092, kind: 'city' },
  { name: 'Brookline', lat: 42.3318, lon: -71.1212, kind: 'city' },
  { name: 'Needham', lat: 42.2809, lon: -71.2378, kind: 'city' },
  { name: 'Quincy', lat: 42.2529, lon: -71.0023, kind: 'city' },
  { name: 'Framingham', lat: 42.2793, lon: -71.4162, kind: 'city' },
  { name: 'Lowell', lat: 42.6334, lon: -71.3162, kind: 'city' },
  // Neighbourhoods and innovation districts
  { name: 'Kendall Square', lat: 42.3629, lon: -71.0901, kind: 'neighborhood', city: 'Cambridge' },
  { name: 'Central Square', lat: 42.3654, lon: -71.1037, kind: 'neighborhood', city: 'Cambridge' },
  { name: 'Harvard Square', lat: 42.3736, lon: -71.119, kind: 'neighborhood', city: 'Cambridge' },
  { name: 'Seaport', lat: 42.3519, lon: -71.0446, kind: 'neighborhood', city: 'Boston' },
  { name: 'Back Bay', lat: 42.3503, lon: -71.081, kind: 'neighborhood', city: 'Boston' },
  { name: 'Downtown', lat: 42.3555, lon: -71.0605, kind: 'neighborhood', city: 'Boston' },
  { name: 'Longwood Medical Area', lat: 42.3378, lon: -71.1066, kind: 'neighborhood', city: 'Boston' },
  { name: 'Fenway', lat: 42.3429, lon: -71.1003, kind: 'neighborhood', city: 'Boston' },
  { name: 'Allston', lat: 42.3539, lon: -71.1337, kind: 'neighborhood', city: 'Boston' },
  { name: 'Assembly Row', lat: 42.3925, lon: -71.0775, kind: 'neighborhood', city: 'Somerville' },
];

export const NEIGHBORHOODS = PLACES.filter((p) => p.kind === 'neighborhood').map((p) => p.name);
export const CITIES = PLACES.filter((p) => p.kind === 'city').map((p) => p.name);

export function placeFor(city: string | null, neighborhood: string | null): Place | null {
  const n = neighborhood && PLACES.find((p) => p.name.toLowerCase() === neighborhood.toLowerCase());
  if (n) return n;
  const c = city && PLACES.find((p) => p.name.toLowerCase() === city.toLowerCase());
  return c || null;
}

export const UNIVERSITIES = [
  'MIT', 'Harvard', 'Boston University', 'Northeastern', 'Tufts', 'Boston College',
  'Brandeis', 'UMass Boston', 'UMass Lowell', 'Babson', 'Olin', 'Wellesley',
];

export const SECTORS = [
  'Health', 'Biotech & Life Sciences', 'Healthtech', 'Medtech', 'Robotics', 'AI',
  'Climate & Energy', 'Fintech', 'Deeptech', 'Enterprise Software', 'Edtech', 'Consumer',
];

export const INVESTOR_KINDS = ['VC', 'Angel', 'Corporate', 'Accelerator', 'University', 'Other'] as const;
