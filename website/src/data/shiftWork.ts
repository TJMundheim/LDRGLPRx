// Shift-work gear (/shift-work). ASINs are supplied by the owner; an empty
// asin means the card shows no Amazon button.
// HARD RULE (Amazon Associates ToS): tagged links live on hosted pages only,
// NEVER in an email body.

export const TAG = 'my4lifeamz-20';

export const amazonLink = (asin: string): string | null =>
  asin ? `https://www.amazon.com/dp/${asin}?tag=${TAG}` : null;

export type ShiftProduct = {
  id: string;
  group: 'bright' | 'dark';
  name: string;
  brandHint: string;
  job: string;
  why: string;
  lookFor: string[];
  asin: string;
};

export const PRODUCTS: ShiftProduct[] = [
  {
    id: 'light-box',
    group: 'bright',
    name: 'Light box',
    brandHint: 'e.g. Carex Day-Light',
    job: 'Bright light early in your shift, when there is no daylight.',
    why: 'A 10,000-lux lamp gives your body clock the bright "morning" signal it needs, even when your morning starts at 2 PM or 10 PM.',
    lookFor: ['10,000 lux at your sitting distance', 'UV-filtered', 'Big enough to sit beside', 'Use 20–30 minutes'],
    asin: 'B00PCN4UVU',
  },
  {
    id: 'blue-blocking-glasses',
    group: 'dark',
    name: 'Blue-blocking glasses',
    brandHint: 'e.g. Uvex Skyper amber',
    job: 'The drive home after a night shift, and the last hour or two before sleep.',
    why: 'Amber lenses cut the light that tells your brain it is daytime, so winding down can start before you reach your bed.',
    lookFor: ['Amber or orange lenses', 'Wrap or fit-over style'],
    asin: 'B01N3RQETD',
  },
  {
    id: 'blackout-curtains',
    group: 'dark',
    name: 'Blackout curtains',
    brandHint: 'e.g. NICETOWN blackout',
    job: 'Sleep in the day as if it were night.',
    why: 'Real darkness is what lets you sleep deeply when the sun is up.',
    lookFor: ['Rated 100% blackout (not "room darkening")', 'Wide enough to overlap the window frame', 'Thermal lining'],
    asin: 'B07CJ9KH96',
  },
  {
    id: 'sleep-mask',
    group: 'dark',
    name: 'Sleep mask',
    brandHint: 'e.g. Manta',
    job: 'Dark on the go, and in rooms you cannot black out.',
    why: 'A contoured mask gives you darkness anywhere: a hotel, a family home, a break room.',
    lookFor: ['Contoured, with no pressure on the eyes', 'Adjustable strap'],
    asin: 'B0C36K8SJJ',
  },
  {
    id: 'white-noise-machine',
    group: 'dark',
    name: 'White noise machine',
    brandHint: 'e.g. LectroFan',
    job: 'Covers daytime noise (traffic, family, lawn mowers) so day sleep lasts.',
    why: 'Steady sound smooths out sudden noises that would otherwise wake you mid-sleep.',
    lookFor: ['Non-looping fan or white noise', 'Adjustable volume', 'No bright display light'],
    asin: 'B00E6D6LQY',
  },
];
