import type { ReactNode } from "react";

export type Figure = { icon: ReactNode; name: string; value: ReactNode; /** What stands after the value in small type: a unit or a total. */ rest?: ReactNode };

type PageHeadProps = { title: string; note?: ReactNode; figures?: Figure[]; children?: ReactNode };

/** The sentence a page opens with, up to three figures beside it, and what can be done here. */
export function PageHead({ title, note, figures, children }: PageHeadProps) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {figures && (
        <dl className="figures">
          {figures.map(({ icon, name, value, rest }) => <div key={name}><i>{icon}</i><dt>{name}</dt><dd>{value}{rest && <small>{rest}</small>}</dd></div>)}
        </dl>
      )}
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

type TileProps = { icon: ReactNode; title: ReactNode; /** What stands at the right end of the title. */ side?: ReactNode; /** The content reaches the edges, as a map does. */ isFlush?: boolean; className?: string; children: ReactNode };

/** A gray tray with a white sheet in it. Every block outside the map is one. */
export function Tile({ icon, title, side, isFlush, className, children }: TileProps) {
  return (
    <section className={className ? `tile ${className}` : "tile"}>
      <header><i>{icon}</i><h2>{title}</h2>{side && <div>{side}</div>}</header>
      <div className="tile-body" data-flush={isFlush || undefined}>{children}</div>
    </section>
  );
}

/** Figures with nothing to explain, each on a white sheet of its own. */
export function FigureTiles({ figures }: { figures: Figure[] }) {
  return (
    <dl className="tiles">
      {figures.map(({ icon, name, value, rest }) => <div key={name}><dt>{name}</dt><i>{icon}</i><dd>{value}{rest && <small>{rest}</small>}</dd></div>)}
    </dl>
  );
}

/** Short facts, one per line: the name on the left, the value on the right. */
export function Facts({ rows }: { rows: [name: string, value: ReactNode][] }) {
  return (
    <dl className="facts">
      {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

/** The facts on a card that lies over a map, each on a gray bar with its icon. */
export function CardFacts({ rows }: { rows: [icon: ReactNode, name: string, value: ReactNode][] }) {
  return <dl>{rows.map(([icon, name, value]) => <div key={name}>{icon}<dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
