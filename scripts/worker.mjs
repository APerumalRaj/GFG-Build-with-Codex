import { readFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
if (existsSync('.openai/hosting.json')) {
  mkdirSync('dist/.openai', { recursive: true })
  copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
  const html = gzipSync(readFileSync('dist/index.html'), { level: 9 }).toString('base64')
  await build({
    entryPoints: ['src/flow/worker.ts'],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    minify: true,
    define: { __HTML__: JSON.stringify(html) },
    outfile: 'dist/server/index.js',
  })
}
