'use strict';
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
let paused=still;const loops=[];
// Runs draw(t,dt) only while its element is on screen.
function loop(el,draw){const L={on:false,draw,t:0,dirty:true};loops.push(L);new IntersectionObserver(e=>{L.on=e[e.length-1].isIntersecting;L.dirty=true},{rootMargin:'60px'}).observe(el);return L}
let last=0;requestAnimationFrame(function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!document.hidden&&!paused){mass(dt);pullAll(dt)}if(!document.hidden)for(const L of loops)if(L.on&&(!paused||L.dirty)){if(!paused)L.t+=dt;L.dirty=false;L.draw(L.t,paused?0:dt)}requestAnimationFrame(tick)});
const root=document.documentElement,TH={};const rgb=v=>{const m=v.trim().replace('#','');return[0,2,4].map(i=>parseInt(m.slice(i,i+2),16)/255)};
function readTheme(){const f=(q)=>{const e=getComputedStyle($(q)),g=n=>e.getPropertyValue(n).trim();return{bg:g('--bg'),fg:g('--fg'),ac:g('--ac')}};Object.assign(TH,{calm:root.dataset.look==='calm',ink:root.dataset.mode==='light',hole:f('.stage'),uil:f('#uil'),sky:f('#reijan'),warp:f('#future'),water:f('#contact')})}readTheme();
const wake=()=>loops.forEach(L=>L.dirty=true);addEventListener('resize',wake);
function glOf(c,opt){const g=c.getContext('webgl2',{antialias:false,alpha:false,...opt});if(!g)return null;g.prog=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return{p,u}};return g}

/* Black hole. Each ray is a photon path in Schwarzschild spacetime (radius of the horizon = 1),
   bent by a = -1.5 h^2 x / r^5. The disc starts at the last stable orbit, r = 3. */
