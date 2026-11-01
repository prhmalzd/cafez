export function AnalyticsChart({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return <><div className="chart" aria-label="نمودار بازدید چهارده روز اخیر">{values.map((value, index) => <div className="chart-bar" key={index} style={{ height: `${Math.max(value > 0 ? 6 : 0, (value / max) * 100)}%` }} title={`${value.toLocaleString("fa-IR")} بازدید`} />)}</div><div className="chart-labels"><span>۱۴ روز پیش</span><span>امروز</span></div></>;
}
