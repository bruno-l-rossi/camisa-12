import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { TIMES } from '../app/times.js';
const le = f => fs.readFileSync(new URL('../app/' + f, import.meta.url), 'utf8'), base = JSON.parse(le('manifest.webmanifest')), css = le('app.css');
test('cada time tem o seu manifesto, igual ao padrão menos na cor da barra do celular', () => {
  for (const k in TIMES) { const { theme_color, ...m } = JSON.parse(le(`manifest-${k}.webmanifest`)), { theme_color: _, ...b } = base; assert.deepEqual(m, b, k);
    const bloco = css.match(new RegExp(`html\\[data-time=${k}\\]\\{([^}]*)\\}`))?.[1] || css.match(/:root\{([^}]*)\}/)[1]; assert.equal(theme_color, bloco.match(/--azul:(#\w{6})/)[1], k); assert.ok(le('sw.js').includes(`'/manifest-${k}.webmanifest'`), k); }
});
test('o id é o mesmo de quem já instalou: com outro, o Chrome acharia que é outro app', () => assert.equal(new URL(base.id, 'https://x.dev').href, new URL(base.start_url, 'https://x.dev/manifest.webmanifest').href));
