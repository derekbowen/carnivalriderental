import Link from "next/link";

export interface PriceRow { id: string; href: string; name: string; /** "15 out there" */ count: string; price: string }

const SHOWN = 6;
/** Kind, how many are out there, what they go for. Six rows, the rest one click away. The caller says whose prices they are. */
export function PriceBoard({ rows, className = "" }: { rows: PriceRow[]; className?: string }) {
  const row = (r: PriceRow) => (
    <li key={r.id}>
      <Link href={r.href} className="group flex items-baseline justify-between gap-4 px-5 py-3">
        <span><span className="font-bold group-hover:underline">{r.name}</span> <span className="block text-sm text-muted sm:ml-2 sm:inline">{r.count}</span></span>
        <strong className="shrink-0 text-right">{r.price}</strong>
      </Link>
    </li>
  );
  const more = rows.length - SHOWN;
  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`}>
      <ul className="divide-y divide-line">{rows.slice(0, SHOWN).map(row)}</ul>
      {more > 0 && (
        <details className="border-t border-line">
          <summary className="cursor-pointer px-5 py-3 font-semibold">{more} more kind{more === 1 ? "" : "s"}</summary>
          <ul className="divide-y divide-line border-t border-line">{rows.slice(SHOWN).map(row)}</ul>
        </details>
      )}
    </div>
  );
}

/** One kind: what it goes for and how many are out there, side by side under a page's title. */
export function PriceFacts({ title, facts, note, testId, className = "", children }: { title: string; facts: [label: string, value: string][]; note: string; testId: string; className?: string; children?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-5 ${className}`} aria-label={title} data-testid={testId}>
      <h2 className="font-sans text-base font-bold tracking-normal">{title}</h2>
      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
        {facts.map(([label, value]) => <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="text-2xl font-extrabold">{value}</dd></div>)}
      </dl>
      {children}
      <p className="mt-3 text-sm text-muted">{note}</p>
    </section>
  );
}
