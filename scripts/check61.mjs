// Keep the original full project command intact, and check a fresh observation from that run.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { compareExercise, validatePlan, reviewSnapshot } from './closure61.mjs'
import assert from 'node:assert/strict'

const mode = process.argv[2]
assert.ok(['--plan', '--run'].includes(mode))
const id = randomUUID(), dir = 'verification/' + id
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const read = path => JSON.parse(readFileSync(path,'utf8'))
const git = (...args) => {
  try { return execFileSync('git',args,{stdio:['ignore','pipe','ignore'],encoding:'utf8'}).trim() }
  catch { return null } // Portable source has no .git.
}
const planFile = 'docs/evidence/closure61.json', inputs = 'data/release-inputs.sha256.json'
const now = () => new Date().toISOString()
const source = () => ({head:git('rev-parse','HEAD'), clean:git('status','--porcelain') === ''})
const run = {id,mode,start:now(),source:source(),stages:[],passed:false}
mkdirSync(dir,{recursive:true})

function step(name,args) {
  const start=now()
  const {status,signal,error}=spawnSync(process.execPath,args,{stdio:'inherit',
    env:{...process.env,CRISISROUTE_CHECK_ID:id}})
  run.stages.push({name,start,end:now(),status,signal})
  if (error || status !== 0) throw new Error(name+' failed')
}

try {
  const p=read(planFile)
  run.plan=digest(planFile)
  validatePlan(p)
  run.inputs=digest(inputs)
  assert.equal(run.inputs,p.inputs,'Unexpected input manifest')
  assert.equal(read('package.json').version,'0.'+p.exercise,'Wrong product version')
  for (const row of p.rows) if (row.baseline) assert.ok(existsSync(row.baseline), 'Missing '+row.id+' reference')
  step('Closure rules',['--test','tests/closure61.test.mjs'])
  console.log('Closure plan verified. Local checks do not grant approval.')
  if (mode === '--plan' && process.argv[3]) {
    // Files are owner-maintained. Keep evidence, paths and validation errors out of CI receipts.
    assert.ok(run.source.clean, 'Verify private progress only on the clean candidate checkout')
    let state
    try { state=reviewSnapshot(p,run.source.head,run.plan,read(process.argv[3])) }
    catch { throw new Error('Progress rejected. Check its candidate, plan digest, history and prerequisites.') }
    const pending=p.rows.filter(row=>!state.current[row.id])
    console.log('Records:',16-pending.length,'of 16. Open:',pending.map(r=>r.id).join(' ') || 'none')
    console.log('This checks consistency only. Proof and sign-off require human review.')
    if (state.results.at(-1)?.status === 'mismatch') throw new Error('Last observation did not meet the stated target')
  }
  if (mode === '--run') {
    assert.ok(!process.env.CRISISROUTE_HTML,'Use the rebuilt file for the full check')
    assert.ok(process.env.npm_execpath,'Use npm run check')
    run.expected={html:p.html,inputs:p.inputs,exercise:p.expected}
    step('Project checks',[process.env.npm_execpath,'run','check:project'])
    run.html=digest('dist/index.html')
    run.measured=read(dir+'/observed.json')
    run.mismatches=compareExercise(p,run.measured)
    assert.deepEqual(run.mismatches,[],'Exercise differs from the plan')
    assert.equal(run.html,p.html,'Unexpected HTML change')
    assert.equal(digest(inputs),run.inputs,'Manifest changed during this check')
    assert.equal(digest(planFile),run.plan,'Plan changed during this check')
    assert.deepEqual(source(),run.source,'Source revision or cleanliness changed during this check')
    console.log('Fresh UI, exports, demonstration key, HTML and input identity agree.')
  }
  run.passed=true
} catch (error) {
  if (existsSync(dir+'/observed.json')) {
    try {
      run.measured=read(dir+'/observed.json')
      run.mismatches=compareExercise({expected:run.expected.exercise},run.measured)
    } catch { run.mismatches=['incomplete observation'] }
  }
  run.failure=error.message
  console.error(error)
  process.exitCode=1
} finally {
  run.end=now()
  writeFileSync(dir+'/result.json',JSON.stringify(run,null,2)+'\n',{flag:'wx'})
  console.log('Local check record:',dir+'/result.json')
}