const SCENE=`uniform vec2 uRes,uOff,uCellPx;uniform float uT,uD,uFade;uniform vec3 uM;uniform vec2 uView;uniform int uN;in vec2 v;out vec4 o;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.55+ns(p*2.1)*.28+ns(p*4.3)*.17;}
vec3 heat(float t){return vec3(1.,.33,.07)*smoothstep(.05,.5,t)+vec3(.0,.42,.25)*smoothstep(.4,1.1,t)+vec3(0.,.25,.75)*smoothstep(.85,1.9,t);}
vec3 sky(vec3 d){vec3 c=vec3(0);for(int k=0;k<2;k++){vec3 q=d*(k==0?38.:80.),i=floor(q);float s=h3(i+float(k)*7.);if(s>.965){vec3 w=fract(q)-.5;c+=mix(vec3(1.,.72,.5),vec3(.7,.82,1.),h3(i+3.))*smoothstep(.32,.0,length(w))*(s-.965)*32.;}}
float b=dot(d,normalize(vec3(.35,.85,-.4)));float m=fb(d*5.);c+=vec3(.30,.22,.26)*exp(-b*b*22.)*m*m*.5;return c;}
float gas(vec2 p,float r,float ph){float a=ph*2.3/pow(r,1.5)*2.;float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;return fb(vec3(p*1.15,r*2.6));}
void main(){vec2 uv=(gl_FragCoord.xy*uCellPx-.5*uRes)/min(uRes.y,uRes.x*1.25);vec2 mq=uv-uM.xy;uv-=uM.z*mq/(dot(mq,mq)+uM.z*.35);uv-=uOff;
float el=.14+.1*uView.y,az=.4*uView.x;vec3 ro=uD*vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)),f=normalize(-ro),rt=normalize(cross(vec3(0,1,0),f)),up=cross(f,rt);
float tl=-.22;uv=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*uv;
vec3 x=ro,d=normalize(f*1.25+rt*uv.x+up*uv.y);vec3 hh=cross(x,d);float h2=dot(hh,hh);vec3 col=vec3(0);float tr=1.;bool in_=false;
for(int i=0;i<uN;i++){float r=length(x);if(r<1.){in_=true;break;}if(r>uD+4.&&dot(x,d)>0.)break;
float dt=clamp(r*.11,.04,1.4);if(abs(x.y)<.6&&r<13.)dt=min(dt,.45);vec3 a=-1.5*h2*x/pow(r,5.);d+=a*dt*.5;vec3 n=x+d*dt;float r2=length(n);d+=-1.5*h2*n/pow(r2,5.)*dt*.5;
if(x.y*n.y<0.){vec3 q=mix(x,n,x.y/(x.y-n.y));float R=length(q);if(R>2.7&&R<12.5){float P=9.,p1=mod(uT,P),p2=mod(uT+P*.5,P),w=abs(p1/P*2.-1.);float g1=mix(gas(q.xz,R,p1-P*.5),gas(q.xz,R,p2-P*.5),w);
vec3 vd=normalize(vec3(-q.z,0,q.x));float be=sqrt(.5/(R-1.));float g=sqrt(max(0.,1.-1./R))*sqrt(1.-be*be)/(1.+be*dot(vd,normalize(d)));
float T=pow(3./R,.75)*g*1.9;float e=smoothstep(2.7,3.4,R)*smoothstep(12.5,6.,R)*(.25+1.7*g1*g1);float al=clamp(e*1.5,0.,.93);col+=tr*heat(T)*e*pow(g,3.)*2.6;tr*=1.-al;}}
x=n;if(tr<.03)break;}
if(!in_&&tr>.03)col+=tr*sky(normalize(d));col*=uFade;float ex=mix(.42,1.15,smoothstep(3.,20.,uD));o=vec4(1.-exp(-col*ex),1);}`;
const QUAD='out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0,1);}';
const SHOW=`uniform sampler2D uLo,uHi,uGl;uniform vec2 uPx,uCell,uGrid,uLens;uniform float uRad,uNg,uShade,uInk,uSat;uniform vec3 uPaper;in vec2 v;out vec4 o;
void main(){vec2 c=floor(gl_FragCoord.xy/uCell),f=fract(gl_FragCoord.xy/uCell);vec3 a=texelFetch(uLo,ivec2(min(c,uGrid-1.)),0).rgb;float l=max(a.r,max(a.g,a.b));float k=floor(clamp(pow(l,.75)*uNg,0.,uNg-1.));
float m=texture(uGl,vec2((k+f.x)/uNg,1.-f.y)).r;vec3 hue=a/max(l,.001);hue=mix(vec3(dot(hue,vec3(.35,.45,.2))),hue,uSat);m*=1.-uShade*smoothstep(.72,.0,v.y)*smoothstep(1.,.2,v.x);vec3 col=uInk>.5?mix(uPaper,hue*hue*mix(.62,.1,l),m*mix(.5,1.,l)):mix(uPaper,hue*mix(.45,1.,l),m);
float d=length(gl_FragCoord.xy-uLens)-uRad;if(uRad>1.){vec3 h=texture(uHi,v).rgb;col=mix(col,h,smoothstep(1.,-1.,d));col+=vec3(1)*smoothstep(1.6,.4,abs(d))*step(uRad,uPx.x);}o=vec4(col,1);}`;
/* Draws the brightness ramp into a texture: one cell per character. */
const RAMP=' .:-=+*#%@';function atlas(g,t,cw,ch){const n=RAMP.length,c=document.createElement('canvas');c.width=cw*n;c.height=ch;const x=c.getContext('2d');x.fillStyle='#fff';x.font='700 '+ch*.82+'px "Martian Mono",monospace';x.textAlign='center';x.textBaseline='middle';[...RAMP].forEach((s,i)=>{x.save();x.translate(cw*(i+.5),ch*.52);x.scale(.86,1);x.fillText(s,0,0);x.restore()});g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c)}
const fall=$('.fall'),hole=$('#hole'),burst=$('.burst'),lines=[...document.querySelectorAll('h1>span')];let P=0;
lines.forEach(s=>s.innerHTML=[...s.textContent].map(c=>c===' '?' ':`<i>${c}</i>`).join(''));const chars=[...document.querySelectorAll('h1 i')];let rest=[];
const measure=()=>{chars.forEach(c=>{c.style.transform='';c.style.fontStretch=''});rest=chars.map(c=>{const b=c.getBoundingClientRect(),s=$('.stage').getBoundingClientRect();return[b.left+b.width/2,b.top-s.top+b.height/2]})};
const ptr={x:-1,y:-1,has:false,down:false,m:0,nx:0,ny:0};const at0=(x,y)=>{ptr.x=x;ptr.y=y;ptr.has=true};
addEventListener('pointermove',e=>{if(e.pointerType!=='touch')at0(e.clientX,e.clientY)},{passive:true});addEventListener('pointerdown',e=>{ptr.down=true;at0(e.clientX,e.clientY)},{passive:true});
for(const n of['pointerup','blur'])addEventListener(n,e=>{ptr.down=false});document.documentElement.addEventListener('pointerleave',()=>{ptr.has=ptr.down=false});
for(const n of['touchstart','touchmove'])addEventListener(n,e=>{ptr.down=true;at0(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});for(const n of['touchend','touchcancel'])addEventListener(n,()=>{ptr.has=ptr.down=false},{passive:true});
function mass(dt){const k=Math.min(1,dt*5);ptr.m=mix(ptr.m,ptr.has?(ptr.down?2.6:1):0,k);ptr.nx=mix(ptr.nx,ptr.has?ptr.x/innerWidth*2-1:0,k*.5);ptr.ny=mix(ptr.ny,ptr.has?ptr.y/innerHeight*2-1:0,k*.5)}
const centre=()=>{const w=innerWidth,h=hole.clientHeight,m=Math.min(h,w*1.25),nar=w<821,k=ease(clamp(P/.5));const o=[mix(nar?0:.36*Math.min(1,w/h/1.6),0,k),mix(nar?.27:.17,0,k)];return{o,x:w/2+o[0]*m,y:h/2-o[1]*m}};
let light=0,lightTo=0;
(function(){const g=glOf(hole);if(!g){$('#controls').hidden=true;return}
const A=g.prog(QUAD,SCENE),B=g.prog(QUAD,SHOW);g.bindVertexArray(g.createVertexArray());const ng=RAMP.length;
const tex=(fil)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[k,q]of[[g.TEXTURE_MIN_FILTER,fil],[g.TEXTURE_MAG_FILTER,fil],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,q);return t};
const mk=f=>({t:tex(f),f:g.createFramebuffer(),w:0,h:0}),lo=mk(g.NEAREST),hi=mk(g.LINEAR),gl=tex(g.LINEAR);
const size=(b,w,h)=>{if(b.w===w&&b.h===h)return;b.w=w;b.h=h;g.bindTexture(g.TEXTURE_2D,b.t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,b.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,b.t,0)};
let cw,ch,dpr,scale=innerWidth<821?.5:.75,slow=0,lx=0,ly=0,lr=0;
const setup=()=>{dpr=Math.min(devicePixelRatio||1,2);hole.width=Math.round(innerWidth*dpr);hole.height=Math.round(hole.clientHeight*dpr);const nar=innerWidth<821;cw=Math.round((nar?5:8)*dpr);ch=Math.round((nar?9:14)*dpr);
atlas(g,gl,cw,ch);g.canvasKey=innerWidth+'x'+hole.clientHeight+dpr};
document.fonts.load('700 16px "Martian Mono"').finally(()=>{g.canvasKey='';wake()});
const L=loop(hole,(t,dt)=>{if(g.canvasKey!==innerWidth+'x'+hole.clientHeight+Math.min(devicePixelRatio||1,2))setup();const W=hole.width,H=hole.height,c=centre();
light=paused?lightTo:mix(light,lightTo,Math.min(1,dt*5));lx=c.x;ly=c.y;lr=light<.004?0:Math.hypot(innerWidth,innerHeight)*1.1*light*light;
const draw=(b,sc)=>{g.bindFramebuffer(g.FRAMEBUFFER,b.f);g.viewport(0,0,b.w,b.h);if(sc){g.enable(g.SCISSOR_TEST);g.scissor(...sc)}g.useProgram(A.p);g.uniform2f(A.u.uRes,W,H);g.uniform2f(A.u.uCellPx,sc?W/b.w:cw,sc?H/b.h:ch);g.uniform2f(A.u.uOff,...c.o);g.uniform1f(A.u.uT,t+20);{const w=innerWidth,hh=hole.clientHeight,m=Math.min(hh,w*1.25);g.uniform3f(A.u.uM,(ptr.x-w/2)/m,(hh/2-ptr.y)/m,.0062*ptr.m);g.uniform2f(A.u.uView,ptr.nx,ptr.ny)}g.uniform1f(A.u.uD,mix(innerWidth<821?33:25,1.7,Math.pow(clamp(P/.8),.62)));g.uniform1f(A.u.uFade,1-clamp((P-.66)/.14));g.uniform1i(A.u.uN,sc?170:120);g.drawArrays(g.TRIANGLES,0,3);g.disable(g.SCISSOR_TEST)};
size(lo,Math.ceil(W/cw),Math.ceil(H/ch));draw(lo);const s=scale/Math.max(1,dpr*.8);size(hi,Math.round(W*s),Math.round(H*s));
if(lr>1){const q=s*dpr,x0=Math.max(0,Math.floor((lx-lr)*q)),y0=Math.max(0,Math.floor((hole.clientHeight-ly-lr)*q));draw(hi,[x0,y0,Math.min(hi.w-x0,Math.ceil(lr*2*q)+2),Math.min(hi.h-y0,Math.ceil(lr*2*q)+2)])}
g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);g.useProgram(B.p);[lo.t,hi.t,gl].forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x)});g.activeTexture(g.TEXTURE0);g.uniform1i(B.u.uLo,0);g.uniform1i(B.u.uHi,1);g.uniform1i(B.u.uGl,2);g.uniform2f(B.u.uPx,W,H);g.uniform2f(B.u.uCell,cw,ch);g.uniform2f(B.u.uGrid,lo.w,lo.h);g.uniform2f(B.u.uLens,lx*dpr,(hole.clientHeight-ly)*dpr);g.uniform1f(B.u.uRad,lr*dpr);g.uniform1f(B.u.uNg,ng);g.uniform1f(B.u.uInk,TH.ink?1:0);g.uniform1f(B.u.uSat,TH.calm?.62:1);g.uniform3f(B.u.uPaper,...rgb(TH.paper||TH.hole.bg));g.uniform1f(B.u.uShade,.8*(1-clamp(P/.3)));g.drawArrays(g.TRIANGLES,0,3);
if(!paused)letters();if(dt>.034)slow++;else slow=Math.max(0,slow-1);if(slow>25&&scale>.25){scale*=.7;slow=0}if(paused&&Math.abs(light-lightTo)>.01)L.dirty=true});
})();
// Pull towards the pointer: softened inverse-square, with a tidal stretch along the line of force and a push towards the viewer.
function tug(x,y,k=1){if(TH.calm)k*=.3;if(paused||ptr.m<.01)return'';const dx=ptr.x-x,dy=ptr.y-y,d2=dx*dx+dy*dy,R=innerWidth<821?80:150,f=ptr.m*k*R*R/(d2+R*R);if(f<.02)return'';const d=Math.sqrt(d2)+1,g=Math.min(d*.45,(innerWidth<821?16:46)*f),a=Math.atan2(dy,dx),s=1+Math.min(.75,.26*f);return`translate(${(dx/d*g).toFixed(1)}px,${(dy/d*g).toFixed(1)}px) rotate(${a.toFixed(3)}rad) scale(${s.toFixed(3)},${(1/Math.sqrt(s)).toFixed(3)}) rotate(${(-a).toFixed(3)}rad) scale(${(1+.1*Math.min(f,2)).toFixed(3)})`}
const pulled=[];function splitText(e){e.setAttribute('aria-label',e.textContent);e.innerHTML=e.textContent.split(' ').map(w=>`<span class="gw" aria-hidden="true">${[...w].map(q=>`<span class="gl">${q}</span>`).join('')}</span>`).join(' ')}
function track(box,els,k){const o={box,els:[...els],k,on:false,pos:null};pulled.push(o);new IntersectionObserver(e=>{o.on=e[e.length-1].isIntersecting;o.pos=null}).observe(box)}
function pullAll(){for(const o of pulled){if(!o.on)continue;const b=o.box.getBoundingClientRect();if(!o.pos||o.w!==b.width||o.h!==b.height){o.els.forEach(e=>e.style.transform='');o.w=b.width;o.h=b.height;o.pos=o.els.map(e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2-b.left,r.top+r.height/2-b.top]})}
o.els.forEach((e,i)=>{const t=tug(b.left+o.pos[i][0],b.top+o.pos[i][1],o.k);if(t!==e._t)e.style.transform=e._t=t})}
for(const im of shots){const b=im.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight||b.right<0||b.left>innerWidth)continue;const x=clamp((ptr.x-b.left)/b.width,-.5,1.5)-.5,y=clamp((ptr.y-b.top)/b.height,-.5,1.5)-.5,m=Math.min(1,ptr.m);im.style.transform=`rotateY(${(x*9*m).toFixed(2)}deg) rotateX(${(-y*9*m).toFixed(2)}deg)`}}
const shots=[...document.querySelectorAll('.frame img,.orange figure img')];document.querySelectorAll('h2').forEach(e=>{splitText(e);track(e,e.querySelectorAll('.gl'),1)});document.querySelectorAll('.eg').forEach(splitText);document.fonts.ready.then(()=>pulled.forEach(o=>o.pos=null));
// The headline falls in: letters nearest the hole go first, stretched along the pull.
function letters(){const c=centre(),R=Math.hypot(innerWidth,innerHeight);chars.forEach((e,i)=>{const[x,y]=rest[i]||[0,0],dx=c.x-x,dy=c.y-y,d=Math.hypot(dx,dy),q=clamp((P-.03-.22*d/R)/.3),k=q*q;
const u=tug(x,y,.9);if(q>0){const a=Math.atan2(dy,dx),s=1+3*q*(1-q)*1.6,z=1-k*.97;e.style.transform=`translate(${dx*k}px,${dy*k}px) rotate(${a}rad) scale(${s*z},${z/Math.sqrt(s)}) rotate(${-a}rad)`;e.style.opacity=q>=1?0:1}else{e.style.transform=u;e.style.opacity=1}});
const f=clamp(1-P/.1);$('#intro').style.opacity=f;$('#controls').style.opacity=f;$('#controls').style.visibility=f?'visible':'hidden';
const b=ease(clamp((P-.84)/.15));burst.style.transform=`scale(${b*R/9})`}
function onScroll(){P=still?0:clamp(scrollY/Math.max(1,fall.offsetHeight-innerHeight));letters();loops[0]&&(loops[0].dirty=true)}
addEventListener('scroll',onScroll,{passive:true});const relay=()=>{const p=P;P=0;measure();P=p;onScroll()};addEventListener('resize',relay);document.fonts.ready.then(relay);relay();
$('#light').onclick=e=>{lightTo=1-lightTo;e.target.textContent=lightTo?'Show ASCII view':'Show realistic view';root.classList.toggle('real',!!lightTo);nav();e.target.setAttribute('aria-pressed',!!lightTo);wake()};
$('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Play motion':'Pause motion';e.target.setAttribute('aria-pressed',paused);if(paused){pulled.forEach(o=>o.els.forEach(x=>x.style.transform=x._t=''));shots.forEach(x=>x.style.transform='')}letters();wake()};if(still)$('#pause').textContent='Play motion';

