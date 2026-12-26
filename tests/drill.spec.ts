import {test,expect,type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import {WARNING,firstTown,saveScenario} from '../src/engine'

const url=pathToFileURL(resolve(process.env.CRISISROUTE_HTML||'dist/index.html')).href
const snapshot=async(page:Page,name:string,fullPage=false)=>{
  if(process.env.DRILL_RECORDS)await page.screenshot({path:resolve(process.env.DRILL_RECORDS,name+'.png'),fullPage,animations:'disabled'})
}
const button=(p:Page,name:string|RegExp)=>p.getByRole('button',{name,exact:typeof name==='string'})
const closure=(p:Page,name:string)=>p.getByRole('switch',{name:name+' closure'})
const plans=async(p:Page,x:number,y:number)=>{
  await expect(p.getByTestId('nearest')).toHaveText(String(x))
  await expect(p.getByTestId('coordinated')).toHaveText(String(y))
}
const textFile=async(p:Page,label:RegExp)=>{
  await button(p,'Export').click()
  await expect(p.getByRole('dialog')).toContainText(WARNING)
  const incoming=p.waitForEvent('download')
  await button(p,label).click()
  const saved=await incoming
  const raw=await readFile(await saved.path(),'utf8')
  if(process.env.DRILL_RECORDS)await writeFile(resolve(process.env.DRILL_RECORDS,saved.suggestedFilename()),raw)
  return raw
}
const upload=async(p:Page,raw:string)=>p.locator('input[type=file]').setInputFiles({name:'exercise.json',mimeType:'application/json',buffer:Buffer.from(raw)})
const fit=async(p:Page)=>expect(await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(0)
const errors:string[]=[]
test.beforeEach(async({page})=>{
  errors.length=0
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(url+'#classic')
  await expect(page.getByRole('main')).toContainText(WARNING)
  await plans(page,100,100)
})
test.afterEach(()=>expect(errors).toEqual([]))

test('closed shortcut, allocations, order reversal, shortage and what-if undo',async({page:p})=>{
  await snapshot(p,'open')
  await button(p,'Close B–West, 5 min').click()
  await plans(p,60,100)
  await expect(closure(p,'B to West')).toBeChecked()
  await expect(p.locator('.insight')).toContainText('26 minutes')
  await expect(p.locator('.insight')).toContainText('40 places at East for B')
  const optimal=p.getByRole('table',{name:'Coordinated assignments'})
  await expect(optimal.getByRole('row').nth(1).getByRole('cell')).toHaveText(['20','40','0'])
  await expect(optimal.getByRole('row').nth(2).getByRole('cell')).toHaveText(['40','0','0'])
  await snapshot(p,'closure',true)
  await p.getByLabel('Arrival order').selectOption('B|A')
  await plans(p,100,100)
  await button(p,'Decrease West places').click()
  await plans(p,90,90)
  await button(p,'What if?').click()
  await expect(p.locator('.option').filter({hasText:'Reopen B–West'})).toContainText('90 assigned (+0)')
  await expect(p.locator('.option').filter({hasText:'Add 10 places at West'})).toContainText('100 assigned (+10)')
  await expect(p.locator('.tied')).toHaveCount(2)
  await snapshot(p,'capacity',true)
  await button(p,/Apply change .*at West/).click()
  await plans(p,100,100)
  await button(p,'Undo').click()
  await plans(p,90,90)
  await button(p,'Reset').click()
  await plans(p,100,100)
  await expect(closure(p,'B to West')).not.toBeChecked()
})
test('26 minute boundary, no path and unused places',async({page:p})=>{
  await closure(p,'B to West').click()
  await button(p,'Travel times').click()
  const row=p.getByRole('row').filter({hasText:'B → East → A → West'})
  await p.getByLabel('Time limit',{exact:true}).fill('25')
  await expect(row).toContainText('Over time limit')
  await expect(row).toContainText('26 min')
  await plans(p,60,100)
  await button(p,'Increase Time limit').click()
  await expect(row).toContainText('Eligible')
  await plans(p,100,100)
  await closure(p,'B to East').click()
  await plans(p,60,60)
  await expect(p.getByText('No open path',{exact:true})).toHaveCount(2)
  await button(p,'Reset').click()
  await closure(p,'B to West').click()
  await closure(p,'A to West').click()
  await plans(p,60,60)
  await button(p,'What if?').click()
  await expect(p.getByText('100 assigned (+40)',{exact:true})).toHaveCount(2)
  await expect(p.locator('.option').filter({hasText:'Add 10 places at West'})).toContainText('60 assigned (+0)')
})
test('JSON, readable report, reset, replay and forged totals',async({page:p})=>{
  await closure(p,'B to West').click()
  const raw=await textFile(p,/Save scenario/)
  expect(JSON.parse(raw).warning).toBe(WARNING)
  const report=await textFile(p,/Download report/)
  for(const expected of [WARNING,'B–West | 5 min | Closed','B → East → A → West | 26 min | Over time limit',
    'Nearest-first | 60 assigned | 40 unassigned','Coordinated | 100 assigned | 0 unassigned','West | 0/40 used | 40 unused'])
    expect(report).toContain(expected)
  await button(p,'Reset').click()
  await plans(p,100,100)
  await upload(p,raw)
  await plans(p,60,100)
  expect(await textFile(p,/Download report/)).toBe(report)
  await button(p,'Decrease West places').click()
  await plans(p,60,90)
  await button(p,'Reset').click()
  await plans(p,60,100)
  await upload(p,JSON.stringify({...JSON.parse(raw),served:9999}))
  await plans(p,60,100)
})
test('invalid and oversized files, invalid editor values and preservation',async({page:p})=>{
  await closure(p,'B to West').click()
  const ob=JSON.parse(saveScenario(firstTown()));ob.scenario.limit=-1
  for(const bad of ['{}','!invalid',JSON.stringify(ob),'a'.repeat(100001)]){
    await upload(p,bad)
    await expect(p.getByRole('alert')).toContainText('unchanged')
    await button(p,'Return to exercise').click()
    await plans(p,60,100)
    await expect(closure(p,'B to West')).toBeChecked()
  }
  const place=p.getByRole('textbox',{name:'West places'})
  for(const value of ['-5','9.9','','10000','NaN']){
    await place.fill(value)
    await expect(place).toHaveAttribute('aria-invalid','true')
    await plans(p,60,100)
    await place.press('Tab')
    await expect(place).toHaveValue('40')
  }
})
test('second network, guide, expanded map, zero populations and zero capacity',async({page:p})=>{
  await p.getByLabel('Town',{exact:true}).selectOption('1')
  await plans(p,6,7)
  await expect(p.getByRole('switch',{checked:true})).toHaveCount(2)
  await snapshot(p,'pine')
  await button(p,'Expand map').click()
  await expect(p.getByRole('dialog')).toContainText(WARNING)
  await p.getByRole('dialog').getByRole('button',{name:'Reopen Y–South, 4 min'}).click()
  await p.keyboard.press('Escape')
  await expect(closure(p,'Y to South')).not.toBeChecked()
  await button(p,'Drill guide').click()
  await button(p,'Start Riverbend drill').click()
  await button(p,'Edit village populations').click()
  for(const name of ['Village A people','Village B people'])await p.getByRole('textbox',{name}).fill('0')
  await button(p,'Done').click()
  await plans(p,0,0)
  await expect(p.getByRole('main')).not.toContainText('NaN')
  await button(p,'Reset').click()
  for(const name of ['East places','West places'])await p.getByRole('textbox',{name}).fill('0')
  await plans(p,0,0)
  await expect(p.getByText('100 unassigned')).toHaveCount(2)
})
test('narrow keyboard drill reaches controls in tab order',async({page:p})=>{
  await p.setViewportSize({width:390,height:844})
  async function tabTo(label:string){
    for(let n=0;n<60;n++){
      await p.keyboard.press('Tab')
      const active=p.locator(':focus')
      if(await active.count()&&await active.getAttribute('aria-label')===label)return
    }
    throw new Error('Keyboard did not reach '+label)
  }
  await fit(p)
  await tabTo('Close B–West, 5 min')
  await p.keyboard.press('Enter')
  await plans(p,60,100)
  await snapshot(p,'phone',true)
  await tabTo('Arrival order')
  await p.keyboard.press('ArrowDown')
  await plans(p,100,100)
  await tabTo('Decrease West places')
  await p.keyboard.press('Space')
  await plans(p,90,90)
  await fit(p)
})
test('map labels and controls stay separate on narrow and desktop layouts',async({page:p})=>{
  for(const width of [320,360,390,412,510,511,680,780,881,940,1024,1280,1440]){
    await p.setViewportSize({width,height:850})
    for(const t of ['0','1']){
      await p.getByLabel('Town',{exact:true}).selectOption(t)
      await fit(p)
      if(width===320 && t==='0')await snapshot(p,'narrow-after')
      const overlaps=await p.locator('.node,.timeTag,.mapStatus,.expand').evaluateAll(els=>{
        const boxes=els.map(e=>e.getBoundingClientRect())
        return boxes.flatMap((b,i)=>boxes.flatMap((c,j)=>
          j>i && b.left<c.right&&c.left<b.right&&b.top<c.bottom&&c.top<b.bottom ?
          [els[i].textContent+' overlaps '+els[j].textContent]:[]))
      })
      expect(overlaps,'width '+width+' fixture '+t).toEqual([])
    }
  }
})
test('custom network without map and more than three villages',async({page:p})=>{
  const s=firstTown()
  s.name='Meadow'
  s.villages.push({id:'C',people:1},{id:'D',people:4})
  s.order.push('C','D');s.roads=[]
  await upload(p,saveScenario(s))
  await plans(p,0,0)
  await expect(p.getByText('Meadow road network')).toBeVisible()
  await p.getByRole('button',{name:'Move up'}).last().click()
  expect(JSON.parse(await textFile(p,/Save scenario/)).scenario.order).toEqual(['A','B','D','C'])
})
