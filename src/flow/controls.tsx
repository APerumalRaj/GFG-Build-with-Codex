import { useRef, useEffect } from 'react'
import { X } from 'lucide-react'
import { WARNING } from '../engine'
import { NumberField } from '../pilot/Desk'
import { areas, defaults, type Setup } from './core'
export type Editor = { s: Setup; edit: (patch: Partial<Setup>) => void }
export function field(label: string, value: number, max: number, set: (v: number) => void, min = 0) {
  return (
    <label key={label}>
      {label}
      <NumberField name={label} value={value} set={set} min={min} max={max} />
    </label>
  )
}
type Scalar = { [K in keyof Setup]: Setup[K] extends number ? K : never }[keyof Setup]
const sections: [string, string, [Scalar, string, number, number?][]][] = [
  [
    'Rain & surface',
    'The manual burst peaks near 60% of its duration. Prior rain affects infiltration. Scale adjusts the next 48 hours.',
    [
      ['scale', 'Rain scale %', 200, 10],
      ['impervious', 'Base impervious %', 100],
      ['absorb', 'Soil loss mm/h', 60],
      ['wetness', 'Soil saturation %', 100],
      ['storage', 'Land storage mm', 100],
      ['pond', 'Pond storage mm', 1500],
      ['mobility', 'Excess moved per step %', 95],
    ],
  ],
  [
    'Drainage',
    'V5 limits intake across each inlet cell. The mapped network is partial. Background drainage is an assumed loss at every land cell. The outlet factor limits background flow and recorded outlets.',
    [
      ['inlet', 'V5 inlet limit mm/h', 150],
      ['bypass', 'Background mm/h', 50],
      ['rough', 'Manning n × 1,000', 80, 10],
      ['outfall', 'Outlet availability %', 100],
    ],
  ],
  [
    'Travel & access',
    'Trips are hypothetical vehicle trips in one hour. School and office traffic flows to A and D respectively. Travel reductions are possible policies for review.',
    [
      ['school', 'School trips/h', 30000],
      ['office', 'Office trips/h', 30000],
      ['through', 'Load multiplier %', 500],
      ['schoolCut', 'School trip cut %', 100],
      ['officeCut', 'Office trip cut %', 100],
      ['limit', 'One-way limit min', 180, 1],
    ],
  ],
  [
    'People & logistics',
    'Projected population is adjusted uniformly. Meals and water apply to all potential transfers, including those outside shelters.',
    [
      ['daytime', 'Extra people %', 200],
      ['move', 'Transfer share %', 100],
      ['uptake', 'Shelter uptake %', 100],
      ['assist', 'Assistance share %', 100],
      ['days', 'Supply days', 14, 1],
      ['litres', 'Drinking L/person/day', 30, 1],
      ['meals', 'Meals/person/day', 8, 1],
      ['fleet', 'Available vehicles', 500],
      ['seats', 'Seats per vehicle', 100, 1],
      ['cycle', 'Round trip min', 480, 5],
    ],
  ],
]
export function Settings({ s, edit, close }: Editor & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog className="fDialog" ref={ref} onClose={close}>
      <div className="fLine">
        <h2>Scenario inputs</h2>
        <button onClick={close} aria-label="Close inputs">
          <X />
        </button>
      </div>
      <p>{WARNING} Whole numbers update this exercise immediately. Settings do not train the model.</p>
      {!s.feed && (
        <div className="fFields">
          {field('Prior 48 h mm', s.prior, 1000, (v) => edit({ prior: v }))}
          {!s.replay && field('Burst strength', s.delayPeak, 9, (v) => edit({ delayPeak: v }))}
        </div>
      )}
      {sections.map(([title, note, fields]) => (
        <section key={title}>
          <h3>{title}</h3>
          <p>{note}</p>
          <div className="fFields">
            {fields
              .filter(([k]) => k !== 'inlet' || s.drainMode !== 'legacy')
              .map(([key, name, max, min]) => field(name, s[key], max, (v) => edit({ [key]: v }), min))}
          </div>
        </section>
      ))}
      <section>
        <h3>Hypothetical shelter places</h3>
        <p>Set zero to close. Critical or mapped water cells are excluded automatically.</p>
        <div className="fFields">
          {s.capacity.map((v, j) =>
            field('Centre ' + 'ABCD'[j], v, 20000, (a) =>
              edit({ capacity: s.capacity.map((b, i) => (i === j ? a : b)) }),
            ),
          )}
        </div>
      </section>
      <section>
        <h3>Manual transfer counts</h3>
        <p>
          Check only areas with an exercise headcount. Overrides replace the transfer share, including when the
          count is zero.
        </p>
        <div className="fFields">
          {s.override.map((v, i) => {
            const set = (a: number) => edit({ override: s.override.map((b, j) => (i === j ? a : b)) })
            return (
              <div key={i}>
                <label className="fInline">
                  <input type="checkbox" checked={v >= 0} onChange={() => set(v >= 0 ? -1 : 0)} />
                  {areas[i].name}
                </label>
                {v >= 0 && <NumberField name={'Count ' + areas[i].name} value={v} set={set} max={99999} />}
              </div>
            )
          })}
        </div>
      </section>
      <div className="fLine">
        <button onClick={() => edit(defaults())}>Reset scenario</button>
        <button className="fPrimary" onClick={close}>
          View changes
        </button>
      </div>
    </dialog>
  )
}
export function download(name: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
  a.download = 'CrisisRoute-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
