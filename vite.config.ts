import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/inter',
  '@fontsource-variable/manrope',
]
const notices =
  packages.map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8')).join('\n\n') +
  '\n' +
  readFileSync('data/FLOOD-MAP-LICENSE.txt', 'utf8') +
  '\n' +
  readFileSync('data/SOURCES.md', 'utf8') +
  '\n' +
  readFileSync('data/south/SOURCES.md', 'utf8') +
  '\n' +
  readFileSync('data/south/POPULATION.md', 'utf8') +
  '\n' +
  readFileSync('data/flow/SOURCES.md', 'utf8')
export default defineConfig({
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'offline-notices',
      transformIndexHtml: (html) =>
        html.replace(
          '</body>',
          () =>
            '<template id="license-notices">' +
            notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
            '</template></body>',
        ),
    },
  ],
  build: { target: 'es2022', cssCodeSplit: false },
})
