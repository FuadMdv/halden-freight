import Link from "next/link";
import { when } from "@/lib/clock";
import { EMPTY_WAY, type Comparison } from "@/lib/compare";
import { dollars, signed } from "@/lib/money";
import { placeName } from "@/lib/places";
import type { Ledger, RunnablePlan, Trip } from "@/lib/trip";

type Column = { id: string | null; title: string; from: string; to: string; trip: Trip; gain: number | null };

const loadColumn = (title: string, { offer, trip, gain }: RunnablePlan): Column =>
  ({ id: offer.id, title, from: placeName(offer.from), to: placeName(offer.to), trip, gain });

/** Empty, the highest rate and the best earner. A load picked from the list takes the place of the highest rate. */
export function ledgerColumns({ empty, highestRate, bestEarner }: Comparison, picked: RunnablePlan | null): Column[] {
  const columns: Column[] = [{ id: null, title: "Go empty", from: placeName(empty.legs[0].from), to: "Columbus", trip: empty, gain: null }];
  const isSame = highestRate !== null && highestRate.offer.id === bestEarner?.offer.id;
  const isOther = picked && picked.offer.id !== highestRate?.offer.id && picked.offer.id !== bestEarner?.offer.id;

  if (isOther) columns.push(loadColumn("This load", picked));
  else if (highestRate && !isSame) columns.push(loadColumn("Highest rate", highestRate));
  if (bestEarner) columns.push(loadColumn(isSame ? "Pays and earns the most" : "Earns the most", bestEarner));
  return columns;
}

const LINES: { name: string; amount: (ledger: Ledger) => number }[] = [
  { name: "Load pays", amount: (l) => l.pays },
  { name: "Fuel", amount: (l) => l.fuel },
  { name: "Driver", amount: (l) => l.driver },
  { name: "Truck wear", amount: (l) => l.wear },
  { name: "Night out", amount: (l) => l.nights },
  { name: "Next load missed", amount: (l) => l.missedLoad },
];

/** The bill of each way home, line by line. The name of a column opens that way. */
export function TripLedger({ truckId, columns, chosen }: { truckId: string; columns: Column[]; chosen: string | null }) {
  const cell = (column: Column) => ({ key: column.id ?? EMPTY_WAY, "data-chosen": column.id === chosen || undefined });
  return (
    <table className="ledger">
      <thead>
        <tr>
          <td />
          {columns.map((column) => {
            const { key, ...marked } = cell(column);
            return (
              <th key={key} {...marked} scope="col">
                <Link href={`/loads/${key}?truck=${truckId}`} scroll={false} aria-current={column.id === chosen || undefined}>{column.title}</Link>
                <small>{column.from}<br />to {column.to}</small>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {LINES.map(({ name, amount }) => (
          <tr key={name}>
            <th scope="row">{name === "Fuel" ? <Link href="/costs">{name}</Link> : name}</th>
            {columns.map((column) => {
              const { key, ...marked } = cell(column);
              const money = amount(column.trip.ledger);
              return <td key={key} {...marked} className={money === 0 ? "quiet" : name === "Next load missed" ? "bad" : undefined}>{dollars(money)}</td>;
            })}
          </tr>
        ))}
        <tr className="ledger-sum">
          <th scope="row">Trip earns</th>
          {columns.map((column) => {
            const { key, ...marked } = cell(column);
            return <td key={key} {...marked}><b>{dollars(column.trip.ledger.result)}</b></td>;
          })}
        </tr>
        <tr>
          <th scope="row">Home</th>
          {columns.map((column) => {
            const { key, ...marked } = cell(column);
            return <td key={key} {...marked}>{when(column.trip.homeAt)}</td>;
          })}
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Profit over empty</th>
          {columns.map((column) => {
            const { key, ...marked } = cell(column);
            return <td key={key} {...marked} className={column.gain === null ? "quiet" : column.gain > 0 ? "good" : "bad"}>{signed(column.gain ?? 0)}</td>;
          })}
        </tr>
      </tfoot>
    </table>
  );
}
