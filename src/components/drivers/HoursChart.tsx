import { duration } from "@/lib/clock";
import { LIMITS } from "@/lib/hours";
import { placeName } from "@/lib/places";
import type { DriverRow } from "@/server/views";
import { DriverDetails } from "./DriverDetails";

/** One stroke is a quarter of an hour of driving. */
const QUARTER = 15;
const SCALE = 14 * 60;
const MARKS = [0, 4, 8, 11];
const share = (minutes: number) => `${(minutes / SCALE) * 100}%`;
/** Whole strokes only, ending in the gap after the last one, so no stroke is cut in two colors. */
const strokes = (count: number) => `max(0px, ${share(count * QUARTER)} - 2px)`;
const quarters = (minutes: number) => Math.round(minutes / QUARTER);

type HoursChartProps = { drivers: DriverRow[]; openId: string | null; onOpen: (id: string) => void };

/** A line per driver: hours driven, hours to get home, and hours past the legal limit. A line opens the day of its driver. */
export function HoursChart({ drivers, openId, onOpen }: HoursChartProps) {
  return (
    <section className="hours">
      <p className="hours-legend"><span data-kind="driven">Driven</span><span data-kind="needed">To get home</span><span data-kind="over">Over the limit</span></p>
      <div className="hours-axis" aria-hidden="true">
        <span className="hours-scale">{MARKS.map((hour) => <span key={hour} style={{ left: share(hour * 60) }}>{hour * 60 === LIMITS.driving ? `${hour} h, limit` : `${hour} h`}</span>)}</span>
      </div>
      {drivers.map((driver) => (
        <div key={driver.id} className="hours-driver" data-open={driver.id === openId || undefined}>
          <HoursRow driver={driver} isOpen={driver.id === openId} onOpen={onOpen} />
          {driver.id === openId && <DriverDetails driver={driver} />}
        </div>
      ))}
    </section>
  );
}

type HoursRowProps = { driver: DriverRow; isOpen: boolean; onOpen: (id: string) => void };

function HoursRow({ driver: { id, name, truckId, place, day, home }, isOpen, onOpen }: HoursRowProps) {
  const needed = home?.driveMinutes ?? 0;
  const legal = Math.min(needed, day.drivingLeft);
  const short = needed - legal;
  return (
    <button className="hours-row" aria-expanded={isOpen} onClick={() => onOpen(id)}>
      <span className="hours-name"><b>{name}</b><small>{home ? `${truckId}, near ${placeName(place)}` : `Truck ${truckId}`}</small></span>
      <span className="hours-track">
        <i data-kind="allowed" style={{ width: strokes(quarters(day.driven + day.drivingLeft)) }} />
        <i data-kind="over" style={{ width: short ? strokes(Math.max(quarters(day.driven + needed), quarters(day.driven + legal) + 1)) : 0 }} />
        <i data-kind="needed" style={{ width: strokes(quarters(day.driven + legal)) }} />
        <i data-kind="driven" style={{ width: strokes(quarters(day.driven)) }} />
      </span>
      <span className={short ? "hours-left bad" : "hours-left"}>{short ? `${duration(short)} short` : `${duration(day.drivingLeft)} left`}</span>
    </button>
  );
}
