import {memo, type CSSProperties} from 'react'
import {House, Building2, X, Expand, Minimize2, Pencil, Route, Compass} from 'lucide-react'
import {count,type Scenario} from './engine'

const river='M409 -40 C399 34 501 69 485 133 C465 211 354 180 359 241 S476 260 505 329 S450 405 575 515'
const streets=[
  'M-40 81 L125 48 Q175 38 216 63 L330 139 L347 186 L313 261 L205 336 L12 432 L-30 449',
  'M36 -10 L64 125 L79 193 Q84 213 125 225 L239 267 L310 258',
  'M87 521 L112 435 Q116 411 140 401 L226 360 L327 371 Q366 375 378 397 L421 490',
  'M-10 371 L156 293 Q195 278 209 241 L258 76 L290 -26',
  'M-10 158 L153 126 Q229 119 262 151 L304 185 L362 183',
  'M545 -12 L566 81 L550 136 L597 210 L595 286 L638 334 L849 450 L913 440',
  'M927 80 L846 110 L763 112 L704 163 L587 195 L488 252',
  'M795 -28 L768 106 L781 201 L753 249 L739 367 L786 494',
  'M920 259 L795 266 L706 236 L565 282 L544 308',
  'M566 502 L615 422 L689 386 L794 264 L849 141 L942 117',
  'M601 -20 L627 62 L732 105 L824 63 L897 -12'
]
type Point=[number,number]
type Segment=[string,number,number]
type Layout={points:Point[],segments:Segment[]}
const valley:Layout={
  points:[[166,121],[713,352],[709,107],[184,359]],
  segments:[
    ['M166 121 C239 130 241 87 304 91 S400 129 480 113 S605 86 709 107',356,100],
    ['M166 121 C162 169 219 179 188 231 S138 298 184 359',185,237],
    ['M713 352 C713 304 646 293 682 228 S728 173 709 107',680,231],
    ['M713 352 C636 379 632 338 551 347 S440 390 369 364 S262 332 184 359',390,370]
  ]
}
const pine:Layout={
  points:[[128,238],[766,96],[768,382],[414,99],[414,379]],
  segments:[
    ['M128 238 Q218 87 414 99',223,147],
    ['M128 238 Q240 385 414 379',225,326],
    ['M766 96 Q609 57 414 99',599,78],
    ['M768 382 Q605 430 414 379',604,402],
    ['M766 96 Q546 155 414 379',602,178],
    ['M768 382 Q531 318 414 99',606,304]
  ]
}
function match(s:Scenario) {
  const shape=s.villages.length===2?valley:pine
  const edges=shape===valley?[[0,2],[0,3],[1,2],[1,3]]:[[0,3],[0,4],[1,3],[2,4],[1,4],[2,3]]
  const ids=[...s.villages,...s.shelters].map(x=>x.id)
  if(s.shelters.length!==2 || ids.length!==shape.points.length||s.roads.length!==edges.length||
    !s.roads.every((r,i)=>r.from===ids[edges[i][0]]&&r.to===ids[edges[i][1]])||
    ids.some(x=>x.length>6)) return null
  return shape
}
// Fixed, fictional land parcels and buildings. Only the foreground links carry travel times.
const Terrain=memo(function Terrain(){
  let seed=785
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const fields=['#e7edda','#e2edd9','#ecedda','#e5ebcf','#f2edda','#d8e8ce']
  const woods=[[20,16,85,56],[350,12,62,74],[302,200,42,50],[54,261,59,64],[267,423,85,42],[417,453,48,78],
    [592,6,88,48],[862,182,85,69],[576,237,82,42],[898,429,73,69],[648,472,47,41],[15,442,48,73]]
  const districts=[[166,115,-14,10,6],[268,134,33,5,3],[113,376,-27,7,5],[234,355,13,6,4],
    [686,96,19,8,5],[783,106,-16,4,6],[742,356,28,10,6],[818,301,9,6,4],[620,381,-32,4,3]]
  return <svg viewBox="0 0 900 480" preserveAspectRatio="none" aria-hidden="true" className="terrain">
    <rect width="900" height="480" fill="#f1f0e4"/>
    {Array.from({length:15},(_,i)=><g transform={'translate('+((i%5)*224-42)+' '+(Math.floor(i/5)*213-22)+') rotate('+(-32+random()*52)+')'} key={i}>
      {Array.from({length:15},(_,j)=><rect key={j} x={(j%3)*64} y={Math.floor(j/3)*39} width={62} height={37}
        rx={3} fill={fields[Math.floor(random()*fields.length)]} opacity=".73"/>)}
    </g>)}
    {woods.map(([x,y,w,h],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
      {Array.from({length:17},(_,j)=><ellipse key={j} cx={(random()-.5)*w*1.5} cy={(random()-.5)*h*1.45}
        rx={w*(.26+random()*.42)} ry={h*(.29+random()*.39)} fill={j%2?'#bcdbbe':'#c6dfbf'} opacity=".68"/>)}
      {Array.from({length:24},(_,j)=><g transform={'translate('+((random()-.5)*w*1.8)+' '+((random()-.5)*h*1.7)+')'} key={j}>
        <circle cy="2" r="4.5" fill="#81b193" opacity=".48"/><circle r="4.5" fill={j%3?'#9dcaa0':'#accea3'}/>
      </g>)}
    </g>)}
    <g fill="none">
      {Array.from({length:9},(_,i)=><path key={i} stroke="#abbf99" strokeWidth="1" opacity=".28" transform={'translate('+i*7+' '+i*8+')'}
        d="M-30 165 C94 215 101 257 37 290 S50 413 6 460 M205 490 Q206 368 317 363 T402 322 M568 3 Q532 99 658 103 T790 162 Q791 231 927 194"/>)}
      {streets.map((d,i)=><path d={d} stroke="#fffef8" strokeWidth={i%3?3:6} key={i}/>)}
    </g>
    {districts.map(([x,y,rotate,cols,rows],k)=><g key={k} transform={'translate('+x+' '+y+') rotate('+rotate+') translate('+(-cols*10)+' '+(-rows*10)+')'}>
      {Array.from({length:cols*rows},(_,i)=>{
        const u=i%cols*20,v=Math.floor(i/cols)*20
        return <g key={i}><path d={'M'+(u+18)+' '+v+'v18h-18'} fill="none" stroke="#fffdf5" strokeWidth="4"/>
          {random()>.17 && <rect x={u+random()*4} y={v+random()*5} width={6+random()*8} height={5+random()*6} rx="1.4"
            fill={['#d6cbbc','#d8d2c7','#c6cbc4','#e2cfb6'][Math.floor(random()*4)]} stroke="#ede6d7" strokeWidth="1"/>}
        </g>
      })}
    </g>)}
    <g strokeLinecap="round" fill="none">
      <path d="M-20 311 Q92 298 143 263 T291 244 T368 227" stroke="#a4d7eb" strokeWidth="9"/>
      <path d="M446 200 Q570 136 691 203 T924 238" stroke="#a4d7eb" strokeWidth="10"/>
      <path d={river} stroke="#c0dcbf" strokeWidth="68"/>
      <path d={river} stroke="#f5f4e5" strokeWidth="54"/>
      <path d={river} stroke="#83c8e5" strokeWidth="48"/>
      <path d={river} stroke="#9dd8ef" strokeWidth="43"/>
      <path d={river} stroke="#caedfa" strokeDasharray="14 25 46 10" strokeWidth="2" transform="translate(10 0)"/>
      <path d={river} stroke="#ceeff9" strokeDasharray="39 57 21 11" strokeWidth="1.5" transform="translate(-10 0)"/>
    </g>
    <g fill="#427e8c" opacity=".78" fontSize="13" fontWeight="600" letterSpacing="3">
      <text transform="translate(450 292) rotate(27)">River</text>
    </g>
  </svg>
})
const at=([x,y]:Point):CSSProperties=>({left:x/9+'%',top:y/4.8+'%'})
type Props={s:Scenario,toggle:(i:number)=>void,edit:()=>void,expand:()=>void,full?:boolean}
export function TownMap({s,toggle,edit,expand,full}:Props){
  const layout=match(s),closed=s.roads.filter(r=>r.closed).length
  if(!layout) return <div className="network">
    <h2><Route/> {s.name} road network</h2>
    <p>This custom network uses a road list. Select a road to change its status.</p>
    {s.roads.map((r,i)=><button className="row" onClick={()=>toggle(i)} key={i}>
      <span>{r.from} – {r.to}</span><b>{r.minutes} min</b>{r.closed?'Closed':'Open'}</button>)}
    {!s.roads.length&&<p>No roads in this exercise.</p>}
    <button className="btn" onClick={edit}><Pencil/> Edit locations</button>
  </div>
  return <>
    <div className="terrainBox">
      <Terrain/>
      <div className="links">
      <svg viewBox="0 0 900 480" preserveAspectRatio="none" aria-hidden="true" className="terrain">
        {layout.segments.map(([d],i)=><g key={i} strokeLinecap="round" fill="none">
          <path d={d} stroke="#577c6c" strokeOpacity=".14" strokeWidth="14" transform="translate(0 1)"/>
          <path d={d} stroke="#fff" strokeWidth="11"/>
          <path d={d} stroke={s.roads[i].closed?'#d64e3a':'#168877'} strokeDasharray={s.roads[i].closed?'13 14':'none'} strokeWidth="6"/>
        </g>)}
      </svg>
      {layout.points.map((p,i)=>{
        const village=i<s.villages.length, node=village?s.villages[i]:s.shelters[i-s.villages.length]
        const label=village?'Village '+node.id:node.id+' shelter'
        const sub='people' in node?count(node.people,'person','people'):count(node.places,'place')
        return <button className={'node '+(village?'village':'shelter')} style={at(p)} key={i} onClick={edit} aria-label={'Edit '+label+', '+sub}>
          <span className="marker">{village?<House/>:<Building2/>}</span>
          <span className="nodeText"><b>{village?<>Village {node.id}</>:<>{node.id}<span className="suffix"> shelter</span></>}</b><span>{sub}</span></span>
        </button>
      })}
      {layout.segments.map(([,x,y],i)=>{
        const r=s.roads[i]
        return <button key={i} className={'timeTag '+(r.closed?'closed':'')} aria-label={(r.closed?'Reopen ':'Close ')+r.from+'–'+r.to+', '+r.minutes+' min'}
          style={at([x,y])} onClick={()=>toggle(i)}>{r.closed?<><X/>Closed</>:r.minutes+' min'}</button>
      })}
      </div>
      <span className={'mapStatus float '+(closed?'closed':'')}><i/>{closed?count(closed,'road')+' closed':'All roads open'}</span>
      <button aria-label={full?'Exit expanded map':'Expand map'} className="expand float" onClick={expand}>{full?<Minimize2/>:<Expand/>}</button>
      <span className="north"><Compass size={22}/></span>
    </div>
    <div className="legend">
      <span><House className="villageInk"/>Village</span><span><Building2 className="teal"/>Shelter</span>
      <span><i className="line"/>Open road</span><span><i className="line blocked"/>Closed road</span>
    </div>
  </>
}
