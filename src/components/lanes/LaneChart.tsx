import type { CSSProperties } from "react";
import type { Lane } from "@/lib/lanes";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import { laneId } from "./LanesScreen";

const STEP = 500;

type LaneChartProps = { lanes: Lane[]; chosen: string; onChoose: (id: string) => void };

/** Best lane first. The hatched column is what the load paid, the solid one is what was left for us. */
export function LaneChart({ lanes, chosen, onChoose }: LaneChartProps) {
  const top = Math.ceil(Math.max(...lanes.map((lane) => Math.max(lane.averagePay, lane.averageGain))) / STEP) * STEP;
  const bottom = Math.min(0, ...lanes.map((lane) => lane.averageGain));
  const share = (amount: number) => `${(Math.abs(amount) / (top - bottom)) * 100}%`;
  const marks = Array.from({ length: Math.floor(top / 1000) + 1 }, (_, i) => i * 1000);

  return (
    <section className="lane-chart" style={{ "--zero": share(bottom) } as CSSProperties}>
      <p className="lane-legend"><span data-kind="pay">An average trip paid</span><span data-kind="gain">Earned over going empty</span></p>
      <div className="lane-plot">
        <div className="lane-marks" aria-hidden="true">
          {marks.map((amount) => <span key={amount} style={{ bottom: `calc(var(--zero) + ${share(amount)})` }}>{dollars(amount)}</span>)}
        </div>
        <p className="lane-titles" aria-hidden="true">From<br />To</p>
        {lanes.map((lane) => (
          <button key={laneId(lane)} aria-pressed={laneId(lane) === chosen} onClick={() => onChoose(laneId(lane))}>
            <span className="lane-columns">
              <i data-kind="pay" style={{ "--size": share(lane.averagePay) } as CSSProperties} />
              <i data-kind="gain" data-loss={lane.averageGain < 0 || undefined} style={{ "--size": share(lane.averageGain) } as CSSProperties} />
              <span className="lane-tip" style={{ bottom: `calc(var(--zero) + ${share(lane.averagePay)} + 8px)` }}>Paid {dollars(lane.averagePay)}</span>
            </span>
            <span className="lane-name"><span>{placeName(lane.from)}</span> <span><i>to </i>{placeName(lane.to)}</span></span>
            <b className={lane.averageGain < 0 ? "bad" : undefined}>{signed(lane.averageGain)}</b>
          </button>
        ))}
      </div>
    </section>
  );
}
