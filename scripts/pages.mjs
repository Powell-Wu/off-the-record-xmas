import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs'
for (const route of ['changelog', 'c/sample', 'advent/1']) {
  mkdirSync('pages/' + route, { recursive: true })
  copyFileSync('pages/index.html', 'pages/' + route + '/index.html')
}
writeFileSync('pages/.nojekyll', '')
