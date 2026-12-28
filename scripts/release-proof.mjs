import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {execFileSync} from 'node:child_process'
const output=process.argv[2]
if(!output)throw Error('Usage: node scripts/release-proof.mjs PATH')
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const proof={generatedAt:new Date().toISOString(),revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 node:process.version,platform:process.platform,
 artifact:{name:'dist/index.html',sha256:hash('dist/index.html')},
 inputs:{name:'data/release-inputs.sha256.json',sha256:hash('data/release-inputs.sha256.json')},
 note:'Artifact identity only. Inspect actual check logs separately for software results and scientific limitations.'}
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,JSON.stringify(proof,null,2)+'\n')
console.log(JSON.stringify(proof))
