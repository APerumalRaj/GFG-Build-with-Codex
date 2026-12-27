import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus, Scan, Search, X, LocateFixed } from 'lucide-react'
import { W, H, nx, ny, water } from './hazard'
import { pop } from './priority'
import {
  buildings,
  geo,
  points,
  origins,
  edges,
  names,
  roadName,
  center,
  inside,
  grid,
  edgeAt,
  toPoint,
  type Plan,
} from './plan'
import type { XY } from '../pilot/model'
import type { Inputs } from './weather'
export const layers = ['Exposure', 'Population', 'Access', 'Traffic', 'Checks'] as const
export type Layer = (typeof layers)[number]
export type Selection = { kind: 'area' | 'site' | 'road' | 'cell'; id: number; pt?: XY }
type Props = {
  s: Inputs
  r: Plan
  layer: Layer
  setLayer: (l: Layer) => void
  pick: Selection | null
  choose: (p: Selection | null) => void
}
const exposure = ['#e9eee8', '#fbe8a8', '#ffaf71', '#ec6250']
const density = ['#e9eff4', '#b7d7f1', '#699ad4', '#354a96']
const legends: Record<Layer, string[][]> = {
  Exposure: [
    ['#f4d87b', 'Watch'],
    ['#f6954f', 'High'],
    ['#cf3b32', 'Critical'],
    ['#264cbb', 'Assigned route'],
  ],
  Population: [
    ['#b7d7f1', '1–14'],
    ['#699ad4', '15–39'],
    ['#354a96', '40+ projected residents / cell'],
  ],
  Access: [
    ['#254cc5', 'Assigned route'],
    ['#df941f', 'Slower'],
    ['#ca3026', 'Excluded'],
  ],
  Traffic: [
    ['#279b82', 'Within capacity'],
    ['#ec9f24', 'Over 80%'],
    ['#dd3724', 'Over capacity'],
    ['#742742', 'Excluded'],
  ],
  Checks: [
    ['#c0b0ee', 'Priority check'],
    ['#9f2344', 'Manual report'],
  ],
}
function paint(c: CanvasRenderingContext2D, k: number, { r, s, layer, pick }: Props) {
  c.save()
  c.beginPath()
  c.rect(0, 0, W, H)
  c.clip()
  c.fillStyle = '#eaece6'
  c.fillRect(0, 0, W, H)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const dx = W / nx,
    dy = H / ny
  const mode = layer === 'Exposure',
    people = layer === 'Population',
    traffic = layer === 'Traffic',
    checks = layer === 'Checks'
  function path(a: number[], col: string, px = 0) {
    if (a.length < 4) return
    c.beginPath()
    c.moveTo(a[0], a[1])
    for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
    if (px) {
      c.lineWidth = px / k
      c.strokeStyle = col
      c.stroke()
    } else {
      c.closePath()
      c.fillStyle = col
      c.fill()
    }
  }
  geo.green.forEach((a) => path(a, '#c4dfba'))
  if (mode || people || checks) {
    c.globalAlpha = people ? 0.97 : 0.84
    r.h.classes.forEach((l, i) => {
      if (water[i]) return
      if (checks && !r.h.checks.has(i)) return
      const v = pop[i]
      c.fillStyle = checks
        ? '#ac96e7'
        : people
          ? density[v >= 40 ? 3 : v >= 15 ? 2 : v >= 1 ? 1 : 0]
          : exposure[l]
      c.fillRect((i % nx) * dx, Math.floor(i / nx) * dy, dx + 1, dy + 1)
    })
    c.globalAlpha = 1
  }
  geo.water.forEach((a) => path(a, '#97cfdf'))
  geo.streams.forEach((a) => path(a, '#79bace', 2))
  buildings.forEach((b, i) =>
    path(
      b[2],
      mode
        ? ['#cfd3ce', '#d7bb6e', '#dc783b', '#a62a27'][r.buildingLevels[i]]
        : people
          ? '#ffffff57'
          : '#c7ccc8',
    ),
  )
  function draw(i: number, col: string, width: number) {
    const e = edges[i]
    path([...points[e.u], ...points[e.v]], col, width)
  }
  const scale = Math.max(0.82, Math.min(2.8, k * 5))
  for (const back of [true, false])
    edges.forEach((e, i) =>
      draw(i, back ? '#b8c3bd' : '#fff', [4.2, 3.5, 2.2, 1.65][e.kind] * scale + (back ? 1.3 : 0)),
    )
  const closure = new Set(s.closed),
    slow = new Set(s.slowed)
  edges.forEach((e, i) => {
    const q = r.status[i],
      u = r.traffic.ratio[i]
    if (traffic && u > 0) draw(i, u > 1 ? '#dd3724' : u > 0.8 ? '#ec9f24' : '#279b82', u > 1 ? 4 : 2.5)
    if (layer === 'Access' && (q.level === 2 || slow.has(e.road))) draw(i, '#df941f', 3)
    if (q.blocked && !people && !checks) {
      c.setLineDash([5 / k, 3 / k])
      draw(i, closure.has(e.road) || traffic ? '#78263e' : '#c33330', 3)
      c.setLineDash([])
    }
  })
  if (layer === 'Access' || mode)
    for (const outer of [true, false])
      r.plan.assigned.forEach((arr, i) =>
        arr.forEach((n, j) => {
          if (!n) return
          const selected =
            pick?.kind === 'area' ? pick.id === i : pick?.kind === 'site' ? pick.id === j : true
          c.globalAlpha = selected ? 1 : 0.16
          path(
            r.traffic.routes[i][j].path.flatMap((v) => points[v]),
            outer ? '#ffffff' : '#254cc5',
            outer ? 6.6 : 3.4,
          )
          c.globalAlpha = 1
        }),
      )
  if (pick?.kind === 'road')
    edges.forEach((e, i) => {
      if (e.road === pick.id) draw(i, '#18263c', 5)
    })
  s.reports.forEach((i) => {
    const [x, y] = center(i)
    c.fillStyle = '#a3224f'
    c.fillRect(x - dx / 2, y - dy / 2, dx, dy)
    path([x - dx * 0.4, y - dy * 0.4, x + dx * 0.4, y + dy * 0.4], 'white', 1.8)
    path([x - dx * 0.4, y + dy * 0.4, x + dx * 0.4, y - dy * 0.4], 'white', 1.8)
  })
  const named = new Map<string, number>()
  edges.forEach((e, i) => {
    if (e.kind > 1 && k < 0.43) return
    const name = roadName(e.road)
    if (name.startsWith('Local street') || name.length > 31) return
    if (!named.has(name) || e.metres > edges[named.get(name)!].metres) named.set(name, i)
  })
  const marks: XY[] = []
  named.forEach((i, name) => {
    const e = edges[i],
      [x, y] = points[e.u],
      [a, b] = points[e.v],
      cx = (x + a) / 2,
      cy = (y + b) / 2
    if (e.metres * k < name.length * 2.9 || marks.some(([j, m]) => Math.hypot(j - cx, m - cy) * k < 100))
      return
    c.save()
    c.translate(cx, cy)
    const theta = Math.atan2(b - y, a - x)
    c.rotate(Math.abs(theta) > Math.PI / 2 ? theta + Math.PI : theta)
    c.font = '600 ' + 11.5 / k + 'px Inter'
    c.textAlign = 'center'
    c.strokeStyle = '#fff'
    c.lineWidth = 3 / k
    c.fillStyle = '#405868'
    c.strokeText(name, 0, -4 / k)
    c.fillText(name, 0, -4 / k)
    c.restore()
    marks.push([cx, cy])
  })
  if (pick?.kind === 'cell') {
    const [x, y] = center(pick.id)
    c.strokeStyle = '#132b3e'
    c.lineWidth = 2 / k
    c.strokeRect(x - dx / 2, y - dy / 2, dx, dy)
  }
  c.restore()
}
const home = { x: W / 2, y: H / 2, zoom: 1 }
export function DistrictMap(props: Props) {
  const { r, choose, layer, setLayer, pick } = props
  const box = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState(home),
    [size, setSize] = useState([680, 550]),
    [search, open] = useState(false),
    [entry, type] = useState(''),
    [error, notify] = useState(false)
  const [w, h] = size,
    k = Math.min(w / W, h / H) * view.zoom
  const project = ([x, y]: XY) => ({ left: w / 2 + (x - view.x) * k, top: h / 2 + (y - view.y) * k })
  const drag = useRef<{ x: number; y: number; v: typeof view } | null>(null)
  const zoom = (f: number) => setView((v) => ({ ...v, zoom: Math.max(1, Math.min(9, v.zoom * f)) }))
  useLayoutEffect(() => {
    const o = new ResizeObserver(([e]) =>
      setSize([Math.max(1, e.contentRect.width), Math.max(1, e.contentRect.height)]),
    )
    o.observe(box.current!)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext('2d')!,
      dpr = Math.min(devicePixelRatio || 1, 2)
    el.width = w * dpr
    el.height = h * dpr
    c.scale(dpr, dpr)
    c.translate(w / 2 - view.x * k, h / 2 - view.y * k)
    c.scale(k, k)
    paint(c, k, props)
  }, [r, pick, layer, view, w, h])
  useEffect(() => {
    if (!pick) return
    const p =
      pick.pt ||
      (pick.kind === 'area'
        ? points[origins[pick.id]]
        : pick.kind === 'site'
          ? points[r.sites[pick.id]]
          : pick.kind === 'cell'
            ? center(pick.id)
            : null)
    if (!p) return
    const { left, top } = project(p)
    if (left < 0 || top < 0 || left > w || top > h) setView((v) => ({ ...v, x: p[0], y: p[1] }))
  }, [pick])
  const find = () => {
    const a = names.findIndex((x) => x.toLowerCase() === entry.toLowerCase().trim()),
      v = entry.split(',').map(Number)
    const p = a < 0 ? toPoint(v[0], v[1]) : points[origins[a]]
    if (a < 0 && (!inside(p) || v.length !== 2)) return notify(true)
    setView({ x: p[0], y: p[1], zoom: 2.6 })
    choose(a < 0 ? { kind: 'cell', id: grid(p), pt: p } : { kind: 'area', id: a })
    open(false)
    notify(false)
  }
  const scale = k > 0.8 ? 100 : k > 0.35 ? 200 : 500
  return (
    <div className="dMap">
      <div className="dTools">
        <div className="dSwitch">
          {layers.map((l) => (
            <button aria-pressed={layer === l} key={l} onClick={() => setLayer(l)}>
              {l}
            </button>
          ))}
        </div>
        <button
          className="dIcon"
          aria-label="Find coordinates"
          title="Find area or coordinates"
          onClick={() => open(!search)}
        >
          <Search />
        </button>
      </div>
      <div ref={box} className="dSheet">
        <canvas
          ref={canvas}
          role="img"
          aria-label={'Sholinganallur ' + layer + ' map. Inspect areas and routes in the adjacent plan.'}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { v: view, x: e.clientX, y: e.clientY }
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerMove={(e) => {
            const a = drag.current
            if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) < 4) return
            setView({
              x: Math.min(W, Math.max(0, a.v.x - (e.clientX - a.x) / k)),
              y: Math.min(H, Math.max(0, a.v.y - (e.clientY - a.y) / k)),
              zoom: view.zoom,
            })
          }}
          onPointerUp={(e) => {
            const a = drag.current
            drag.current = null
            if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 4) return
            const b = e.currentTarget.getBoundingClientRect()
            const p: XY = [
              view.x + (e.clientX - b.left - w / 2) / k,
              view.y + (e.clientY - b.top - h / 2) / k,
            ]
            if (!inside(p)) return
            const q = edgeAt(p)
            if ((layer === 'Traffic' || layer === 'Access') && q.distance * k < 13)
              choose({ kind: 'road', id: q.road, pt: p })
            else choose({ kind: 'cell', id: grid(p), pt: p })
          }}
        />
        {origins.map((node, i) => {
          const p = project(points[node])
          return (
            <button
              style={p}
              className={
                'dPin dPin' +
                i +
                (r.groups[i].unmet ? ' dPending' : '') +
                (pick?.kind === 'area' && pick.id === i ? ' dSel' : '')
              }
              key={i}
              aria-label={'Inspect ' + names[i]}
              onClick={() => choose({ kind: 'area', id: i })}
            >
              <i />
              <span>{names[i]}</span>
            </button>
          )
        })}
        {r.sites.map((id, i) => (
          <button
            key={i}
            style={project(points[id])}
            className={
              'dHub ' +
              (!r.available[i] ? 'dOff' : '') +
              (pick?.kind === 'site' && pick.id === i ? ' dSel' : '')
            }
            aria-label={'Inspect centre ' + 'ABCD'[i]}
            onClick={() => choose({ kind: 'site', id: i })}
          >
            {'ABCD'[i]}
          </button>
        ))}
        <div className="dZoom">
          <button aria-label="Zoom in" disabled={view.zoom >= 9} onClick={() => zoom(1.5)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" disabled={view.zoom <= 1} onClick={() => zoom(1 / 1.5)}>
            <Minus />
          </button>
          <button aria-label="Fit map" onClick={() => setView(home)}>
            <Scan />
          </button>
        </div>
        <span className="dScale" style={{ width: scale * k }}>
          {scale} m
        </span>
        <a
          className="dCredit"
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap contributors
        </a>
        {search && (
          <form
            className="dFind"
            onSubmit={(e) => {
              e.preventDefault()
              find()
            }}
          >
            <div>
              <input
                list="anchors"
                aria-label="Area or coordinates"
                placeholder="Area or 12.900, 80.226"
                autoFocus
                value={entry}
                onChange={(e) => type(e.target.value)}
              />
              <datalist id="anchors">
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </datalist>
              <button aria-label="Locate">
                <LocateFixed />
              </button>
              <button type="button" aria-label="Hide search" onClick={() => open(false)}>
                <X />
              </button>
            </div>
            {error && <p role="alert">Use a listed area or coordinates inside the pilot.</p>}
          </form>
        )}
      </div>
      <div className="dLegend">
        {legends[layer].map(([color, name]) => (
          <span key={name}>
            <i style={{ backgroundColor: color }} />
            {name}
          </span>
        ))}
        <span>
          <i style={{ background: '#006658' }} />
          Drill site
        </span>
      </div>
    </div>
  )
}
