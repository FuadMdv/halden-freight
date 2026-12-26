"use client";

import { useState } from "react";
import type { DriverRow } from "@/server/views";
import { PageHead } from "../ui";
import { DriverDetails } from "./DriverDetails";
import { HoursChart } from "./HoursChart";

/** Who can still get home today? */
export function DriversScreen({ drivers }: { drivers: DriverRow[] }) {
  const onRoad = drivers.filter((d) => d.home);
  const atYard = drivers.filter((d) => !d.home);
  const [isYardOpen, setYardOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const listed = isYardOpen ? atYard : onRoad;
  const open = listed.find((d) => d.id === openId) ?? listed[0];
  const short = onRoad.filter((d) => d.home?.needsRest).length;

  return (
    <>
      <PageHead
        title={short ? `${short} ${short === 1 ? "driver needs" : "drivers need"} a rest before home` : "Every driver can get home today"}
      >
        <div className="tabs">
          <button aria-pressed={!isYardOpen} onClick={() => setYardOpen(false)}>{onRoad.length} on the road</button>
          <button aria-pressed={isYardOpen} onClick={() => setYardOpen(true)}>{atYard.length} at the yard</button>
        </div>
      </PageHead>
      <div className="drivers">
        <HoursChart drivers={listed} openId={open.id} onOpen={setOpenId} />
        <DriverDetails driver={open} />
      </div>
    </>
  );
}