/* The editable law. Terms, weights, threshold and samples come from a real UIL fit. */
(function(){const L=LAW,w=L.terms.map(()=>1),box=$('#terms'),fmt=c=>{const a=Math.abs(c);return(c<0?'−':'+')+(a>=10?a.toFixed(1):a>=1?a.toFixed(2):a>=.01?a.toFixed(3):a.toFixed(4))};
box.innerHTML=L.terms.map((t,i)=>`<div class="term"><output for="w${i}"></output><label for="w${i}">${t.n}</label><input id="w${i}" type="range" min="0" max="200" value="100"></div>`).join('')+`<div class="term fix"><output>${fmt(L.b)}</output><span>fixed offset</span></div>`;
const rows=[...box.querySelectorAll('.term:not(.fix)')],cases=$('#cases');cases.innerHTML=L.y.map(()=>'<i></i>').join('');const cut=Math.log(L.t/(1-L.t));
function run(){let ok=0;const m=[];L.X.forEach((x,i)=>{let z=L.b;L.terms.forEach((t,j)=>z+=t.c*w[j]*x[j]);const p=z>=cut?1:0,g=p===L.y[i];ok+=g;const c=cases.children[i];c.textContent=p?'#':'.';c.className=g?'':'bad'});
rows.forEach((r,j)=>{r.classList.toggle('off',!w[j]);r.querySelector('output').textContent=w[j]?fmt(L.terms[j].c*w[j]):'gone';r.querySelector('input').style.setProperty('--v',w[j]*50+'%');r.querySelector('input').setAttribute('aria-valuetext',Math.round(w[j]*100)+'% of UIL’s weight')});$('#score').innerHTML=`<b>${ok}</b> of ${L.y.length} correct`;return ok}
rows.forEach((r,j)=>r.querySelector('input').oninput=e=>{w[j]=e.target.value/100;run()});$('#reset').onclick=()=>{w.fill(1);rows.forEach(r=>r.querySelector('input').value=100);run()};run();track(cases,cases.children,.45)})();

