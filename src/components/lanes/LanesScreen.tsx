"use client";

import { useState } from "react";
import { shortDate } from "@/lib/clock";
import type { Lane } from "@/lib/lanes";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { LaneMonth } from "@/server/views";
import { PageHead } from "../ui";
import { LaneChart } from "./LaneChart";

export const laneId = ({ from, to }: Lane) => `${from}-${to}`;
const laneName = ({ from, to }: Lane) => `${placeName(from)} to ${placeName(to)}`;

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

/** Which lanes are worth driving again? */
export function LanesScreen({ months }: { months: LaneMonth[] }) {
  const [month, setMonth] = useState(months[0].month);
  const { lanes } = months.find((m) => m.month === month) ?? months[0];
  const topPay = lanes.reduce((a, b) => (b.averagePay > a.averagePay ? b : a));
  const [chosenId, setChosenId] = useState(laneId(topPay));
  const chosen = lanes.find((lane) => laneId(lane) === chosenId) ?? topPay;
  const rank = lanes.indexOf(topPay);

  return (
    <>
      <PageHead
        title={`${laneName(lanes[0])} earned the most`}
        note={rank === 0 ? "It also had the highest pay." : `The lane with the highest pay, ${laneName(topPay)}, came ${ORDINALS[rank]}.`}
      >
        <div className="tabs">
          {months.map((m) => <button key={m.month} aria-pressed={m.month === month} onClick={() => setMonth(m.month)}>{m.month}</button>)}
        </div>
      </PageHead>
      <div className="lanes">
        <LaneChart lanes={lanes} chosen={laneId(chosen)} onChoose={setChosenId} />
        <LaneDetails lane={chosen} />
      </div>
    </>
  );
}

function LaneDetails({ lane }: { lane: Lane }) {
  return (
    <section className="lane">
      <h2>{laneName(lane)}</h2>
      <table className="table">
        <thead><tr><th>Trip</th><th className="num">Paid</th><th className="num">Earned</th></tr></thead>
        <tbody>
          {lane.trips.map((trip) => (
            <tr key={trip.id}>
              <td>{shortDate(trip.closedAt)}</td>
              <td className="num">{dollars(trip.pays)}</td>
              <td className={trip.gain < 0 ? "num bad" : "num"}>{signed(trip.gain)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
