"use client";

import { Clock, Gauge, ListOrdered, PenLine } from "lucide-react";
import dynamic from "next/dynamic";
import { duration, MINUTE, when } from "@/lib/clock";
import { placeName } from "@/lib/places";
import { scheduleOf } from "@/lib/schedule";
import type { MyDelivery } from "@/server/haulViews";
import type { MyTripView } from "@/server/views";
import { PaperForm } from "../hauls/PaperForm";
import { FigureTiles, PageHead, Tile } from "../ui";

// The map library needs a browser.
const TripMap = dynamic(() => import("../map/TripMap").then((m) => m.TripMap), { ssr: false });

/** What does the driver do next? Rates and costs are not sent to this screen at all. */
export function MyTripScreen({ trip: { truckId, day, way, load, delivery } }: { trip: MyTripView }) {
  return (
    <>
      <PageHead
        title={load ? `${placeName(load.from)} to ${placeName(load.to)}` : "No load booked yet"}
        note={load ? `${load.broker}, ${load.pounds.toLocaleString("en-US")} pounds, ${way.miles} miles` : `This is the way straight home, ${way.miles} miles.`}
      />
      <div className="my-trip">
        <div className="stage"><TripMap truckId={truckId} legs={way.legs} stops={way.stops} /></div>
        <div className="stack">
          {delivery && <Delivery {...delivery} />}
          <Tile icon={<ListOrdered />} title="What comes next">
            <ol className="plan">
              {scheduleOf(way.timeline, way.stops).map(({ kind, title, from, to }) => (
                <li key={`${kind}-${from}`} data-kind={kind}>
                  <time>{when(from)}</time>
                  <span><b>{title}</b>{to > from && <small>{duration((to - from) / MINUTE)}</small>}</span>
                </li>
              ))}
            </ol>
          </Tile>
          <FigureTiles
            figures={[
              { icon: <Gauge />, name: "Driving left today", value: (day.drivingLeft / 60).toFixed(1), rest: " h" },
              { icon: <Clock />, name: "Day ends", value: day.windowEndsAt ? when(day.windowEndsAt) : "Not started" },
            ]}
          />
        </div>
      </div>
    </>
  );
}

/** The office cannot invoice the last load before this paper comes in. */
function Delivery({ id, to, customer, deliveredAt, paper }: MyDelivery) {
  return (
    <Tile icon={<PenLine />} title={paper ? `Paper from ${placeName(to)} is sent` : `Signed paper from ${placeName(to)}`} className="my-delivery">
      <p className="quiet">{paper ? `Signed by ${paper.signedBy}` : `${customer}, unloaded ${when(deliveredAt)}`}</p>
      {!paper && <PaperForm haulId={id} />}
    </Tile>
  );
}
