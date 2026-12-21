/**
 * Central catalog of pollutant categories referenced across all six investigation levels.
 */
export const POLLUTANT_TYPES = Object.freeze({
  CHEMICAL_RUNOFF: {
    id: "chemical_runoff",
    label: "Chemical Runoff",
    unit: "ppm",
    threshold: 50,
  },
  PARTICULATE_AIR: {
    id: "particulate_air",
    label: "Particulate Emissions (PM2.5)",
    unit: "ug/m3",
    threshold: 35,
  },
  MARINE_PLASTIC_OIL: {
    id: "marine_plastic_oil",
    label: "Oil & Microplastics",
    unit: "mg/L",
    threshold: 25,
  },
  AGRICULTURAL_NITRATE: {
    id: "agricultural_nitrate",
    label: "Nitrate & Pesticide Leaching",
    unit: "mg/L",
    threshold: 45,
  },
  HEAVY_METAL_NOISE: {
    id: "heavy_metal_noise",
    label: "Heavy Metals & Acoustic Stress",
    unit: "index",
    threshold: 60,
  },
  COASTAL_MARINE_TOXIN: {
    id: "coastal_marine_toxin",
    label: "Marine Oil, Brine & Ballast Toxins",
    unit: "mg/L",
    threshold: 42,
  },
  MULTI_SOURCE_TOXIN: {
    id: "multi_source_toxin",
    label: "Convergent Watershed Toxins",
    unit: "index",
    threshold: 40,
  },
});

export function getPollutantDefinition(id) {
  return Object.values(POLLUTANT_TYPES).find((entry) => entry.id === id) ?? null;
}
