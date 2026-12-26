import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Compass, Minus, Plus, Scan, LocateFixed, Search, X } from 'lucide-react'
import {
  areas,
  buildings,
  centre,
  coords,
  dx,
  dy,
  geo,
  grid,
  H,
  historic,
  inBounds,
  nx,
  points,
  roads,
  siteNames,
  toXY,
  W,
  type Scenario,
  type XY,
} from './model'
import { edges, nearEdge, type Run } from './analysis'

export type Pick = { tag: 'area' | 'road' | 'site' | 'cell'; id: number; point?: XY }
export type Layer = 'Exposure' | 'Routes' | '2015 reports'
type View = { x: number; y: number; z: number }
type Props = {
  s: Scenario
  r: Run
  pick: Pick | null
  onPick: (p: Pick | null) => void
  layer: Layer
  setLayer: (v: Layer) => void
}
const frame = { x: W / 2, y: 1210, z: 1 }
const shades = ['#d3d7d3', '#e9cf91', '#ee9862', '#d95142']
function paint(
  ctx: CanvasRenderingContext2D,
  r: Run,
  s: Scenario,
  k: number,
  layer: Layer,
  pick: Pick | null,
) {
  const width = (n: number) => n / k
  function draw(coords: number[], color: string, stroke = 0) {
    if (coords.length < 4) return
    ctx.beginPath()
    ctx.moveTo(coords[0], coords[1])
    for (let j = 2; j < coords.length; j += 2) ctx.lineTo(coords[j], coords[j + 1])
    if (stroke) {
      ctx.strokeStyle = color
      ctx.lineWidth = width(stroke)
      ctx.stroke()
    } else {
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, H)
  ctx.clip()
  ctx.fillStyle = '#f0f1eb'
  ctx.fillRect(0, 0, W, H)
  for (const g of geo.green) draw(g, '#b9dbbd')
  if (layer === 'Exposure') {
    // Soft underlay for legibility. Footprint colour and inspection use exact cells.
    const mesh = document.createElement('canvas')
    mesh.width = nx
    mesh.height = geo.ny
    const c = mesh.getContext('2d')!
    r.flood.levels.forEach((z, i) => {
      c.fillStyle = ['#f0f1eb', '#ffedbb', '#ffb677', '#ff7360'][z]
      c.fillRect(i % nx, Math.floor(i / nx), 1, 1)
    })
    ctx.globalAlpha = 0.65
    ctx.drawImage(mesh, 0, 0, W, H)
    ctx.globalAlpha = 1
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const g of geo.water) draw(g, '#89cce1')
  for (const g of geo.streams) draw(g, '#7ec3d8', 2)
  for (let i = 0; i < buildings.length; i++) {
    const [home, , outline] = buildings[i]
    draw(outline, layer === 'Exposure' ? shades[r.flood.buildingLevels[i]] : '#dadeda')
    if (k > 0.8 && home) draw(outline, '#733d2e', 1.5)
  }
  for (const g of geo.rails) {
    draw(g, '#97a2ab', 3)
    ctx.setLineDash([width(7), width(5)])
    draw(g, '#fff', 1.5)
    ctx.setLineDash([])
  }
  function segment(id: number, color: string, px: number) {
    const { u, v } = edges[id]
    draw([...points[u], ...points[v]], color, px)
  }
  const mult = Math.max(0.74, Math.min(k * 3.8, 2.7))
  for (const outline of [true, false]) {
    for (let i = 0; i < edges.length; i++) {
      const kind = roads[edges[i].road][1]
      segment(
        i,
        outline ? '#c3ccc9' : kind === 0 ? '#fffdf8' : '#fff',
        [5, 3.8, 2.1, 1.45][kind] * mult + (outline ? 1.12 : 0),
      )
    }
  }
  if (layer === '2015 reports') {
    for (const g of historic.lines) draw(g, '#8556c4', 2.5)
  } else {
    if (layer === 'Routes')
      r.onEdge.forEach((n, i) => {
        if (n >= 4) segment(i, '#f1b449', 9)
      })
    for (let i = 0; i < edges.length; i++) if (s.slow.includes(edges[i].road)) segment(i, '#e28300', 5.5)
    ctx.setLineDash([width(6), width(4)])
    r.status.forEach((st, i) => {
      if (st.blocked) segment(i, st.manual ? '#75202d' : '#ce3728', st.manual ? 4 : 2.35)
    })
    ctx.setLineDash([])
  }
  for (const id of s.exclusions) {
    const [x, y] = centre(id)
    ctx.fillStyle = '#8e162b70'
    ctx.fillRect(x - dx / 2, y - dy / 2, dx, dy)
    draw([x - dx / 2, y - dy / 2, x + dx / 2, y + dy / 2], '#831f24', 2)
    draw([x + dx / 2, y - dy / 2, x - dx / 2, y + dy / 2], '#831f24', 2)
  }
  const isSelected = pick?.tag === 'area' || pick?.tag === 'site'
  if (layer !== '2015 reports')
    for (const casing of [true, false]) {
      r.plan.assigned.forEach((row, i) =>
        row.forEach((n, j) => {
          if (!n) return
          const active = !isSelected || (pick.tag === 'area' ? pick.id === i : pick.id === j)
          ctx.globalAlpha = active ? 1 : 0.28
          draw(
            r.trips[i][j].path.flatMap((p) => points[p]),
            casing ? '#ffffff' : '#284dc0',
            casing ? 6.7 : 3.6,
          )
        }),
      )
      ctx.globalAlpha = 1
    }
  // Draw road names along the local tangent of the longest visible segment.
  const named = new Map<string, number>()
  edges.forEach((e, i) => {
    const [name, kind] = roads[e.road]
    const past = named.get(name)
    if (name && kind <= 1 && (past == null || edges[past].metres < e.metres)) named.set(name, i)
  })
  const written: XY[] = []
  named.forEach((id, name) => {
    const e = edges[id],
      a = points[e.u],
      b = points[e.v]
    const x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2
    if (
      name.length > 32 ||
      name.length * 5 > e.metres * k * 1.55 ||
      written.some((p) => Math.hypot(p[0] - x, p[1] - y) * k < 100)
    )
      return
    written.push([x, y])
    ctx.save()
    ctx.translate(x, y)
    const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
    ctx.rotate(Math.abs(theta) > Math.PI / 2 ? theta + Math.PI : theta)
    ctx.font = '580 ' + width(k > 0.55 ? 12 : 10.5) + 'px Inter,sans-serif'
    ctx.textAlign = 'center'
    ctx.strokeStyle = '#ffffffee'
    ctx.lineWidth = width(3.3)
    ctx.strokeText(name, 0, -width(3))
    ctx.fillStyle = '#657278'
    ctx.fillText(name, 0, -width(3))
    ctx.restore()
  })
  ctx.fillStyle = '#296780'
  ctx.font = 'italic 600 ' + width(12) + 'px Inter,sans-serif'
  ctx.textAlign = 'center'
  const water = geo.water.filter((g) => g.length > 20).sort((a, b) => b.length - a.length)[0]
  if (water) {
    const vx = water.filter((_, i) => i % 2 === 0),
      vy = water.filter((_, i) => i % 2 === 1)
    const x = (Math.max(...vx) + Math.min(...vx)) / 2,
      y = (Math.max(...vy) + Math.min(...vy)) / 2
    if (x < W / 2 && y < H / 2 && k > 0.2) {
      ctx.fillText('Velachery', x, y)
      ctx.fillText('Lake', x, y + width(14))
    }
  }
  if (pick?.tag === 'road') {
    edges.forEach((e, id) => {
      if (e.road === pick.id) segment(id, '#101f39', 5)
    })
  }
  if (pick?.tag === 'cell') {
    const [x, y] = centre(pick.id)
    ctx.strokeStyle = '#13283e'
    ctx.lineWidth = width(2)
    ctx.strokeRect(x - dx / 2, y - dy / 2, dx, dy)
  }
  ctx.restore()
}
export function MapPanel({ s, r, pick, onPick, layer, setLayer }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    host = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState([675, 550]),
    [view, setView] = useState<View>(frame)
  const [entry, setEntry] = useState(''),
    [search, setSearch] = useState(false),
    [error, setError] = useState('')
  const drag = useRef<null | { x: number; y: number; v: View }>(null)
  const [w, h] = size
  const k = Math.min(w / W, h / 2210) * view.z
  const px = ([x, y]: XY) => ({ left: w / 2 + (x - view.x) * k, top: h / 2 + (y - view.y) * k })
  const constrain = (x: number, y: number, z: number) => ({
    x: Math.max(0, Math.min(W, x)),
    y: Math.max(0, Math.min(H, y)),
    z,
  })
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      setSize([Math.max(1, e.contentRect.width), Math.max(1, e.contentRect.height)]),
    )
    obs.observe(host.current!)
    return () => obs.disconnect()
  }, [])
  useEffect(() => {
    const el = canvas.current!,
      dpr = Math.min(devicePixelRatio || 1, 2)
    el.width = w * dpr
    el.height = h * dpr
    const ctx = el.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.translate(w / 2 - k * view.x, h / 2 - k * view.y)
    ctx.scale(k, k)
    paint(ctx, r, s, k, layer, pick)
  }, [s, r, view, k, w, h, layer, pick])
  useEffect(() => {
    if (!pick) return
    const pos =
      pick.point ||
      (pick.tag === 'area'
        ? points[areas[pick.id].node]
        : pick.tag === 'site'
          ? points[s.sites[pick.id]]
          : pick.tag === 'cell'
            ? centre(pick.id)
            : undefined)
    if (!pos) return
    const p = px(pos)
    if (p.left < 40 || p.left > w - 40 || p.top < 40 || p.top > h - 35)
      setView((v) => ({ ...v, x: pos[0], y: pos[1] }))
  }, [pick])
  const zoom = (factor: number) => setView((v) => ({ ...v, z: Math.max(0.8, Math.min(9, v.z * factor)) }))
  function inspect(point: XY) {
    if (inBounds(point)) {
      const closest = nearEdge(point)
      if (layer === 'Routes' && closest.metres * k < 13)
        onPick({ tag: 'road', id: edges[closest.id].road, point })
      else onPick({ tag: 'cell', id: grid(point), point })
    }
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return
    const a = drag.current
    drag.current = null
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 4) {
      const b = e.currentTarget.getBoundingClientRect()
      inspect([view.x + (e.clientX - b.left - w / 2) / k, view.y + (e.clientY - b.top - h / 2) / k])
    }
  }
  function find() {
    const q = entry.trim()
    const a = areas.findIndex((v) => v.name.toLowerCase() === q.toLowerCase())
    const values = q.split(/\s*,\s*/)
    const p = a >= 0 ? points[areas[a].node] : toXY(Number(values[0]), Number(values[1]))
    if (a < 0 && (values.length !== 2 || !inBounds(p)))
      return setError('Choose a listed area or enter latitude, longitude inside this Velachery pilot.')
    setView({ x: p[0], y: p[1], z: 2.8 })
    onPick(a >= 0 ? { tag: 'area', id: a } : { tag: 'cell', id: grid(p), point: p })
    setError('')
    setSearch(false)
  }
  const scaleDistance = k > 0.9 ? 100 : k > 0.44 ? 200 : 400
  return (
    <div className="pilotMap">
      <div className="mapTools">
        <div role="group" aria-label="Map layers">
          {(['Exposure', 'Routes', '2015 reports'] as Layer[]).map((t) => (
            <button key={t} aria-pressed={layer === t} onClick={() => setLayer(t)}>
              {t}
            </button>
          ))}
        </div>
        <button
          className="plainIcon"
          title="Find a location"
          aria-label="Find a location"
          onClick={() => {
            setSearch(!search)
            setError('')
          }}
        >
          <Search />
        </button>
      </div>
      <div ref={host} className="canvasHost">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Velachery street map. See the adjacent planning list for access, exposure and assignments."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, y: e.clientY, v: view }
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={up}
          onPointerMove={(e) => {
            const a = drag.current
            if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) < 4) return
            setView(constrain(a.v.x - (e.clientX - a.x) / k, a.v.y - (e.clientY - a.y) / k, a.v.z))
          }}
        />
        {areas.map((v, i) => {
          const p = px(points[v.node]),
            active = pick?.tag === 'area' && pick.id === i
          if (p.left < 0 || p.top < 0 || p.top > h || p.left > w) return null
          const side = p.left > w * 0.78 ? 'left' : p.left < w * 0.22 ? 'right' : ''
          return (
            <button
              key={v.name}
              style={p}
              className={
                'areaPin pin' +
                i +
                ' ' +
                side +
                (active ? ' selected' : '') +
                (r.plan.unmet[i] ? ' pending' : '')
              }
              aria-label={'Inspect ' + v.name}
              onClick={() => onPick({ tag: 'area', id: i })}
            >
              <i />
              <span>{v.name}</span>
            </button>
          )
        })}
        {s.sites.map((id, j) => {
          const p = px(points[id])
          if (p.left < 0 || p.top < 0 || p.top > h || p.left > w) return null
          return (
            <button
              style={p}
              key={j}
              aria-label={'Inspect ' + siteNames[j]}
              className={
                'sitePin ' +
                (r.available[j] ? '' : 'off') +
                (pick?.tag === 'site' && pick.id === j ? ' selected' : '')
              }
              onClick={() => onPick({ tag: 'site', id: j })}
            >
              {'ABCD'[j]}
            </button>
          )
        })}
        {pick?.point && <span className="pinFocus" style={px(pick.point)}></span>}
        <div className="mapZoom">
          <button aria-label="Zoom in" disabled={view.z >= 9} onClick={() => zoom(1.5)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" disabled={view.z <= 0.8} onClick={() => zoom(1 / 1.5)}>
            <Minus />
          </button>
          <button
            aria-label="Show complete study area"
            title="Fit study area"
            onClick={() =>
              setView({ x: W / 2, y: H / 2, z: Math.min(h / H, w / W) / Math.min(w / W, h / 2210) })
            }
          >
            <Scan />
          </button>
        </div>
        <span className="compass">
          <Compass />N
        </span>
        <div className="scale" style={{ width: scaleDistance * k }}>
          {scaleDistance} m
        </div>
        <a className="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors
        </a>
        {search && (
          <form
            className="findMap"
            onSubmit={(e) => {
              e.preventDefault()
              find()
            }}
          >
            <div>
              <input
                autoFocus
                list="places"
                aria-label="Area or coordinates"
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                placeholder="Area or 12.978, 80.221"
              />
              <datalist id="places">
                {areas.map((a) => (
                  <option key={a.name}>{a.name}</option>
                ))}
              </datalist>
              <button className="plainIcon" aria-label="Locate point">
                <LocateFixed />
              </button>
              <button
                type="button"
                className="plainIcon"
                aria-label="Close search"
                onClick={() => setSearch(false)}
              >
                <X />
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
          </form>
        )}
      </div>
      <div className="mapKey">
        {layer === 'Exposure' ? (
          <>
            <span>
              <i className="amber" />
              Watch
            </span>
            <span>
              <i className="peach" />
              High
            </span>
            <span>
              <i className="coral" />
              Critical
            </span>
          </>
        ) : layer === 'Routes' ? (
          <span>
            <i className="amber" />
            4+ trips
          </span>
        ) : (
          <span>
            <i className="purple" />
            2015 street reports · unverified
          </span>
        )}
        {layer !== '2015 reports' && (
          <>
            <span>
              <i className="deny" />
              Excluded
            </span>
            <span>
              <i className="path" />
              Allocated route
            </span>
          </>
        )}
        <span>
          <i className="house" />
          Drill centre
        </span>
      </div>
    </div>
  )
}
