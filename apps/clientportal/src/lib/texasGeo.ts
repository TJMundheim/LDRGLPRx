/**
 * APPROXIMATE geography for the Texas map race. Hand-placed from public map knowledge, good
 * enough for a recognizable state silhouette at phone size; not survey-grade. Do not use for
 * navigation. Outline vertices are [lon, lat] in degrees, clockwise from El Paso.
 */
export const TEXAS_OUTLINE: [number, number][] = [
  // New Mexico line: up the west edge, east along 32N, north along 103W to the panhandle
  [-106.53, 31.78], [-106.62, 32.0], [-105.0, 32.0], [-103.06, 32.0], [-103.06, 33.0], [-103.04, 34.0], [-103.04, 36.5],
  // Panhandle top (Oklahoma line), then south down 100W
  [-101.0, 36.5], [-100.0, 36.5], [-100.0, 35.0], [-100.0, 34.56],
  // Red River (Oklahoma line), west to east
  [-99.6, 34.4], [-99.2, 34.21], [-98.7, 34.13], [-98.1, 34.14], [-97.9, 33.95], [-97.5, 33.85], [-97.15, 33.74],
  [-96.6, 33.84], [-96.0, 33.86], [-95.5, 33.93], [-95.0, 33.85], [-94.5, 33.64], [-94.04, 33.55],
  // Arkansas / Louisiana line: south down 94W, then the Sabine River to the Gulf
  [-94.04, 33.0], [-94.04, 32.4], [-94.04, 31.99], [-93.82, 31.6], [-93.7, 31.1], [-93.53, 30.6], [-93.7, 30.2],
  [-93.84, 29.7],
  // Gulf coast, Sabine Pass to Brownsville
  [-94.4, 29.5], [-94.8, 29.3], [-95.3, 28.95], [-95.9, 28.6], [-96.4, 28.35], [-96.8, 28.1], [-97.2, 27.7],
  [-97.4, 27.2], [-97.4, 26.7], [-97.3, 26.2], [-97.15, 25.95],
  // Rio Grande, up river to El Paso
  [-97.5, 25.88], [-98.2, 26.05], [-98.8, 26.3], [-99.1, 26.45], [-99.2, 27.0], [-99.5, 27.5], [-99.8, 27.75],
  [-100.3, 28.2], [-100.5, 28.7], [-100.7, 29.1], [-100.9, 29.35], [-101.4, 29.77], [-102.3, 29.88], [-102.7, 29.7],
  [-102.9, 29.25], [-103.1, 28.98], [-103.3, 29.0], [-104.0, 29.3], [-104.5, 29.65], [-104.7, 30.1], [-105.0, 30.65],
  [-105.6, 31.1], [-106.2, 31.5],
];

/** [lat, lon] of the ten race towns (approximate). */
export const CITIES: Record<string, [number, number]> = {
  'El Paso': [31.76, -106.49], Midland: [32.0, -102.08], Abilene: [32.45, -99.73], 'Fort Worth': [32.75, -97.33],
  Dallas: [32.78, -96.8], Waco: [31.55, -97.15], Austin: [30.27, -97.74], 'San Antonio': [29.42, -98.49],
  Houston: [29.76, -95.37], Galveston: [29.3, -94.8],
};
