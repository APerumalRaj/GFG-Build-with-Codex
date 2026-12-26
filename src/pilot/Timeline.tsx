import { useEffect, useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { run } from './analysis'
import { alternatives } from './brief'
import { areas, rainfall, sumMM, type Scenario } from './model'

export function moment(s: Scenario, hour: number) {
  const q = { ...s, hour }
  const r = run(q)
  const options = alternatives(q, r)
  const actions = options.filter((x) => x.gain > 0 && x.gain === options[0].gain)
  return {
    hour,
    rain: sumMM(rainfall(q).slice(0, hour)),
    served: r.plan.served,
    missing: r.shortfall,
    unmet: r.plan.unmet,
    access: r.groups.map((g) => g.options),
    action: actions.length
      ? actions[0].name +
        ' → +' +
        actions[0].gain +
        ' assignments' +
        (actions[0].worse.length ? ' · Fewer in ' + actions[0].worse.join(', ') : '')
      : 'No tested increase improves total coverage',
  }
}
type Record = ReturnType<typeof moment>
export function Timeline({ s, jump }: { s: Scenario; jump: (h: number) => void }) {
  const [records, setRecords] = useState<Record[]>([])
  const [hour, setHour] = useState(s.hour)
  useEffect(() => {
    let index = 0
    const rows: Record[] = []
    function work() {
      rows.push(moment(s, index++))
      if (index > 24) {
        setRecords(rows)
        return
      }
      handle = setTimeout(work, 0)
    }
    let handle = setTimeout(work, 20)
    return () => clearTimeout(handle)
  }, [s])
  const changes = useMemo(
    () =>
      records.filter(
        (row, h) =>
          !h ||
          row.served !== records[h - 1].served ||
          row.unmet.some((v, i) => v !== records[h - 1].unmet[i]) ||
          row.access.some((v, i) => s.demand[i] > 0 && (v === 0) !== (records[h - 1].access[i] === 0)),
      ),
    [records, s],
  )
  const row = records[hour]
  if (!row) return <p role="status">Checking the same requests across 25 snapshots…</p>
  return (
    <>
      {s.source === 'dec15' && (
        <p className="flagNote hot">
          The default 2015 screen misses a reported flood. Open access in the replay does not establish real
          conditions.
        </p>
      )}
      <p>
        The first column is the start. Each later column adds one exercise hour. Select a change below to
        compare who still has access. The same requests start each snapshot. No trips are carried forward.
      </p>
      <div className="timeGrid">
        <div className="timeLegend">
          <span>Area</span>
          <span>
            <b>0</b>
            <b>6</b>
            <b>12</b>
            <b>18</b>
            <b>24</b>
          </span>
        </div>
        {areas.map((a, i) => (
          <div className="timeLineRow" key={a.name}>
            <span>{a.name}</span>
            <div
              aria-label={
                a.name +
                ' at hour ' +
                hour +
                ' · ' +
                row.access[i] +
                ' eligible centres, ' +
                row.unmet[i] +
                ' unassigned'
              }
            >
              {records.map((r) => (
                <i
                  key={r.hour}
                  title={
                    'Hour ' +
                    r.hour +
                    ' · ' +
                    r.access[i] +
                    ' eligible centres, ' +
                    r.unmet[i] +
                    ' unassigned'
                  }
                  className={
                    (s.demand[i] === 0 ? 'idle' : r.access[i] === 0 ? 'lost' : r.unmet[i] ? 'some' : 'all') +
                    (hour === r.hour ? ' current' : '')
                  }
                />
              ))}
            </div>
          </div>
        ))}
        <div className="timeLegend">
          <label htmlFor="review-hour">Hour {hour}</label>
          <input
            id="review-hour"
            type="range"
            min="0"
            max="24"
            value={hour}
            onChange={(e) => setHour(+e.target.value)}
          />
        </div>
      </div>
      <div className="mapKey">
        <span>
          <i className="all" />
          Assigned
        </span>
        <span>
          <i className="some" />
          Shortfall
        </span>
        <span>
          <i className="lost" />
          No eligible centre
        </span>
        <span>
          <i className="idle" />
          No requests
        </span>
      </div>
      <div className="hourReview">
        <h3>
          Hour {hour} · {row.rain} mm · {row.served} assigned
        </h3>
        <p>
          {row.missing
            ? row.unmet
                .flatMap((n, i) =>
                  n
                    ? [
                        areas[i].name +
                          ' · ' +
                          n +
                          ' unassigned' +
                          (row.access[i] ? '' : ' (no eligible centre)'),
                      ]
                    : [],
                )
                .join('. ')
            : 'All exercise requests assigned.'}
        </p>
        <p>{row.action}. Each comparison changes one centre.</p>
        <button className="pPrimary" onClick={() => jump(hour)}>
          View hour {hour} on map <ChevronRight />
        </button>
      </div>
      <h3>When assignments or access change</h3>
      {changes.map((r) => (
        <button
          key={r.hour}
          className="listRow"
          onClick={() => setHour(r.hour)}
          aria-pressed={hour === r.hour}
        >
          <span className="stretch">
            <b>
              Hour {r.hour} · {r.served} assigned
            </b>
            <small>
              {r.access.flatMap((n, i) => (n === 0 && s.demand[i] ? [areas[i].name] : [])).join(', ') ||
                'No group'}{' '}
              without an eligible centre
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
      <p>
        Planning comparisons only. A change here cannot establish a real evacuation deadline or show whether
        the same plan remains possible later.
      </p>
    </>
  )
}
