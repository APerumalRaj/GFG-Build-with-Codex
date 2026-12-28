import { useEffect, useRef, useState } from 'react'
import { networks, priority } from './drainage'
import { DrainInspector, nearestReach } from './DrainPanel'
import { Minus, Plus, LocateFixed, MapPin, Undo2 } from 'lucide-react'
import { hubs, survey, areas, cellZones, clamp, fmt, type Assessment, type Setup } from './core'
import { W, H, nx, dx, dy, points, geo, grid, coords, roads, height, centre, type XY } from '../pilot/model'
import { edges, nearEdge, roadName } from '../pilot/analysis'
const colors = ['#f0f2e9', '#fbd889', '#f69450', '#db4759']
type Props = { r: Assessment; s: Setup; edit: (v: Partial<Setup>) => void }
const toggle = (a: number[], k: number) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k])
const flowColor = '#087566'
export default function Atlas({ r, s, edit }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [layer, setLayer] = useState('Exposure'),
    [zoom, scale] = useState(1),
    [inspect, select] = useState<XY | null>(null)
  const [selected, choose] = useState<string | null>(null)
  const graph = s.drainMode === 'legacy' ? null : networks[s.drainMode]
  const top = r.t.drain && priority(r.t.drain)
  const requested = graph?.links.findIndex((l) => l.name === selected) ?? -1
  const current = requested >= 0 ? requested : Math.max(0, graph?.links.findIndex((l) => l.to === top?.[0]) ?? 0)
  function pick(i: number) {
    const l = graph!.links[i]
    const end = l.path.at(-1)! as XY
    choose(l.name)
    select(end)
    pan(end)
    scale(Math.max(zoom, 2))
  }
  const [center, pan] = useState<XY>([W / 2, H / 2])
  const w = W / zoom,
    h = H / zoom,
    x = clamp(center[0] - w / 2, 0, W - w),
    y = clamp(center[1] - h / 2, 0, H - h)
  const pt = inspect ?? areas[s.focus].pt,
    k = grid(pt),
    road = edges[nearEdge(pt).id].road
  const drag = useRef<null | { a: number; b: number; moved: boolean; origin: XY }>(null)
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext('2d')!
    const d = w / 650
    g.setTransform(c.width / w, 0, 0, c.height / h, (-x * c.width) / w, (-y * c.height) / h)
    g.fillStyle = '#eff1e8'
    g.fillRect(0, 0, W, H)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    function line(arr: number[], fill: string, stroke = '', weight = 1) {
      if (arr.length < 4) return
      g.beginPath()
      g.moveTo(arr[0], arr[1])
      for (let i = 2; i < arr.length; i += 2) g.lineTo(arr[i], arr[i + 1])
      if (fill) {
        g.fillStyle = fill
        g.fill()
      }
      if (stroke) {
        g.lineWidth = weight * d
        g.strokeStyle = stroke
        g.stroke()
      }
    }
    for (const l of geo.green) line(l, '#c2dfcb')
    for (const b of geo.buildings) line(b[2], '#d4d9d2')
    r.level.forEach((v, j) => {
      const a = (j % nx) * dx,
        b = Math.floor(j / nx) * dy
      if (v && layer !== 'Drains') {
        g.globalAlpha = layer === 'Access' ? 0.32 : 0.82
        g.fillStyle = colors[v]
        g.fillRect(a, b, dx + 0.45, dy + 0.45)
        g.globalAlpha = 1
      }
      if (cellZones[j] === s.focus) {
        g.strokeStyle = flowColor
        g.lineWidth = 1.7 * d
        g.setLineDash([4 * d, 3 * d])
        ;[
          [j - 1, a, b, a, b + dy],
          [j + 1, a + dx, b, a + dx, b + dy],
          [j - nx, a, b, a + dx, b],
          [j + nx, a, b + dy, a + dx, b + dy],
        ].forEach(([i, ...p]) => {
          if (cellZones[i] !== s.focus) line(p, '', flowColor, 1.7)
        })
        g.setLineDash([])
      }
    })
    for (const l of geo.water) line(l, '#82c4e0', '#65afcf', 0.8)
    for (const l of geo.streams) line(l, '', '#65afcf', 2)
    for (const l of geo.rails) line(l, '', '#979caf', 1.5)
    for (const pass of [0, 1])
      edges.forEach((e, i) => {
        const type = roads[e.road][1],
          blocked = r.state[i].blocked
        const shade = !pass
          ? '#b3bcbd'
          : layer === 'Access' && blocked
            ? '#be3551'
            : layer === 'Access' && r.ratios[i] > 1
              ? '#e18b09'
              : '#ffffff'
        const a = points[e.u],
          b = points[e.v],
          size = [3.9, 2.8, 1.7, 1][type]
        line([...a, ...b], '', shade, size + (pass ? 0 : 1))
      })
    if (layer === 'Drains') {
      const enabled = new Set(graph?.links.map((l) => l.name))
      for (const l of survey.links) {
        if (graph ? enabled.has(l.name) : l.ok && l.a !== l.b) continue
        g.setLineDash(graph ? [] : [3 * d, 3 * d])
        line(l.path.flat(), '', '#838397', 1.8)
      }
      const active =
        graph?.links ??
        survey.links.filter((l) => l.ok && l.a !== l.b).map((l) => ({ ...l, connected: true, kind: 'survey' }))
      active.forEach((l, i) => {
        const chosen = graph && current === i
        g.setLineDash([])
        if (chosen) line(l.path.flat(), '', '#fff', 10)
        g.setLineDash(l.kind === 'survey' ? [] : [6 * d, 4 * d])
        line(l.path.flat(), '', chosen ? '#172c62' : l.connected ? '#006d67' : '#ad5628', chosen ? 6 : 3.3)
        g.setLineDash([])
        if (l.path.length > 1) {
          const a = l.path.at(-2)!,
            p = l.path.at(-1)!,
            u = Math.atan2(p[1] - a[1], p[0] - a[0])
          line(
            [
              p[0],
              p[1],
              p[0] - 8 * d * Math.cos(u - 0.55),
              p[1] - 8 * d * Math.sin(u - 0.55),
              p[0] - 8 * d * Math.cos(u + 0.55),
              p[1] - 8 * d * Math.sin(u + 0.55),
            ],
            '#122f4e',
          )
        }
      })
      if (graph) {
        const [px, py] = graph.links[current].path.at(-1)!
        g.beginPath()
        g.arc(px, py, 10 * d, 0, 2 * Math.PI)
        g.strokeStyle = '#142957'
        g.lineWidth = 3 * d
        g.stroke()
      }
      g.setLineDash([])
      for (const { p } of survey.out) {
        g.fillStyle = '#4f43c2'
        g.fillRect(p[0] - 4 * d, p[1] - 4 * d, 8 * d, 8 * d)
      }
    } else if (layer === 'Access') {
      r.groups.forEach((a, i) =>
        a.assigned.forEach((n, j) => {
          if (n)
            line(
              r.routes[i][j].path.flatMap((k) => points[k]),
              '',
              '#254bc2',
              4.5,
            )
        }),
      )
    }
    function tag(p: XY, txt: string, fill: string, color: string, offset = 0) {
      g.font = 'bold ' + 12.5 * d + 'px Inter, sans-serif'
      const b = g.measureText(txt).width + 16 * d,
        a = clamp(p[0], b / 2 + 2 * d, W - b / 2 - 2 * d),
        v = p[1] + offset * d
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(a - b / 2, v - 11 * d, b, 22 * d, offset ? 5 * d : 8 * d)
      g.fill()
      g.fillStyle = color
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillText(txt, a, v + 0.5 * d)
    }
    areas.forEach((a, i) => {
      const selected = i === s.focus
      tag(a.pt, a.name, selected ? '#0c4e49' : '#fffffff0', selected ? 'white' : '#203b45', -18)
      g.beginPath()
      g.arc(...a.pt, 4 * d, 0, 2 * Math.PI)
      g.fillStyle = selected ? '#007763' : '#223f4d'
      g.fill()
    })
    if (layer !== 'Drains')
      hubs.forEach((n, i) => tag(points[n], 'ABCD'[i], r.sites[i] ? '#253d73' : '#9b2940', 'white'))
    if (inspect) {
      const p = centre(k)
      g.strokeStyle = '#19283a'
      g.lineWidth = 2.3 * d
      g.strokeRect(p[0] - dx / 2, p[1] - dy / 2, dx, dy)
    }
  }, [s, r, layer, x, y, w, h, inspect, k, graph, current])
  return (
    <section className="fCard fAtlas">
      <div className="fLine">
        <h2>Study map</h2>
        <div className="fSwitch">
          {['Exposure', 'Drains', 'Access'].map((v) => (
            <button key={v} aria-pressed={layer === v} onClick={() => setLayer(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="fMap">
        <canvas
          aria-label="Velachery interactive map. Tap a cell for area, terrain and road details. Drag when zoomed."
          width="1620"
          height={Math.round((1620 * H) / W)}
          ref={ref}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { a: e.clientX, b: e.clientY, origin: [x + w / 2, y + h / 2], moved: false }
          }}
          onPointerMove={(e) => {
            const t = drag.current
            if (!t || zoom === 1) return
            const a = e.clientX - t.a,
              b = e.clientY - t.b
            if (Math.hypot(a, b) > 6 || t.moved) {
              t.moved = true
              pan([
                t.origin[0] - (a * w) / e.currentTarget.clientWidth,
                t.origin[1] - (b * h) / e.currentTarget.clientHeight,
              ])
            }
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={(e) => {
            const t = drag.current
            drag.current = null
            if (!t || t.moved) return
            const box = e.currentTarget.getBoundingClientRect(),
              p: XY = [x + ((e.clientX - box.left) / box.width) * w, y + ((e.clientY - box.top) / box.height) * h]
            select(p)
            if (graph && layer === 'Drains') choose(graph.links[nearestReach(graph, p)].name)
          }}
        />
        <div className="fZoom">
          {[1, -1, 0].map((a, i) => (
            <button
              key={i}
              aria-label={['Zoom in', 'Zoom out', 'Fit map'][i]}
              onClick={() => {
                scale(a ? clamp(zoom + a, 1, 5) : 1)
                if (zoom === 1) pan(pt)
              }}
            >
              {a === 1 ? <Plus /> : a === -1 ? <Minus /> : <LocateFixed />}
            </button>
          ))}
        </div>
        <span className="fScale" style={{ width: (zoom * 100) / (zoom > 2 ? 10 : 5) + '%' }}>
          {zoom > 2 ? '271' : '542'} m
        </span>
        <span className="fNorth">↑ N</span>
      </div>
      <div className="fKey">
        {(layer === 'Drains'
          ? [
              ...(graph
                ? [
                    ['#006d67', 'Outlet path'],
                    ['#ad5628', 'Unresolved'],
                    ['#172c62', 'Selected'],
                  ]
                : [['#006d67', 'Transfer']]),
              ['#838397', 'Other survey'],
              ['#4f43c2', 'Outlet'],
            ]
          : layer === 'Access'
            ? [
                ['#be3551', 'Excluded'],
                ['#e18b09', 'Over capacity'],
                ['#254bc2', 'Assigned route'],
              ]
            : [
                [colors[1], 'Watch'],
                [colors[2], 'High'],
                [colors[3], 'Critical'],
                ['#82c4e0', 'Water'],
              ]
        ).map(([c, t]) => (
          <span key={t}>
            <i style={{ background: c }} />
            {t}
          </span>
        ))}
      </div>
      <p className="fSub">
        {layer === 'Drains'
          ? graph
            ? 'Tap to select the nearest active reach. The ring marks its downstream end.' +
              (s.drainMode === 'extended' ? ' Dashed lines are inferred.' : '')
            : 'Arrows show assumed direction. Dashed reaches stay out of transfers.'
          : 'A–D are hypothetical centres. Tap a cell to inspect it. Zoom and drag to explore.'}{' '}
        © OpenStreetMap contributors.
      </p>
      {graph && r.t.drain && layer === 'Drains' && (
        <DrainInspector g={graph} s={s} d={r.t.drain} index={current} pick={pick} />
      )}
      {inspect && (
        <div className="fNote">
          <strong>
            <MapPin />
            {areas[cellZones[k]].name} · {coords(pt)}
          </strong>
          <p>
            Terrain {height[k]} m · {fmt(survey.pop[k])} projected residents · {r.t.pressure[k].toFixed(1)} mm
            excess · nearest road {roadName(road)}
          </p>
          <div className="fRow">
            <button onClick={() => edit({ focus: cellZones[k] })}>Target this area</button>
            <button onClick={() => edit({ closed: toggle(s.closed, road) })}>
              {s.closed.includes(road) ? 'Restore road' : 'Exclude road'}
            </button>
            <button onClick={() => edit({ reports: toggle(s.reports, k) })}>
              {s.reports.includes(k) ? 'Remove report' : 'Mark critical'}
            </button>
            <button onClick={() => select(null)}>Dismiss</button>
          </div>
        </div>
      )}
      {!!(s.closed.length + s.reports.length) && (
        <button onClick={() => edit({ closed: [], reports: [] })}>
          <Undo2 />
          Reset {s.closed.length + s.reports.length} map edits
        </button>
      )}
    </section>
  )
}
