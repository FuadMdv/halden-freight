import { companyDatabase } from "@/company/database";
import { tableState } from "@/company/table-state";
import { companyTables } from "@/company/tables";
import { costBook } from "@/data/costs";
import { drivers } from "@/data/drivers";
import { hauls } from "@/data/hauls";
import { invoices } from "@/data/invoices";
import { offers } from "@/data/offers";
import { pastTrips } from "@/data/pastTrips";
import { inbox } from "@/data/inbox";
import { people } from "@/data/people";
import { trucks } from "@/data/trucks";
import { HOUR, type Instant } from "@/lib/clock";
import type { Driver, Truck } from "@/lib/fleet";
import type { Haul, Invoice } from "@/lib/haul";
import type { PastTrip } from "@/lib/lanes";
import type { Mail } from "@/lib/mail";
import { database, postgresState, sharedStore } from "@/lib/shared-state";
import type { CostBook, Offer } from "@/lib/trip";
import { checkReading } from "./ai/checkReading";

export type Role = "manager" | "dispatcher" | "driver";
export type Person = { id: string; name: string; role: Role; driverId: string | null };
export type Booking = { id: string; offerId: string; truckId: string; bookedBy: string; bookedAt: Instant };

/** This week's trips and every invoice. They change together. */
export type Books = { hauls: Haul[]; invoices: Invoice[] };

/** All data goes through here: in memory, on the one row of the public demo or on a company's own tables. */
export interface Store {
  people(): Promise<Person[]>;
  trucks(): Promise<Truck[]>;
  drivers(): Promise<Driver[]>;
  offers(): Promise<Offer[]>;
  addOffer(offer: Omit<Offer, "id">): Promise<Offer>;
  mails(): Promise<Mail[]>;
  /** False when this email is here already. */
  addMail(mail: Mail): Promise<boolean>;
  closeMail(id: string): Promise<boolean>;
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

export type Data = {
  people: Person[];
  trucks: Truck[];
  drivers: Driver[];
  offers: Offer[];
  mails: Mail[];
  bookings: Booking[];
  costs: CostBook;
  pastTrips: PastTrip[];
  books: Books;
  /** Loads and bookings share one row of numbers. */
  lastNumber: number;
};

export const FIRST_NUMBER = 4200;
const MAIL_KEPT = 30 * 24 * HOUR;

const exampleMails = () => inbox.map(({ reading, ...email }): Mail => ({ ...email, ...checkReading(reading, email.text), isDone: false }));

export const seed = (): Data => ({
  people, trucks, drivers, pastTrips, offers: [...offers], mails: exampleMails(), bookings: [], costs: structuredClone(costBook), books: structuredClone<Books>({ hauls, invoices }), lastNumber: FIRST_NUMBER,
});

export function createMemoryStore(state = seed()): Store {
  const nextNumber = () => (state.lastNumber += 1);

  return {
    people: async () => state.people,
    trucks: async () => state.trucks,
    drivers: async () => state.drivers,
    offers: async () => state.offers,
    addOffer: async (offer) => {
      const added = { ...offer, id: `L-${nextNumber()}` };
      state.offers = [...state.offers, added];
      return added;
    },
    mails: async () => state.mails,
    addMail: async (mail) => {
      if (state.mails.some(({ id }) => id === mail.id)) return false;
      state.mails = [...state.mails.filter(({ receivedAt }) => receivedAt > mail.receivedAt - MAIL_KEPT), mail];
      return true;
    },
    closeMail: async (id) => {
      const isOpen = state.mails.some((mail) => mail.id === id && !mail.isDone);
      state.mails = state.mails.map((mail) => (mail.id === id ? { ...mail, isDone: true } : mail));
      return isOpen;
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
    pastTrips: async () => state.pastTrips,
    books: async () => state.books,
    changeBooks: async (change) => {
      const draft = structuredClone(state.books);
      const result = change(draft);
      state.books = draft;
      return result;
    },
  };
}

/** The methods that change nothing. */
export const READS = ["people", "trucks", "drivers", "offers", "mails", "bookings", "costs", "pastTrips", "books"] as const;

function openStore(): Store {
  const [company, demo] = [companyDatabase(), database()];
  if (company) return sharedStore(tableState(company, companyTables), createMemoryStore, READS);
  return demo ? sharedStore(postgresState(demo, seed), createMemoryStore, READS) : createMemoryStore();
}

// Kept on globalThis, so pages and API routes share one copy and a hot reload does not lose bookings.
const shared = globalThis as typeof globalThis & { haldenStore?: Store };

export const getStore = (): Store => (shared.haldenStore ??= openStore());

/** Tests start from fresh data. */
export const resetStore = () => {
  shared.haldenStore = createMemoryStore();
};
