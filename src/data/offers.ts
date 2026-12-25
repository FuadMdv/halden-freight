import { localTime } from "@/lib/clock";
import type { PlaceId } from "@/lib/places";
import type { Offer, Trailer } from "@/lib/trip";

type Hours = [day: 16 | 17 | 18, opens: string, closes: string];
const hours = ([day, opens, closes]: Hours) => ({
  opens: localTime(`2026-12-${day}`, opens),
  closes: localTime(`2026-12-${day}`, closes),
});

const offer = (id: string, broker: string, from: PlaceId, to: PlaceId, pays: number, trailer: Trailer, pounds: number, pickup: Hours, delivery: Hours): Offer =>
  ({ id, broker, from, to, pays, trailer, pounds, pickup: hours(pickup), delivery: hours(delivery) });

/** What brokers offer near the three empty trucks this afternoon. Times are Columbus time. */
export const offers: Offer[] = [
  offer("L-4101", "Tri-Rivers Logistics", "nashville", "toledo", 1960, "dry van", 38_200, [16, "15:00", "18:00"], [17, "09:00", "15:00"]),
  offer("L-4102", "Bluestem Freight", "nashville", "dayton", 1420, "dry van", 31_500, [16, "14:00", "17:00"], [17, "05:00", "11:00"]),
  offer("L-4103", "Carden and Low", "evansville", "columbus", 1240, "dry van", 27_800, [16, "15:00", "19:00"], [17, "06:00", "12:00"]),
  offer("L-4104", "Fairlane Brokerage", "nashville", "cleveland", 2150, "reefer", 40_100, [16, "15:00", "18:00"], [17, "08:00", "14:00"]),
  offer("L-4105", "Prairie Line", "nashville", "indianapolis", 890, "dry van", 22_400, [16, "14:00", "16:00"], [17, "07:00", "12:00"]),

  offer("L-4111", "Fairlane Brokerage", "milwaukee", "cleveland", 2080, "reefer", 41_000, [16, "16:00", "20:00"], [17, "10:00", "16:00"]),
  offer("L-4112", "Prairie Line", "chicago", "columbus", 1390, "reefer", 36_700, [16, "14:00", "17:30"], [17, "05:00", "10:00"]),
  offer("L-4113", "Bluestem Freight", "southBend", "dayton", 1010, "reefer", 29_300, [16, "12:00", "15:30"], [17, "06:00", "10:00"]),
  offer("L-4114", "Carden and Low", "chicago", "detroit", 1180, "reefer", 33_900, [16, "13:00", "15:00"], [17, "05:00", "09:00"]),

  offer("L-4121", "Tri-Rivers Logistics", "stLouis", "pittsburgh", 2240, "dry van", 39_600, [16, "14:00", "17:00"], [17, "09:00", "15:00"]),
  offer("L-4122", "Carden and Low", "stLouis", "columbus", 1610, "dry van", 35_200, [16, "14:00", "18:00"], [17, "07:00", "14:00"]),
  offer("L-4123", "Prairie Line", "springfield", "fortWayne", 1180, "dry van", 24_600, [16, "15:00", "17:00"], [17, "07:00", "11:00"]),
  offer("L-4124", "Bluestem Freight", "stLouis", "chicago", 760, "dry van", 18_900, [16, "14:00", "19:00"], [17, "06:00", "12:00"]),
];
