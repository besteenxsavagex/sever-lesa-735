// Живой чертёж к калькулятору: секции по 3 м, ярусы по 2 м, настил, лестница; как на ЛЕТТО, в цветах Север-лесов.
(()=>{const f=document.querySelector('[data-calc]'),box=document.querySelector('[data-cdraw]');if(!f||!box)return;
const ns='http://www.w3.org/2000/svg',el=(t,a)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);return e};
function draw(){const L=Math.max(3,+f.L.value||3),H=Math.max(2,+f.H.value||2),D=Math.max(1,parseInt(f.D.value)||1),S=Math.max(1,parseInt(f.S.value)||1);
const n=Math.ceil(L/3),t=Math.ceil(H/2),sn=Math.min(n,14),st=Math.min(t,10),W=560,Hh=380,pad=64,cw=(W-pad*2)/sn,ch=Math.min((Hh-pad*2)/st,cw*.9),top=Hh-pad-ch*st;
const s=el('svg',{viewBox:`0 0 ${W} ${Hh}`,role:'img','aria-label':`Схема: ${n} секций по 3 м, ${t} ярусов по 2 м`});
s.append(el('rect',{x:pad-10,y:top-10,width:cw*sn+20,height:ch*st+10,fill:'#fff1e2',rx:6}));
for(let j=0;j<st;j++){const y=top+j*ch,deck=st-j<=D;for(let i=0;i<sn;i++){const x=pad+i*cw;
if(i<Math.min(S,sn))s.append(el('line',{x1:x+cw*.15,y1:y+ch,x2:x+cw*.45,y2:y,stroke:'#656a73','stroke-width':2}));
s.append(el('line',{x1:x,y1:y+ch,x2:x+cw,y2:y,stroke:'#c9ccd2','stroke-width':1.2}));
if(deck)s.append(el('rect',{x:x+1,y:y-3,width:cw-2,height:5,fill:'#a84f00'}));
s.append(el('line',{x1:x,y1:y+ch*.45,x2:x+cw,y2:y+ch*.45,stroke:'#e96200','stroke-width':1.4,opacity:.7}));}}
for(let i=0;i<=sn;i++){const x=pad+i*cw;s.append(el('line',{x1:x,y1:top-8,x2:x,y2:top+ch*st,stroke:'#e96200','stroke-width':3,'stroke-linecap':'round'}));s.append(el('rect',{x:x-7,y:top+ch*st,width:14,height:5,fill:'#141519'}));}
const tx=(x,y,v,a='middle')=>{const e=el('text',{x,y,'text-anchor':a,'font-size':22,fill:'#33363d','font-weight':600});e.textContent=v;s.append(e)};
tx(pad+cw*sn/2,Hh-12,`длина ${L} м · ${n} секц. по 3 м`+(n>sn?' (показана часть)':''));
tx(pad-16,top+ch*st/2,`${H} м`,'end');tx(pad+cw*sn+14,top+ch*(st-.5),'ярус 2 м','start');
box.replaceChildren(s);}
f.addEventListener('input',draw);f.addEventListener('change',draw);draw();})();
