import type { CSSProperties } from "react";
import { duration, MINUTE, now, when } from "@/lib/clock";
import { placeName } from "@/lib/places";
import type { BoardRow } from "@/server/views";

/** Will the truck be back before its next load leaves? One line from now to the later of the two. */
export function SpareTime({ row }: { row: BoardRow }) {
  const { homeAt, nextOut, segments } = row;
  const end = Math.max(homeAt, nextOut?.leavesAt ?? homeAt);
  const at = (instant: number) => `${((instant - now()) / (end - now())) * 100}%`;
  const spare = nextOut && (nextOut.leavesAt - homeAt) / MINUTE;

  return (
    <section className="spare">
      <h2>{nextOut ? `Next load, to ${placeName(nextOut.to)}` : "The way home"}</h2>
      <p>
        <strong className={row.isLate ? "bad" : undefined}>{duration(spare === null ? (homeAt - now()) / MINUTE : Math.abs(spare))}</strong>
        {spare === null ? "until the truck is back" : spare >= 0 ? "to spare at the yard" : "too late for it"}
      </p>
      <span className="spare-home" style={{ "--home": at(homeAt) } as CSSProperties}>Back {when(homeAt)}</span>
      <div className="spare-line">
        {segments.map(({ kind, from, to }) => <i key={from} data-kind={kind} style={{ left: at(from), width: `calc(${at(to)} - ${at(from)})` }} />)}
      </div>
      <footer><span>Now</span>{nextOut && <span>Leaves {when(nextOut.leavesAt)}</span>}</footer>
    </section>
  );
}
