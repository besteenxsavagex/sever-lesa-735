// Сортировка и фильтр каталога на копии сайта: цена и модель строго из data.json заказчика, карточки остаются его.
(()=>{const me=document.currentScript;addEventListener('DOMContentLoaded',()=>{
const cards=[...document.querySelectorAll('article.pcard')];if(cards.length<4)return;const grid=cards[0].parentElement;
const idOf=c=>(c.querySelector('a[href*="product/"]')?.getAttribute('href').match(/product\/([^/]+)/)||[])[1];
fetch(new URL('../data.json',me.src)).then(r=>r.json()).then(d=>{
const by={};d.products.forEach(p=>by[p.id]=p);
const rows=cards.map((c,i)=>{const p=by[idOf(c)]||{};const m=(p.name||'').match(/[A-ZА-ЯЁ]{2,}[-‑ ]?\d+(?:[.,]\d+)?/);return{c,i,price:+p.price||0,name:p.name||c.textContent.trim(),model:m?m[0].replace(/[‑ ]/,'-'):''}});
const models=[...new Set(rows.map(r=>r.model).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
const bar=document.createElement('div');bar.className='cat-tools';bar.setAttribute('role','group');bar.setAttribute('aria-label','Сортировка и фильтр');
const st='min-height:44px;padding:0 12px;border:1px solid var(--line,#e1e3e7);border-radius:10px;background:#fff;color:inherit;font:inherit';
bar.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 18px';
bar.innerHTML=`<label style="display:flex;gap:6px;align-items:center">Сортировка <select data-s style="${st}"><option value="">как в каталоге</option><option value="pa">сначала дешевле</option><option value="pd">сначала дороже</option><option value="n">по названию</option></select></label>`+
`<label style="display:flex;gap:6px;align-items:center">Цена от <input data-lo type="number" min="0" inputmode="numeric" style="${st};width:110px"></label><label style="display:flex;gap:6px;align-items:center">до <input data-hi type="number" min="0" inputmode="numeric" style="${st};width:110px"> ₽</label>`+
(models.length>1?`<label style="display:flex;gap:6px;align-items:center">Модель <select data-m style="${st}"><option value="">все</option>${models.map(m=>`<option>${m}</option>`).join('')}</select></label>`:'')+
`<span data-n aria-live="polite" style="color:var(--muted,#656a73)"></span>`;
grid.before(bar);const q=s=>bar.querySelector(s);
const go=()=>{const s=q('[data-s]').value,lo=+q('[data-lo]').value||0,hi=+q('[data-hi]').value||0,m=q('[data-m]')?.value||'';
const ok=r=>(!m||r.model===m)&&(!lo||r.price>=lo)&&(!hi||(r.price&&r.price<=hi));
const list=[...rows].sort((a,b)=>s==='pa'?(a.price||1e12)-(b.price||1e12):s==='pd'?b.price-a.price:s==='n'?a.name.localeCompare(b.name,'ru',{numeric:true}):a.i-b.i);
let n=0;list.forEach(r=>{const on=ok(r);r.c.hidden=!on;if(on)n++;grid.append(r.c)});q('[data-n]').textContent=`Показано ${n} из ${rows.length}`;};
bar.addEventListener('input',go);bar.addEventListener('change',go);go();}).catch(()=>{});});})();
