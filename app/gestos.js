// Deslizar pro lado troca de tela. O dedo leva a tela junto; passou do ponto, troca; senão, ela volta.
// Tabela e filtros que rolam pro lado têm a vez: a tela só troca quando eles já estão no fim daquele lado.
const BORDA = 24, DECIDE = 12, PASSA = 64; // a borda é do gesto de voltar do celular
const rolador = (n, el) => { for (; n && n !== el; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return n; return null; };
// 1 é a tela da direita (dedo pra esquerda), -1 a da esquerda, 0 é rolagem ou toque.
export const lado = (dx, dy) => Math.abs(dx) > DECIDE && Math.abs(dx) > Math.abs(dy) * 1.4 ? dx < 0 ? 1 : -1 : 0;
export const troca = (dx, ms) => Math.abs(dx) > PASSA || (Math.abs(dx) > 28 && Math.abs(dx) / ms > .5);

// `pode(alvo)`: se vale deslizar agora. `calma`: a pessoa pediu menos movimento.
// `destino(lado)`: null se não há vizinha, ou { alvo: o que anda com o dedo, poe(caixa, lado): põe a vizinha ao lado e devolve o que tirar no fim, larga(): já decidiu trocar, vai(caixa): assume a vizinha }.
export function deslize(el, { pode, destino, calma }) {
  let t = null, indo = false;
  const poe = (g, x, ms = 0) => { for (const n of [g.alvo, g.viz]) if (n) { n.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.7,.3,1)` : 'none'; n.style.transform = `translateX(${x}px)`; } return ms ? new Promise(f => setTimeout(f, ms)) : null; };
  const limpa = g => { g.alvo.removeAttribute('style'); g.fora?.remove(); };
  // O resto do gesto é ouvido em quem recebeu o toque: se a tela for redesenhada no meio, ele sai dela e os avisos do dedo não chegam mais em `el`.
  let solta = () => {}, ult = null; // `ult`: gesto que ainda está voltando pro lugar
  el.addEventListener('touchstart', e => {
    const p = e.touches[0]; t = null; solta(); if (indo) return; if (ult) { limpa(ult); ult = null; } if (e.touches.length > 1 || p.clientX < BORDA || p.clientX > innerWidth - BORDA || (window.visualViewport?.scale || 1) > 1.02 || !pode(e.target)) return;
    const r = rolador(e.target, el); t = { x: p.clientX, y: p.clientY, em: e.timeStamp, l: 0, dx: 0, r: r && [r.scrollLeft > 2, r.scrollLeft < r.scrollWidth - r.clientWidth - 2] };
    const a = e.target; a.addEventListener('touchmove', move, { passive: true }); a.addEventListener('touchend', fim); a.addEventListener('touchcancel', fim);
    solta = () => { a.removeEventListener('touchmove', move); a.removeEventListener('touchend', fim); a.removeEventListener('touchcancel', fim); solta = () => {}; };
  }, { passive: true });
  const volta = async g => { ult = g; if (!calma()) await poe(g, 0, 180); if (ult === g) { limpa(g); ult = null; } };
  const move = e => {
    if (!t) return; if (e.touches.length > 1) { if (t.l) volta(t); t = null; return; }
    const dx = e.touches[0].clientX - t.x, dy = e.touches[0].clientY - t.y;
    if (!t.l) {
      if (Math.abs(dy) > DECIDE && Math.abs(dy) >= Math.abs(dx)) { t = null; return; }
      const l = lado(dx, dy); if (!l) return; if (t.r?.[l > 0 ? 1 : 0]) { t = null; return; }
      t.l = l; t.d = destino(l); t.alvo = t.d?.alvo || el;
      if (t.d && !calma()) { t.viz = document.createElement('div'); t.viz.className = 'viz'; t.fora = t.d.poe(t.viz, l); t.fora.inert = true; }
    }
    t.dx = t.l > 0 ? Math.min(0, dx) : Math.max(0, dx); if (!calma()) poe(t, t.d ? t.dx : t.dx * .2); // sem vizinha, a tela resiste
  };
  const fim = async e => {
    const g = t; t = null; solta(); if (!g?.l) return;
    if (e.type === 'touchcancel' || !g.d || !troca(g.dx, e.timeStamp - g.em)) return volta(g);
    indo = true; const w = g.alvo.offsetWidth || innerWidth;
    try { g.d.larga?.(); if (!calma()) await poe(g, -g.l * w, Math.max(130, Math.round(250 * (1 - Math.abs(g.dx) / w)))); const p = g.d.vai(g.viz); limpa(g); await Promise.race([p, new Promise(f => setTimeout(f, 700))]); }
    finally { limpa(g); indo = false; }
  };
}
