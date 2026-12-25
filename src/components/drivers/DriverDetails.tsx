import { duration, MINUTE, NOW, timeOfDay, when } from "@/lib/clock";
import type { DriverRow } from "@/server/views";

const DUTY = { drive: "Driving", work: "At a dock or in the yard", off: "Break" } as const;

/** What is left of a driver's day, and what the day was so far. */
export function DriverDetails({ driver: { log, day, home } }: { driver: DriverRow }) {
  return (
    <div className="driver">
      <dl>
        {home && <div><dt>Home{home.needsRest && ", after a 10-hour rest"}</dt><dd>{when(home.homeAt)}</dd></div>}
        <div><dt>Day ends</dt><dd>{day.windowEndsAt ? when(day.windowEndsAt) : "Not started"}</dd></div>
        <div><dt>Left this week</dt><dd>{duration(day.weekLeft)}</dd></div>
      </dl>
      <table className="table">
        <thead><tr><th>Today so far</th><th>From</th><th className="num">Lasted</th></tr></thead>
        <tbody>
          {log.map(({ kind, from, to }) => (
            <tr key={from}><td>{DUTY[kind]}</td><td>{timeOfDay(from)}</td><td className="num">{duration((Math.min(to, NOW) - from) / MINUTE)}</td></tr>
          ))}
          {!log.length && <tr><td colSpan={3} className="quiet">Nothing yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
