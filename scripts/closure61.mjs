// Shared by the offline tracker and tests. All records supplied here are private.
// The baseline references describe dated local checks. They never authorize release.
function requireThat(condition, message) {
  if (!condition) throw new Error(message)
}
const hash = /^[0-9a-f]{64}$/
const revision = /^[0-9a-f]{40}$/
const isRecord = obj => obj && typeof obj === 'object' && !Array.isArray(obj)
const rules = ['yes','candidate','inputs','html','pack','digest','run','max60','max120']
export function validatePlan(p) {
  requireThat(p.version === '6.1-C' && p.exercise === '6.1' && revision.test(p.reference)
    && hash.test(p.html) && hash.test(p.inputs), 'Invalid exercise identity')
  const waves = ['S3 R1 R2 R3 D1 H1','D2 S1 S2','R4 H2 H3','D3 S4','D4 H4']
  requireThat(p.expected.gaps[0]-p.expected.gaps[2] === 474 &&
    p.expected.matched + p.expected.unknown === p.expected.planned &&
    p.expected.hold === true && p.expected.externalRequests === 0, 'Exercise control mismatch')
  const seen = new Set()
  for (const [w, ids] of waves.entries()) {
    requireThat(p.waves[w] && p.slots[w] && p.rows.filter(r => r.w === w).map(r=>r.id).join(' ') === ids,
      'Incorrect membership in C' + w)
  }
  for (const r of p.rows) {
    requireThat(!seen.has(r.id) && r.dep.every(id => seen.has(id)), 'Duplicate, missing or circular prerequisite')
    requireThat(r.title && r.exit && r.owner && Number.isInteger(r.mins) && r.mins > 0, 'Missing exit detail')
    requireThat(Boolean(r.baseline) === (r.w === 0 || r.id === 'D2'), 'Baseline is frozen')
    requireThat(r.fields.length && new Set(r.fields.map(f=>f[0])).size === r.fields.length, 'Invalid fields')
    for (const [key,label,rule] of r.fields)
      requireThat(/^[a-z]+$/.test(key) && label && (Number.isInteger(rule) || rules.includes(rule)), 'Invalid rule')
    seen.add(r.id)
  }
  for (const [child,parent] of [['H2','R4'],['H3','H2'],['D3','H3'],['S4','D3'],['D4','S4'],['H4','D4']])
    requireThat(p.rows.find(r=>r.id === child)?.dep.includes(parent),'Release checks must stay ordered')
  const ancestors = new Set()
  function visit(id) {
    const row = p.rows.find(r => r.id === id)
    for (const dep of row.dep) if (!ancestors.has(dep)) { ancestors.add(dep); visit(dep) }
  }
  visit('H4')
  requireThat(seen.size === 16 && ancestors.size === 15, 'Final sign-off must cover all other checks')
}

export function target(p, sha, current, rule) {
  if (Number.isInteger(rule)) return String(rule)
  return {yes:'yes',candidate:sha,inputs:p.inputs,html:p.html,pack:current.S4?.actual.pack,
    run:'positive run number', digest:'64 hex digits', max60:'0 < seconds ≤ 60',max120:'0 < seconds ≤ 120'}[rule]
}
export function mismatches(p, sha, current, row, actual) {
  requireThat(isRecord(actual) && Object.keys(actual).length === row.fields.length, 'Invalid observation')
  const issues = []
  for (const [key,label,rule] of row.fields) {
    const value = actual[key]
    requireThat(Object.hasOwn(actual,key) && typeof value === 'string' && value.length <= 128, 'Invalid field')
    const want = target(p,sha,current,rule)
    let ok = value === want
    if (rule === 'digest') ok = hash.test(value)
    if (rule === 'run') ok = /^[1-9][0-9]{0,19}$/.test(value)
    if (rule === 'max60' || rule === 'max120')
      ok = /^\d+(\.\d+)?$/.test(value) && Number(value) > 0 && Number(value) <= Number(rule.slice(3))
    if (!ok) issues.push(label+' — expected '+want+', observed '+(value || 'missing'))
  }
  return issues
}

// Rebuild state on every load. Never accept a serialized pass flag.
export function replay(p, sha, events) {
  validatePlan(p)
  requireThat(revision.test(sha) && Array.isArray(events), 'Missing candidate or history')
  const current = Object.create(null), results = []
  for (const r of p.rows) if (r.baseline) current[r.id] = {baseline:r.baseline}
  for (const event of events) {
    const {id,note,at,reopen,actual} = event
    const r = p.rows.find(row => row.id === id)
    requireThat(r && typeof note === 'string' && note.trim().length >= 8 && note.length <= 900 &&
      typeof at === 'string' && new Date(at).toISOString() === at, 'Invalid evidence reference')
    if (reopen === true) {
      requireThat(current[id], 'Cannot reopen an incomplete check')
      delete current[id]
      const removed = [id]
      // Rows are topologically ordered and remain so after plan validation.
      for (const child of p.rows) if (current[child.id] && child.dep.some(d => !current[d])) {
        removed.push(child.id)
        delete current[child.id]
      }
      results.push({status:'reopened',removed,issues:[]})
      continue
    }
    requireThat(reopen === undefined && !current[id] && r.dep.every(d => current[d]), 'Missing prerequisite or already recorded')
    const issues = mismatches(p,sha,current,r,actual)
    if (!issues.length) current[id] = event
    results.push({status:issues.length ? 'mismatch' : 'recorded',issues})
  }
  return {current,results}
}

// Nested JSON object order carries no meaning. Sequence order matters for intervention plans.
function same(a,b) {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v,i)=>same(v,b[i]))
  if (isRecord(a)) return isRecord(b) && Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([k,v])=>Object.hasOwn(b,k) && same(v,b[k]))
  return a === b
}
export function compareExercise(p, measured) {
  return Object.keys(p.expected).filter(key => !same(p.expected[key],measured?.[key]))
}

export function reviewSnapshot(plan, sha, planDigest, snapshot) {
  requireThat(snapshot?.format === 'crisisroute-closure-v2' && snapshot.revision === sha &&
    snapshot.planDigest === planDigest && hash.test(planDigest), 'Wrong progress file, revision or plan')
  return replay(plan,sha,snapshot.events)
}