/* Galaxy. Test stars orbit in a flat-rotation halo while a companion mass (the pointer) pulls tides out of the disc. */
(function(){const c=$('#galaxy'),g=glOf(c);if(!g)return;const N=innerWidth<821?7000:16000,s=new Float32Array(N*3),v=new Float32Array(N*3),buf=new Float32Array(N*4),V2=1,rc=.12;
const born=i=>{const r=.07+1.1*Math.pow(Math.random(),.75),a=Math.random()*6.2832,q=Math.sqrt(V2*r*r/(r*r+rc*rc)),j=()=>(Math.random()+Math.random()-1)*.07;s[i*3]=r*Math.cos(a);s[i*3+1]=(Math.random()+Math.random()-1)*.035;s[i*3+2]=r*Math.sin(a);v[i*3]=-q*Math.sin(a)+j();v[i*3+1]=0;v[i*3+2]=q*Math.cos(a)+j()};for(let i=0;i<N;i++)born(i);
const m={x:1.25,z:0,g:.16},hit={on:false,x:0,z:0};let yaw=.5;
function step(dt,t){m.g=mix(m.g,hit.on&&ptr.down?.5:.17,Math.min(1,dt*5));const tx=hit.on?hit.x:1.25*Math.cos(t*.62),tz=hit.on?hit.z:1.25*Math.sin(t*.62);m.x=mix(m.x,tx,Math.min(1,dt*6));m.z=mix(m.z,tz,Math.min(1,dt*6));
for(let i=0;i<N*3;i+=3){const x=s[i],y=s[i+1],z=s[i+2],r2=x*x+z*z+y*y*6,k=-V2/(r2+rc*rc),dx=m.x-x,dz=m.z-z,q=dx*dx+dz*dz+y*y+.02,f=m.g/(q*Math.sqrt(q));v[i]+=(k*x+f*dx)*dt;v[i+1]+=(k*y*6-f*y)*dt;v[i+2]+=(k*z+f*dz)*dt;s[i]=x+v[i]*dt;s[i+1]=y+v[i+1]*dt;s[i+2]=z+v[i+2]*dt;if(r2>9||Math.random()<.0004)born(i/3)}}
const A=g.prog(`in vec4 a;uniform vec2 uA;uniform float uY;out vec3 c;void main(){float C=cos(uY),S=sin(uY);vec3 p=vec3(C*a.x-S*a.z,a.y,S*a.x+C*a.z);float t=1.02;p=vec3(p.x,cos(t)*p.y+sin(t)*p.z,cos(t)*p.z-sin(t)*p.y);float w=3.1+p.z;gl_Position=vec4((p.xy*2.35+vec2(uA.y,-.28)*w*.5)*vec2(uA.x,1),0,w);gl_PointSize=3.;float r=length(a.xz);c=mix(mix(vec3(1.,.42,.12),vec3(1.,.9,.8),smoothstep(.0,.35,r)),vec3(.35,.5,1.),smoothstep(.4,1.15,r))*(.75+.7*a.w);}`,`in vec3 c;uniform float uP;out vec4 o;void main(){float d=length(gl_PointCoord-.5);o=vec4(c*uP*max(0.,1.-d*1.7),1);}`),Z=g.prog(QUAD,SHOW);
const b=g.createBuffer();g.bindVertexArray(g.createVertexArray());g.bindBuffer(g.ARRAY_BUFFER,b);const l=g.getAttribLocation(A.p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,4,g.FLOAT,false,0,0);g.blendFunc(g.ONE,g.ONE);const flat=g.createVertexArray(),va=g.getParameter(g.VERTEX_ARRAY_BINDING),mt=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const[k,q]of[[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,q);return t},cells=mt(),glyph=mt(),fb=g.createFramebuffer();let cw=9,ch=15,gw=1,gh=1,fresh=true;document.fonts.load('700 16px "Martian Mono"').finally(()=>{fresh=true;wake()});
const asp=()=>Math.min(1,c.clientHeight/c.clientWidth*1),shift=()=>innerWidth<821?0:.5;
const aim=e=>{const r=c.getBoundingClientRect(),A0=asp(),nx=((e.clientX-r.left)/r.width*2-1)/A0,ny=1-(e.clientY-r.top)/r.height*2;/* invert the projection onto the disc plane */const T=1.02,S=Math.sin(T),C=Math.cos(T);const Y=ny+.14,z=Y*3.1/(2.35*S-Y*C),w=3.1+C*z,x=(nx-shift()*.5)*w/2.35,cy=Math.cos(yaw),sy=Math.sin(yaw);hit.on=true;hit.x=cy*x+sy*z;hit.z=-sy*x+cy*z;const R=Math.hypot(hit.x,hit.z);if(R>1.9){hit.x*=1.9/R;hit.z*=1.9/R}};c.addEventListener('pointermove',aim);c.addEventListener('pointerleave',()=>hit.on=false);for(const n of['touchstart','touchmove'])c.addEventListener(n,e=>aim(e.touches[0]),{passive:true});c.addEventListener('touchend',()=>hit.on=false,{passive:true});
for(let i=0;i<(innerWidth<821?90:140);i++)step(.03,i*.03);
loop(c,(t,dt)=>{const d=Math.min(devicePixelRatio||1,2),W=Math.round(c.clientWidth*d),H=Math.round(c.clientHeight*d);if(fresh||c.width!==W||c.height!==H){fresh=false;c.width=W;c.height=H;const n=innerWidth<821;cw=Math.round((n?6:8)*d);ch=Math.round((n?11:14)*d);gw=Math.ceil(W/cw);gh=Math.ceil(H/ch);atlas(g,glyph,cw,ch);g.bindTexture(g.TEXTURE_2D,cells);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,gw,gh,0,g.RGBA,g.UNSIGNED_BYTE,null);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,cells,0)}if(dt){step(Math.min(dt,.033)*.55,4.2+t*.55);yaw+=dt*.03}
for(let i=0,j=0;i<N;i++){const k=i*3;buf[j++]=s[k];buf[j++]=s[k+1];buf[j++]=s[k+2];buf[j++]=(i%97)/97}g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,gw,gh);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.bindVertexArray(va);g.useProgram(A.p);g.uniform2f(A.u.uA,asp(),shift());g.uniform1f(A.u.uY,yaw);g.uniform1f(A.u.uP,.07);g.bufferData(g.ARRAY_BUFFER,buf,g.DYNAMIC_DRAW);g.drawArrays(g.POINTS,0,N);
g.disable(g.BLEND);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);g.bindVertexArray(flat);g.useProgram(Z.p);[cells,cells,glyph].forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,x)});g.activeTexture(g.TEXTURE0);const u=Z.u;g.uniform1i(u.uLo,0);g.uniform1i(u.uHi,1);g.uniform1i(u.uGl,2);g.uniform2f(u.uPx,W,H);g.uniform2f(u.uCell,cw,ch);g.uniform2f(u.uGrid,gw,gh);g.uniform2f(u.uLens,0,0);g.uniform1f(u.uRad,0);g.uniform1f(u.uNg,RAMP.length);g.uniform1f(u.uShade,0);g.uniform1f(u.uInk,TH.ink?1:0);g.uniform1f(u.uSat,TH.calm?.62:1);g.uniform3f(u.uPaper,...rgb(TH.sky.bg));g.drawArrays(g.TRIANGLES,0,3)})})();

