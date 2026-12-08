/** Texas map race: the route (sent to the app, which places the marker). 1,000 steps = 5 map miles. */
export const STEPS_PER_MAP_MILE = 200;
export const ROUTE: readonly { town: string; mile: number }[] = [
  { town: 'El Paso', mile: 0 }, { town: 'Midland', mile: 305 }, { town: 'Abilene', mile: 455 },
  { town: 'Fort Worth', mile: 605 }, { town: 'Dallas', mile: 637 }, { town: 'Waco', mile: 732 },
  { town: 'Austin', mile: 834 }, { town: 'San Antonio', mile: 914 }, { town: 'Houston', mile: 1111 },
  { town: 'Galveston', mile: 1161 },
];

