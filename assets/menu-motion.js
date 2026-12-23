// Плавные выпадающие меню на копии сайта: всё, что открывает кнопка с aria-controls (меню «Каталог», бургер),
// появляется и уходит за 220/180 мс (прозрачность и сдвиг) (меню по клику не закрывается от движения мыши), с клавиатуры фокус идёт в меню.
// Код клиента дальше переключает свой класс open; здесь только движение. prefers-reduced-motion выключает его.
(()=>{const calm=matchMedia('(prefers-reduced-motion: reduce)'),seen=new WeakSet();
const watch=el=>{if(!el||seen.has(el))return;seen.add(el);let open=el.classList.contains('open'),shown='';
new MutationObserver(()=>{const now=el.classList.contains('open');if(now===open)return;open=now;el.getAnimations().forEach(a=>a.cancel());
if(now){el.style.display='';el.style.pointerEvents='';shown=getComputedStyle(el).display;if(!calm.matches)el.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});}
else if(shown&&!calm.matches){el.style.display=shown;el.style.pointerEvents='none';const a=el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6px)'}],{duration:180,easing:'ease-in',fill:'forwards'});a.onfinish=()=>{if(!open){el.style.display='';el.style.pointerEvents='';a.cancel();}};}
}).observe(el,{attributes:true,attributeFilter:['class']});};
const boot=()=>{document.querySelectorAll('[aria-controls][aria-expanded]').forEach(b=>{const el=document.getElementById(b.getAttribute('aria-controls'));watch(el);
b.addEventListener('click',e=>{if(e.detail===0)setTimeout(()=>{if(el?.classList.contains('open'))el.querySelector('a,button,input')?.focus();},30);});
});};
document.readyState==='loading'?addEventListener('DOMContentLoaded',boot):boot();})();