/* Water. A height field obeying the 2D wave equation, drawn as rows of text. */
(function(){const c=$('#water'),x=c.getContext('2d'),R=" .,:-~=+*#";let w=0,h=0,a,b,cw=11,rh=19,dp=1,drop=0,px=-1,py=-1;
const poke=(X,Y,f,r=2)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const u=Math.round(X)+i,q=Math.round(Y)+j;if(u>0&&q>0&&u<w-1&&q<h-1)a[q*w+u]+=f*Math.exp(-(i*i+j*j)/r)}};
const size=()=>{dp=Math.min(devicePixelRatio||1,2);c.width=c.clientWidth*dp;c.height=c.clientHeight*dp;x.setTransform(dp,0,0,dp,0,0);x.font='700 15px "Martian Mono",monospace';x.textBaseline='top';cw=x.measureText('#').width;w=Math.ceil(c.clientWidth/cw)+1;h=Math.ceil(c.clientHeight/rh)+1;a=new Float32Array(w*h);b=new Float32Array(w*h);poke(w*.68,h*.72,7,3);poke(w*.25,h*.85,6,3);for(let i=0;i<22;i++)step();const B=c.getBoundingClientRect();safe=[...document.querySelectorAll('.water h2,.water p')].map(e=>{const r=e.getBoundingClientRect();return[r.left-B.left-14,r.top-B.top-8,r.right-B.left+14,r.bottom-B.top+8]});safe.push([0,0,c.clientWidth,58]);const n=innerWidth<821?46:Math.min(150,innerWidth/11|0);rain=Array.from({length:n},(_,i)=>fresh({z:[.6,1,1.65][i*7%10<5?0:i*7%10<8?1:2]},true)).sort((p,q)=>p.z-q.z)};
const GLY='01{}[]<>/\\|=+*#%$&@ABCDEFGHJKLMNPQRSTUVXYZ0123456789',pick=()=>GLY[Math.random()*GLY.length|0];let rain=[],safe=[],lag=0;
const fresh=(d,any)=>{const z=d.z;d.x=Math.random()*c.clientWidth;d.y=any?Math.random()*c.clientHeight*.7:-40-Math.random()*300;d.v=(120+Math.random()*90)*z;d.end=c.clientHeight*(.5+.44*clamp((z-.55)/1.2)+Math.random()*.05);d.s=Array.from({length:9+Math.random()*15|0},pick);return d};
const step=()=>{for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;b[k]=(2*a[k]-b[k]+.16*(a[k-1]+a[k+1]-2*a[k])+.3*(a[k-w]+a[k+w]-2*a[k]))*.984}[a,b]=[b,a]};
const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/cw,(e.clientY-r.top)/rh]};
$('#contact').addEventListener('pointermove',e=>{const[X,Y]=at(e);if(a&&Math.hypot(X-px,Y-py)>1){poke(X,Y,.8);px=X;py=Y}});$('#contact').addEventListener('pointerdown',e=>{if(a)poke(...at(e),7,3)});
let key='';document.fonts.load('700 15px "Martian Mono"').finally(()=>{key='';wake()});
loop(c,(t,dt)=>{const k=c.clientWidth+'x'+c.clientHeight;if(k!==key){key=k;size()}if(dt){step();step();if((drop-=dt)<0){drop=1.7;poke(w*Math.random(),h*(.55+.45*Math.random()),5,3)}}
x.clearRect(0,0,c.clientWidth,c.clientHeight);for(let j=0;j<h;j++){const y=j/h,d=ease(clamp((y-.42)/.3));let lo='',hi='';for(let i=0;i<w;i++){const n=a[j*w+i],sw=.16*Math.sin(i*.13+j*.55+t*1.1)+.13*Math.sin(i*.07-j*.8+t*.8);const q=clamp((n*.55+sw+.3)*mix(.25,1.1,d)*.95),r=Math.min(9,Math.floor(q*10));if(q>.52){hi+=R[r];lo+=' '}else{lo+=R[r];hi+=' '}}
x.globalAlpha=mix(.25,.85,d)*(TH.calm?.7:1);x.fillStyle=TH.water.ac;x.fillText(lo,0,j*rh);x.globalAlpha=mix(.3,1,d)*(TH.calm?.8:1);x.fillStyle=TH.water.fg;x.fillText(hi,0,j*rh)}
/* Letters fall at three depths, bend towards the pointer, and splash where they land. */
const B=c.getBoundingClientRect(),mx=ptr.x-B.left,my=ptr.y-B.top,M=paused?0:ptr.m;x.textAlign='center';let f=0;if(dt>.03)lag++;else lag=Math.max(0,lag-1);if(lag>20&&rain.length>24){rain=rain.filter((_,i)=>i%3);lag=0}for(const o of(TH.calm?rain.filter((_,i)=>i%2):rain)){if(dt){const sl=TH.calm?.55:1;o.y+=o.v*dt*sl;o.v+=150*o.z*dt*sl;if(M>.05){const X=mx-o.x,Y=my-o.y,q=X*X+Y*Y+9000;o.x+=X*M*26000*o.z/q*dt;o.v+=Y*M*42000/q*dt;if(o.v<50)o.v=50}if(Math.random()<.25)o.s[Math.random()*o.s.length|0]=pick()}
const S=14*o.z;if(f!==S){f=S;x.font=`700 ${S}px "Martian Mono",monospace`}const gap=S*1.12*(1+Math.min(.9,o.v/900));
for(let i=0;i<o.s.length;i++){let X=o.x,Y=o.y-i*gap,k=1;if(Y<-20||Y>o.end)continue;if(M>.05){const u=mx-X,v=my-Y,q=u*u+v*v,w=M*12000/(q+12000);X+=u*w*.32;Y+=v*w*.32;k=1+.5*w}
let al=(1-i/o.s.length)*[.75,1,1][o.z<.8?0:o.z<1.3?1:2];for(const r of safe)if(X>r[0]&&X<r[2]&&Y>r[1]&&Y<r[3]){al*=.16;break}x.globalAlpha=al*(TH.calm?.55:1);x.fillStyle=i<2?TH.water.fg:TH.water.ac;if(k>1.06){x.save();x.translate(X,Y);x.scale(k*.9,k*1.25);x.fillText(o.s[i],0,0);x.restore()}else x.fillText(o.s[i],X,Y)}
if(o.y>o.end&&!o.hit){o.hit=1;poke(o.x/cw,o.end/rh,1.15*o.z,2)}if(o.y-o.s.length*gap>o.end){o.hit=0;fresh(o)}}
x.globalAlpha=1;x.textAlign='left';x.font='700 15px "Martian Mono",monospace';
if(dt&&M>.05&&my>0){poke(mx/cw,my/rh,(ptr.down?.3:.09)*M,3)}})})();

