import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// After the build, write the list of built files and a version into dist/sw.js
const swPrecache = () => ({
  name: 'sw-precache',
  apply: 'build',
  closeBundle() {
    const out = 'dist';
    const list = ['/'];
    const walk = (d) => {
      for (const f of fs.readdirSync(path.join(out, d))) {
        const rel = d ? d + '/' + f : f;
        if (fs.statSync(path.join(out, rel)).isDirectory()) walk(rel);
        else if (rel !== 'sw.js') list.push('/' + rel);
      }
    };
    walk('');
    const file = path.join(out, 'sw.js');
    const s = fs.readFileSync(file, 'utf8').replace('__FILES__', JSON.stringify(list)).replace('__VERSION__', Date.now().toString(36));
    fs.writeFileSync(file, s);
  },
});

export default defineConfig({ plugins: [react(), swPrecache()] });
