/**
 * A bar chart that is also a plain table: every bar has its label and value in text.
 * `rows` is a list of { key, label, count }. All bars share one scale and start at zero.
 */
export default function BarTable({ caption, labelHeading, countHeading, rows }) {
  const highest = Math.max(1, ...rows.map((row) => row.count))
  return (
    <table className="w-full max-w-2xl">
      <caption className="mb-4 text-left text-xl font-semibold">{caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{labelHeading}</th>
          <th scope="col">{countHeading}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row" className="w-32 py-1 pr-4 text-left font-normal break-words sm:w-44">
              {row.label}
            </th>
            <td className="border-l border-stone-300 py-1">
              <div className="flex items-center gap-2">
                {row.count > 0 && (
                  <div
                    aria-hidden="true"
                    className="h-4 rounded-r-sm bg-teal-700"
                    style={{ width: `${(row.count / highest) * 85}%` }}
                  />
                )}
                <span
                  className={`tabular-nums ${row.count === 0 ? 'pl-2 text-stone-600' : ''}`}
                >
                  {row.count}
                </span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
