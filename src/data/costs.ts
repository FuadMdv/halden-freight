import type { CostBook } from "@/lib/trip";

/** Costs for the week of December 14. The operations manager can change them in the app. */
export const costBook: CostBook = {
  rates: {
    milesPerHour: 55,
    mpgLoaded: 6.4,
    mpgEmpty: 7.8,
    driverPerMile: 0.62,
    wearPerMile: 0.21,
    nightOut: 75,
    dockMinutes: 90,
    turnaroundMinutes: 60,
    searchMiles: 180,
    maxPounds: 45_000,
  },
  diesel: {
    Ohio: 3.72,
    "Indiana and Illinois": 3.81,
    "Kentucky and Tennessee": 3.55,
    "Michigan and Wisconsin": 3.78,
    "Missouri and Iowa": 3.49,
    "Pennsylvania and West Virginia": 4.02,
  },
};
