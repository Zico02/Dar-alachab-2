"use client";

import { useState } from "react";

/**
 * Small charts in plain HTML: one series each, so one colour (--ad-mark)
 * and no legend; the title says what is plotted. Every mark answers hover
 * and keyboard focus with its value, and every chart can be read as a table.
 */

export type Datum = { key: string; label: string; value: number; tip?: string };

/** a round step above the largest value, and the ticks up to it */
function scale(max: number) {
  if (max <= 0) return { top: 4, ticks: [0, 1, 2, 3, 4] };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const top = step * Math.ceil(max / step);
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return { top, ticks };
}

const compact = (n: number) => (n >= 10000 ? `${Math.round(n / 100) / 10}K` : n.toLocaleString("fr-FR"));

/** columns from a baseline, for values along time or along an order (days, hours) */
export function Columns({ data, format, unit, label }: { data: Datum[]; format: (n: number) => string; unit: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const { top, ticks } = scale(Math.max(0, ...data.map((d) => d.value)));
  const best = data.reduce((b, d, i) => (d.value > (data[b]?.value ?? -1) ? i : b), 0);
  // many columns: label one in a few, and the last one only if it has room
  const every = data.length > 16 ? Math.ceil(data.length / 8) : 1;
  const labelled = (i: number) => i % every === 0 || (i === data.length - 1 && i % every >= every / 2);

  return (
    <figure className="ad-chart">
      <div className="ad-cols" role="img" aria-label={label}>
        <div className="ad-grid" aria-hidden="true">
          {ticks.map((t) => <span key={t} style={{ bottom: `${(t / top) * 100}%` }}><i>{compact(t)}</i></span>)}
        </div>
        <div className="ad-cols-plot">
          {data.map((d, i) => (
            <div
              key={d.key} className={`ad-col${hover === i ? " is-hover" : ""}`} tabIndex={0}
              aria-label={`${d.label} : ${format(d.value)}`}
              onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            >
              <span className="ad-col-bar" style={{ height: `${(d.value / top) * 100}%` }}>
                {i === best && d.value > 0 && hover === null && <b className="ad-col-best">{format(d.value)}</b>}
              </span>
              {hover === i && (
                <span className="ad-tip" role="tooltip">
                  <b>{format(d.value)}</b>
                  <small>{d.tip ?? d.label}</small>
                </span>
              )}
              <em className={labelled(i) ? "ad-col-x" : "ad-col-x is-quiet"}>{d.label}</em>
            </div>
          ))}
        </div>
      </div>
      <Table data={data} format={format} unit={unit} />
    </figure>
  );
}

/** bars across, longest first, for a ranking (the fish) */
export function Bars({ data, format, unit, label }: { data: Datum[]; format: (n: number) => string; unit: string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <figure className="ad-chart">
      <ul className="ad-bars" aria-label={label}>
        {data.map((d) => (
          <li key={d.key} tabIndex={0} aria-label={`${d.label} : ${format(d.value)}`} title={d.tip}>
            <span className="ad-bars-name">{d.label}</span>
            <span className="ad-bars-track"><span className="ad-bars-bar" style={{ width: `${(d.value / max) * 100}%` }} /></span>
            <span className="ad-bars-value">{format(d.value)}<small>{total ? ` · ${Math.round((d.value / total) * 100)} %` : ""}</small></span>
          </li>
        ))}
      </ul>
      <Table data={data} format={format} unit={unit} />
    </figure>
  );
}

function Table({ data, format, unit }: { data: Datum[]; format: (n: number) => string; unit: string }) {
  return (
    <details className="ad-chart-table">
      <summary>Voir les chiffres</summary>
      <table>
        <thead><tr><th scope="col">&nbsp;</th><th scope="col">{unit}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.key}><th scope="row">{d.tip ?? d.label}</th><td>{format(d.value)}</td></tr>)}</tbody>
      </table>
    </details>
  );
}
