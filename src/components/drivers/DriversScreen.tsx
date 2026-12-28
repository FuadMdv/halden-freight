"use client";

import { BedDouble, Gauge, Truck, Warehouse } from "lucide-react";
import { useState } from "react";
import type { DriverRow } from "@/server/views";
import { PageHead, Tile } from "../ui";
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

  const tabs = (
    <div className="tabs">
      <button aria-pressed={!isYardOpen} onClick={() => setYardOpen(false)}>On the road</button>
      <button aria-pressed={isYardOpen} onClick={() => setYardOpen(true)}>At the yard</button>
    </div>
  );

  return (
    <>
      <PageHead
        title={short ? `${short} ${short === 1 ? "driver needs" : "drivers need"} a rest before home` : "Every driver can get home today"}
        note="A driver may be at the wheel for 11 hours, then has to rest for 10."
        figures={[
          { icon: <Truck />, name: "On the road", value: onRoad.length },
          { icon: <BedDouble />, name: "Need a rest", value: short },
          { icon: <Warehouse />, name: "At the yard", value: atYard.length },
        ]}
      />
      <div className="drivers">
        <Tile icon={<Gauge />} title="Hours at the wheel today" side={tabs}>
          <HoursChart drivers={listed} openId={open.id} onOpen={setOpenId} />
        </Tile>
        <DriverDetails driver={open} />
      </div>
    </>
  );
}
