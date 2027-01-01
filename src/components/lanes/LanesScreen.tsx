"use client";

import { ChartColumn, HandCoins, Route, TrendingDown, Truck } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { now, shortDate } from "@/lib/clock";
import type { Lane } from "@/lib/lanes";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import { oneWay } from "@/lib/route";
import type { LaneMonth } from "@/server/views";
import { PageHead, Tile } from "../ui";
import { LaneChart } from "./LaneChart";

// The map library needs a browser.
const LaneMap = dynamic(() => import("./LaneMap").then((m) => m.LaneMap), { ssr: false });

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

  const tabs = (
    <div className="tabs">
      {months.map((m) => <button key={m.month} aria-pressed={m.month === month} onClick={() => setMonth(m.month)}>{m.month}</button>)}
    </div>
  );

  return (
    <>
      <PageHead
        title={`${laneName(lanes[0])} earned the most`}
        note={rank === 0 ? "It also had the highest pay." : `The lane with the highest pay, ${laneName(topPay)}, came ${ORDINALS[rank]}.`}
        figures={[
          { icon: <Truck />, name: `Trips in ${month}`, value: lanes.reduce((sum, lane) => sum + lane.trips.length, 0) },
          { icon: <TrendingDown />, name: "Lost money", value: lanes.filter((lane) => lane.averageGain < 0).length, rest: `/${lanes.length}` },
          { icon: <HandCoins />, name: "Best lane", value: signed(lanes[0].averageGain) },
        ]}
      />
      <div className="lanes">
        <Tile icon={<ChartColumn />} title="An average trip on each lane" className="lanes-chart" side={tabs}>
          <LaneChart lanes={lanes} chosen={laneId(chosen)} onChoose={setChosenId} />
        </Tile>
        <LaneDetails lane={chosen} />
      </div>
    </>
  );
}

/** The chosen lane on the map, and every trip we made on it. */
function LaneDetails({ lane }: { lane: Lane }) {
  const { from, to } = lane;
  const way = useMemo(() => oneWay(from, to, now()), [from, to]);
  return (
    <Tile icon={<Route />} title={laneName(lane)} side={`${way.legs[0].route.miles} mi`} className="lane" isFlush>
      <div className="stage"><LaneMap legs={way.legs} stops={way.stops} /></div>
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
    </Tile>
  );
}
