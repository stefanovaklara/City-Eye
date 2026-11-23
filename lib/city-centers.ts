/** Rough town centres for the cities CityEye knows (keys match `cityOf().key` in lib/stats.ts). */
export const cityCenters: Record<string, [number, number]> = {
  Skopje: [41.9965, 21.4314],
  Bitola: [41.0297, 21.3292],
  Ohrid: [41.1172, 20.8016],
  Kumanovo: [42.1322, 21.7144],
  Prilep: [41.3464, 21.5542],
  Tetovo: [42.0106, 20.9714],
  Veles: [41.7156, 21.7756],
  Štip: [41.7458, 22.1958],
  Strumica: [41.4375, 22.6431],
  Gostivar: [41.7967, 20.9083],
  Kavadarci: [41.4331, 22.0119],
  Kočani: [41.9167, 22.4125],
  Struga: [41.1778, 20.6783],
  Gevgelija: [41.1392, 22.5025],
  London: [51.5074, -0.1278],
  Berlin: [52.52, 13.405],
  "New York": [40.7128, -74.006],
};

/** North Macedonia, south-west and north-east corners. */
export const macedoniaBounds: [[number, number], [number, number]] = [
  [40.85, 20.45],
  [42.37, 23.04],
];
