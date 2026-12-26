import { costBook } from "@/data/costs";
import { drivers } from "@/data/drivers";
import { hauls } from "@/data/hauls";
import { invoices } from "@/data/invoices";
import { offers } from "@/data/offers";
import { pastTrips } from "@/data/pastTrips";
import { people } from "@/data/people";
import { trucks } from "@/data/trucks";
import type { Instant } from "@/lib/clock";
import type { Driver, Truck } from "@/lib/fleet";
import type { Haul, Invoice } from "@/lib/haul";
import type { PastTrip } from "@/lib/lanes";
import { database, postgresState, sharedStore } from "@/lib/shared-state";
import type { CostBook, Offer } from "@/lib/trip";

export type Role = "manager" | "dispatcher" | "driver";
export type Person = { id: string; name: string; role: Role; driverId: string | null };
export type Booking = { id: string; offerId: string; truckId: string; bookedBy: string; bookedAt: Instant };

/** This week's trips and every invoice. They change together. */
export type Books = { hauls: Haul[]; invoices: Invoice[] };

/** All data goes through here. For a real company the same methods work on the tables in supabase/migrations. */
export interface Store {
  people(): Promise<Person[]>;
  trucks(): Promise<Truck[]>;
  drivers(): Promise<Driver[]>;
  offers(): Promise<Offer[]>;
  addOffer(offer: Omit<Offer, "id">): Promise<Offer>;
  bookings(): Promise<Booking[]>;
  /** Returns null when the load or the truck was booked in the meantime. */
  addBooking(booking: Omit<Booking, "id">): Promise<Booking | null>;
  removeBooking(id: string): Promise<boolean>;
  costs(): Promise<CostBook>;
  saveCosts(costs: CostBook): Promise<void>;
  pastTrips(): Promise<PastTrip[]>;
  books(): Promise<Books>;
  /** Opens the books for one change. An error thrown inside saves nothing. */
  changeBooks<T>(change: (books: Books) => T): Promise<T>;
}

const seed = () => ({ offers: [...offers], bookings: [] as Booking[], costs: structuredClone(costBook), lastNumber: 4200, books: structuredClone<Books>({ hauls, invoices }) });

export function createMemoryStore(state = seed()): Store {
  const nextNumber = () => (state.lastNumber += 1);

  return {
    people: async () => people,
    trucks: async () => trucks,
    drivers: async () => drivers,
    offers: async () => state.offers,
    addOffer: async (offer) => {
      const added = { ...offer, id: `L-${nextNumber()}` };
      state.offers = [...state.offers, added];
      return added;
    },
    bookings: async () => state.bookings,
    addBooking: async (booking) => {
      if (state.bookings.some((b) => b.offerId === booking.offerId || b.truckId === booking.truckId)) return null;
      const added = { ...booking, id: `B-${nextNumber()}` };
      state.bookings = [...state.bookings, added];
      return added;
    },
    removeBooking: async (id) => {
      const before = state.bookings.length;
      state.bookings = state.bookings.filter((b) => b.id !== id);
      return state.bookings.length < before;
    },
    costs: async () => state.costs,
    saveCosts: async (costs) => {
      state.costs = costs;
    },
    pastTrips: async () => pastTrips,
    books: async () => state.books,
    changeBooks: async (change) => {
      const draft = structuredClone(state.books);
      const result = change(draft);
      state.books = draft;
      return result;
    },
  };
}

function openStore(): Store {
  const db = database();
  if (!db) return createMemoryStore();
  return sharedStore(postgresState(db, seed), createMemoryStore, ["people", "trucks", "drivers", "offers", "bookings", "costs", "pastTrips", "books"]);
}

// Kept on globalThis, so pages and API routes share one copy and a hot reload does not lose bookings.
const shared = globalThis as typeof globalThis & { haldenStore?: Store };

export const getStore = (): Store => (shared.haldenStore ??= openStore());

/** Tests start from fresh data. */
export const resetStore = () => {
  shared.haldenStore = createMemoryStore();
};
