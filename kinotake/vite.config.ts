import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  build: { reportCompressedSize: false },
  plugins: [{
    name: 'licenses',
    generateBundle() {
      const packages = ['matter-js','@fontsource/dela-gothic-one','@fontsource/m-plus-rounded-1c','@fontsource/lilita-one']
      const licenses = packages.map(name => name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8'))
      this.emitFile({ type:'asset', fileName:'licenses.txt', source:licenses.join('\n\n') })
    },
  }],
})