/* Menu colour follows the section under it. */
function nav(){const n=$('nav'),S=[...document.querySelectorAll('.stage,main>section,footer')];let e=S[0];for(const q of S)if(q.getBoundingClientRect().top<=30)e=q;const open=e===S[0]||e.id==='contact'||(e.id==='reijan'&&$('.sky').getBoundingClientRect().bottom>170);if(e===S[0]&&P>.955&&!still)e=$('#uil');const k=getComputedStyle(e);n.style.color=k.color;n.style.background=open?'':k.backgroundColor}
addEventListener('scroll',nav,{passive:true});nav();
/* Look and mode, remembered between visits. */
(function(){const B=[...document.querySelectorAll('#view button')],show=()=>{B.forEach(b=>b.setAttribute('aria-pressed',root.dataset[b.dataset.k]===b.dataset.v));document.querySelector('meta[name=theme-color]').content=getComputedStyle($('.stage')).getPropertyValue('--bg').trim();TH.paper=null;readTheme();if(root.classList.contains('real')){root.classList.remove('real');readTheme();TH.paper=TH.hole.bg;root.classList.add('real')}pulled.forEach(o=>o.pos=null);relay();nav();wake()};
B.forEach(b=>b.onclick=()=>{root.dataset[b.dataset.k]=b.dataset.v;try{localStorage.view=JSON.stringify({look:root.dataset.look,mode:root.dataset.mode})}catch(e){}show()});show()})();
if(matchMedia('(pointer:coarse)').matches)$('#hint').textContent='Your touch has gravity. Hold for more.';

/* Optional sound: a low hum that deepens on the way in. */
(function(){let A,G,o=[],on=false;$('#sound').onclick=e=>{if(!A){A=new AudioContext();G=A.createGain();G.gain.value=0;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=190;f.connect(G);G.connect(A.destination);for(const d of[1,1.503,2.01]){const q=A.createOscillator();q.type='sawtooth';q._d=d;q.frequency.value=55*d;q.connect(f);q.start();o.push(q)}}
on=!on;A.resume();G.gain.setTargetAtTime(on?.09:0,A.currentTime,.4);e.target.textContent=on?'Turn off sound':'Turn on sound';e.target.setAttribute('aria-pressed',on)};
addEventListener('scroll',()=>{if(on)for(const q of o)q.frequency.setTargetAtTime((55-27*P)*q._d,A.currentTime,.2)},{passive:true});document.addEventListener('visibilitychange',()=>{if(A)G.gain.setTargetAtTime(on&&!document.hidden?.09:0,A.currentTime,.2)})})();

/* How UIL works: runs flow round the eight parts, drawn as characters on a tilted ring. The model sits in the middle. */
(function(){const box=$('#ring'),c=box.querySelector('canvas'),x=c.getContext('2d'),B=[...box.querySelectorAll('button')],part=$('#part'),G='01{}[]<>=+*#%$&@';let sel=0,auto=true,next=3.2;
const N=innerWidth<821?420:900,q=Array.from({length:N},(_,i)=>({a:Math.random()*6.2832,r:(Math.random()+Math.random()+Math.random()-1.5)*.1,y:(Math.random()+Math.random()-1),v:.16+Math.random()*.16,g:G[Math.random()*G.length|0]}));
const pick=(i,user)=>{sel=i;if(user)auto=false;B.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));part.innerHTML='<strong>'+B[i].textContent+'</strong> '+B[i].dataset.d;wake()};B.forEach((b,i)=>b.onclick=()=>pick(i,true));
loop(box,(t,dt)=>{const W=box.clientWidth,H=box.clientHeight,d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);
if(auto&&dt&&(next-=dt)<0){next=3.2;pick((sel+1)%B.length)}
const nar=W<700,rx=nar?W*.36:W*.39,ry=nar?H*.42:H*.39,b=c.getBoundingClientRect(),mx=ptr.x-b.left,my=ptr.y-b.top,M=paused?0:ptr.m,R2=nar?4500:15000,sa=-Math.PI/2+sel*Math.PI/4;
x.fillStyle=TH.uil.ac;x.textAlign='center';x.textBaseline='middle';
for(const o of q){if(dt)o.a+=o.v*dt;const z=Math.sin(o.a+.6)*.5+.5+o.y*.18;let X=W/2+Math.cos(o.a)*rx*(1+o.r),Y=H/2+Math.sin(o.a)*ry*(1+o.r)+o.y*10;let k=.62+.75*z;if(M>.02){const u=mx-X,v=my-Y,w=M*R2/(u*u+v*v+R2)*.36;X+=u*w;Y+=v*w;k*=1+w}
const near=Math.cos(o.a-sa);x.globalAlpha=clamp(.25+.6*z+(near>.93?.4:0));x.font='700 '+Math.round((nar?11:14)*k)+'px "Martian Mono",monospace';x.fillText(o.g,X,Y)}x.globalAlpha=1;
B.forEach((e,i)=>{const a=-Math.PI/2+i*Math.PI/4;let X=W/2+Math.cos(a)*rx,Y=H/2+Math.sin(a)*ry;const w=e.offsetWidth,hh=e.offsetHeight;X=clamp(X,w/2+4,W-w/2-4);let g='';if(M>.02){const u=mx-X,v=my-Y,p=M*R2/(u*u+v*v+R2)*.05;X+=u*p;Y+=v*p}e.style.transform='translate('+(X-w/2).toFixed(1)+'px,'+(Y-hh/2).toFixed(1)+'px)'})})})();

/* Reijan screen picker. */
(function(){const t=$('#tour'),b=[...t.querySelectorAll('button')],im=t.querySelector('img'),cap=t.querySelector('figcaption');b.forEach(e=>e.onclick=()=>{b.forEach(x=>x.setAttribute('aria-pressed',x===e));im.style.opacity=0;const n=new Image();n.onload=n.onerror=()=>{im.src=n.src;im.alt='Reijan, '+e.textContent;im.style.opacity=1};n.src='img/'+e.dataset.f+'.jpg';cap.textContent=e.dataset.t;im.addEventListener('load',()=>develop(im),{once:true});e.scrollIntoView({block:'nearest',inline:'center',behavior:still?'auto':'smooth'})})})();
/* Opening a panel changes the page height, so remeasure the letters. */
document.querySelectorAll('details').forEach(e=>e.addEventListener('toggle',()=>pulled.forEach(o=>o.pos=null)));
/* Star field in depth. The view steers towards the pointer; holding speeds it up. */
(function(){const c=$('#warp'),x=c.getContext('2d'),G='.:+*01#%@<>',n=innerWidth<821?240:620,q=Array.from({length:n},()=>({x:Math.random()*2-1,y:Math.random()*2-1,z:Math.random(),g:G[Math.random()*G.length|0]}));let vx=0,vy=0;
loop(c,(t,dt)=>{const W=c.clientWidth,H=c.clientHeight,d=Math.min(devicePixelRatio||1,1.5);if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}x.setTransform(d,0,0,d,0,0);const top=Math.max(0,-c.getBoundingClientRect().top),vh=Math.min(innerHeight,H);x.clearRect(0,Math.max(0,top-80),W,vh+160);
vx=mix(vx,ptr.nx*.32,.06);vy=mix(vy,ptr.ny*.32,.06);const cx=W*(.5+vx),cy=top+vh*(.5+vy),sp=(TH.calm?.035:.07)+.13*Math.max(0,ptr.m-1);x.textAlign='center';x.textBaseline='middle';let f=0;q.sort((a,b)=>b.z-a.z);
for(const o of q){if(dt){o.z-=dt*sp;if(o.z<.03){o.z=1;o.x=Math.random()*2-1;o.y=Math.random()*2-1}}const k=.42/o.z,X=cx+o.x*W*k,Y=cy+o.y*vh*k;if(X<-30||X>W+30||Y<top-30||Y>top+vh+30)continue;const S=Math.round(Math.min(40,5+2.1/o.z));if(S!==f){f=S;x.font='700 '+S+'px "Martian Mono",monospace'}
x.globalAlpha=clamp(1.15-o.z)*(TH.calm?.45:.75);x.fillStyle=o.z<.3?TH.warp.fg:TH.warp.ac;const a=Math.atan2(Y-cy,X-cx),st=1+Math.min(1.6,sp*.55/o.z);x.save();x.translate(X,Y);x.rotate(a);x.scale(st,1);x.rotate(-a);x.fillText(o.g,0,0);x.restore()}x.globalAlpha=1})})();

/* Sections dissolve into each other through characters. */
document.querySelectorAll('main>section').forEach((sec,i,all)=>{if(!i)return;const c=document.createElement('canvas'),x=c.getContext('2d'),prev=all[i-1];c.className='edge';c.setAttribute('aria-hidden','true');sec.prepend(c);let old=-1;
loop(c,t=>{const f=Math.floor(t*7);if(f===old&&!c._k)return;old=f;const W=c.clientWidth,H=c.clientHeight,d=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(W*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}x.setTransform(d,0,0,d,0,0);x.fillStyle=getComputedStyle(prev).backgroundColor;x.fillRect(0,0,W,H);x.fillStyle=getComputedStyle(sec).backgroundColor;x.font='700 15px "Martian Mono",monospace';x.textBaseline='top';const cw=x.measureText('#').width,n=Math.ceil(W/cw)+1,rows=Math.round(H/14);
for(let j=0;j<rows;j++){let l='';for(let k=0;k<n;k++){const q=(j+1)/rows+.2*Math.sin(k*.21+j*.7+f*.11)+.16*Math.sin(k*.083-f*.07);l+=RAMP[Math.round(clamp(q)*9)]}x.fillText(l,0,j*14)}x.fillRect(0,H-3,W,3)})});
/* Pictures arrive as characters, then resolve. */
function develop(im){if(paused||!im.naturalWidth||im._busy)return;const W=im.offsetWidth,H=im.offsetHeight;if(!W||!H)return;im.parentElement.style.position='relative';const c=document.createElement('canvas'),x=c.getContext('2d'),d=Math.min(devicePixelRatio||1,1.5),cw=W<420?7:10,ch=W<420?12:17,n=Math.ceil(W/cw),m=Math.ceil(H/ch),k=document.createElement('canvas');k.width=n;k.height=m;const y=k.getContext('2d',{willReadFrequently:true});let D;try{y.drawImage(im,0,0,n,m);D=y.getImageData(0,0,n,m).data}catch(e){return}
im._busy=true;c.className='dev';c.style.cssText='left:'+im.offsetLeft+'px;top:'+im.offsetTop+'px;width:'+W+'px;height:'+H+'px;border-radius:'+getComputedStyle(im).borderRadius;c.width=W*d;c.height=H*d;x.scale(d,d);x.font='700 '+ch*.8+'px "Martian Mono",monospace';x.textBaseline='top';x.fillStyle='#0b0c10';x.fillRect(0,0,W,H);const on=[];
for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=(j*n+i)*4,l=Math.max(D[q],D[q+1],D[q+2])/255,v=Math.min(1,l*1.25+.1);x.fillStyle='rgb('+[0,1,2].map(z=>Math.min(255,D[q+z]*1.25+22|0))+')';x.fillText(RAMP[Math.round(v*9)],i*cw,j*ch);on.push([i,j,.35+.45*(j/m)+.3*Math.random()])}
on.sort((a,b)=>a[2]-b[2]);im.parentElement.style.position='relative';im.parentElement.append(c);im.classList.remove('wait');let p=0,t0=performance.now();(function go(now){const t=(now-t0)/1300;while(p<on.length&&on[p][2]<t){x.clearRect(on[p][0]*cw,on[p][1]*ch,cw+.5,ch+.5);p++}if(p<on.length&&!paused&&c.isConnected)requestAnimationFrame(go);else{c.remove();im._busy=false}})(t0)}
/* Headings decode, text settles in. Each happens once, and not at all when motion is off. */
if(!still){const CH='01{}[]<>/|=+*#%$&@';const decode=h=>{h.classList.remove('rv');const L=[...h.querySelectorAll('.gl')],T=L.map(e=>e.textContent),step=Math.min(38,900/L.length);if(paused)return;L.forEach(e=>e.style.width=e.getBoundingClientRect().width+'px');const t0=performance.now();let lastF=-1;(function go(now){const t=now-t0,f=Math.floor(t/55);if(f!==lastF){lastF=f;L.forEach((e,i)=>{const k=t-180-i*step;const v=k>0||paused?T[i]:k>-420?CH[Math.random()*CH.length|0]:'';if(e.textContent!==v)e.textContent=v})}if(t<220+L.length*step&&!paused)requestAnimationFrame(go);else L.forEach((e,i)=>{e.textContent=T[i];e.style.width=''})})(t0)};
const settle=(e,i)=>{e.classList.remove('rv');if(paused)return;const lead=e.classList.contains('lead');e.animate(lead?[{clipPath:'inset(-10% 100% -10% 0)',opacity:.2},{clipPath:'inset(-10% -2% -10% 0)',opacity:1}]:[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:lead?900:620,delay:Math.min(i,6)*75,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'})};
const io=new IntersectionObserver(E=>{let i=0;for(const e of E)if(e.isIntersecting){const q=e.target;io.unobserve(q);if(q.matches('h2,.eg'))decode(q);else if(q.tagName==='IMG'){const f=()=>{q.classList.remove('wait');develop(q)};q.complete&&q.naturalWidth?f():(q.addEventListener('load',f,{once:true}),q.addEventListener('error',()=>q.classList.remove('wait'),{once:true}))}else settle(q,i++)}},{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('h2,.eg,.lead,.caps>div,.steps li,.brief>div,.ledger h3,.ledger dl>div,.note,.links,.all,.acc>details,.pair li,.pair p,.pair h3,.vision-card,.rm-step,.tabs').forEach(e=>{e.classList.add('rv');io.observe(e)});document.querySelectorAll('main figure img').forEach(e=>{e.classList.add('wait');io.observe(e)})}

/* Pictures on the first pass. The first time a visitor scrolls down to the ECIS screens or the Reijan tour,
   the block holds still and scrolling steps through every picture. Once they reach the last one, the block
   lets go for the rest of the visit: the ECIS strip scrolls sideways as normal and the Reijan tabs work as before.
   Paste this at the end of site.js. It needs nothing else from site.js and does nothing when motion is reduced. */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,cl=x=>Math.min(1,Math.max(0,x)),root=document.documentElement;
  const NAV=64;        // keep held blocks below the fixed menu
  const ONCE='session'; // 'session': once per visit. 'always': once ever on this device. 'every': every visit.
  const store=ONCE==='always'?localStorage:sessionStorage;
  const seen=k=>{if(ONCE==='every')return false;try{return store.getItem('seen:'+k)==='1'}catch(e){return false}};
  const mark=k=>{try{store.setItem('seen:'+k,'1')}catch(e){}};

  /* Scroll the page without the smooth scrolling that html{scroll-behavior:smooth} would add. */
  const jump=y=>{const b=root.style.scrollBehavior;root.style.scrollBehavior='auto';scrollTo(0,y);root.style.scrollBehavior=b};

  /* A menu link scrolls smoothly past held blocks. Don't hold or let go during that glide, or it would stop short. */
  let gliding=false,idle=0;const settle=()=>{clearTimeout(idle);idle=setTimeout(()=>{gliding=false},180)};
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(a){gliding=true;settle()}},true);
  addEventListener('hashchange',()=>{gliding=true;settle()});addEventListener('scroll',()=>{if(gliding)settle()},{passive:true});

  /* Holds `el` in place while the page scrolls `distance()` pixels, reporting progress 0..1 to onP.
     When progress reaches 1 with the block on screen, it calls onDone and unpins without moving what you see. */
  function hold(el,key,distance,onP,onDone){
    const pin=document.createElement('div'),box=document.createElement('div');pin.className='pin on';box.className='pin-box';
    el.parentNode.insertBefore(pin,el);box.append(el);pin.append(box);
    let extra=0,applied=0,top=NAV,done=false,lastW=-1,raf=0;
    const size=force=>{if(done||(!force&&innerWidth===lastW))return;lastW=innerWidth;const h=box.offsetHeight;if(!h)return;
      extra=Math.max(0,distance());if(extra<8)return finish();top=Math.max(NAV,(innerHeight-h)/2);box.style.top=top+'px';pin.style.height=(h+extra)+'px';applied=extra;drive()};
    const drive=()=>{raf=0;if(done||!extra||gliding)return;const r=pin.getBoundingClientRect();if(r.bottom<=0&&r.top<0)return; // jumped past with the menu: wait for a real pass
      const p=cl((top-r.top)/extra);onP(p);if(p>=1&&r.bottom>0)finish()};
    const finish=()=>{if(done)return;done=true;mark(key);const shift=applied&&pin.getBoundingClientRect().top<top?applied:0;
      pin.classList.remove('on');pin.style.height='';box.style.top='';if(shift)jump(scrollY-shift);removeEventListener('scroll',tick);removeEventListener('resize',onResize);onDone&&onDone()};
    const tick=()=>{if(!raf)raf=requestAnimationFrame(drive)},onResize=()=>size(false);
    addEventListener('scroll',tick,{passive:true});addEventListener('resize',onResize);
    const d=el.closest('details');if(d)d.addEventListener('toggle',()=>d.open&&size(true));
    addEventListener('load',()=>size(true));if(document.fonts)document.fonts.ready.then(()=>size(true));size(true);
  }

  /* ECIS: a thin rail in place of the browser scrollbar, mouse dragging, and the first-pass slide. */
  const strip=document.querySelector('.phones');
  if(strip){
    const rail=document.createElement('div'),thumb=document.createElement('i');rail.className='rail';rail.setAttribute('aria-hidden','true');rail.append(thumb);strip.after(rail);
    const paint=()=>{const w=strip.scrollWidth,c=strip.clientWidth;rail.hidden=w<=c+2;thumb.style.width=(c/w*100)+'%';thumb.style.left=(strip.scrollLeft/w*100)+'%'};
    strip.addEventListener('scroll',paint,{passive:true});addEventListener('resize',paint);addEventListener('load',paint);paint();
    const seek=e=>{const r=rail.getBoundingClientRect();strip.scrollLeft=cl((e.clientX-r.left)/r.width)*strip.scrollWidth-strip.clientWidth/2};
    let railDown=false;rail.addEventListener('pointerdown',e=>{railDown=true;rail.setPointerCapture(e.pointerId);seek(e)});
    rail.addEventListener('pointermove',e=>railDown&&seek(e));rail.addEventListener('pointerup',()=>railDown=false);
    let drag=null;strip.addEventListener('dragstart',e=>e.preventDefault());
    strip.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;drag={x:e.clientX,l:strip.scrollLeft};strip.classList.add('drag')});
    addEventListener('pointermove',e=>{if(drag)strip.scrollLeft=drag.l-(e.clientX-drag.x)});
    addEventListener('pointerup',()=>{if(drag){drag=null;strip.classList.remove('drag')}});
    if(!reduce&&!seen('ecis')){
      strip.classList.add('held');let travel=0;
      hold(wrapPair(strip,rail),'ecis',
        ()=>{travel=strip.scrollWidth-strip.clientWidth;return travel<8?0:Math.max(travel*1.5,strip.children.length*innerHeight*.3)},
        p=>{strip.scrollLeft=p*travel},
        ()=>strip.classList.remove('held'));
    }
  }
  function wrapPair(a,b){const g=document.createElement('div');g.className='pin-pair';a.parentNode.insertBefore(g,a);g.append(a,b);return g}

  /* Reijan: the tour steps through its screens on the first pass, then the tabs work as before. */
  const tour=document.querySelector('#tour');
  if(tour&&!reduce&&!seen('tour')){
    const tabs=[...tour.querySelectorAll('.tabs button')];let cur=tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    if(tabs.length>1){
      tour.classList.add('held');
      hold(tour,'tour',()=>tabs.length*innerHeight*.3,p=>{const i=Math.min(tabs.length-1,Math.floor(p*tabs.length));if(i!==cur){cur=i;tabs[i].click()}},()=>tour.classList.remove('held'));
    }
  }
})();
