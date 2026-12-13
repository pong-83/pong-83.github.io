/* eslint-disable */
// @ts-nocheck
// 첫 화면 배경: 색 3개 × 배경 2개 중 하나를 그려요. 마우스(폰은 탭·스크롤)에만 살짝 반응해요.
// 디자인 공간 1440×900 기준으로 그리고, 화면 크기에 맞춰 줄여요. 1440보다 넓은 화면에서는 글 영역과 같은 가운데 1440 안에 그려요. 폰에서는 오른쪽 위 영역만 잘라 위쪽에 깔아요.
export const COLORS_FS = [{k:'pink',name:'딸기 우유',c1:'#FFB8D9',ink:'#FF7DB8',bgs:['column','orbit']},{k:'sage',name:'세이지 크림',c1:'#CFE8CF',ink:'#86C990',bgs:['ascii','galaxy']},{k:'soda',name:'소다 크림',c1:'#B5E6FF',ink:'#62C1F5',bgs:['contour','cluster']}];

export function startBackground(canvas, host, opts) {
const COLORS = [{k:'pink',name:'딸기 우유',c1:'#FFB8D9',ink:'#FF7DB8',bgs:['column','orbit']},{k:'sage',name:'세이지 크림',c1:'#CFE8CF',ink:'#86C990',bgs:['ascii','galaxy']},{k:'soda',name:'소다 크림',c1:'#B5E6FF',ink:'#62C1F5',bgs:['contour','cluster']}];
const BGNAME = {column:'세로 PONG',orbit:'한 줄 궤도',ascii:'문자 픽셀',galaxy:'픽셀 은하',contour:'윤곽 글줄',cluster:'별무리'};
// 고정 문구: 블로그 내용과 상관없는 소박한 낱말들
const COPY = {F:{
  letters:{P:['paper',['a4','tracing','grid','kraft','scrap','receipt']],O:['on the desk',['pencil','eraser','tape','ruler','cup','lamp']],N:['notes',['today','later','maybe','small','slow','again']],G:['good',['good morning','good light','good tea','good enough','good day','good night']]},
  rings:['small things · ','made slowly · ','noted daily · ','p o n g · '],
  orbit:'p o n g · around and around · ',cap:['pong','small star']}};
// ---------- state ----------
const store = (k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let ci = opts.ci, vi = opts.vi, copyKey = 'F';
const cv = canvas, ctx = cv.getContext('2d');
let W=0,H=0,DPR=1,S=1,OX=0,OY=0,CT=0,dead=false;
const state={reading:false,ro:0,hidden:false};
const offs=[];const on=(t,ev,fn,o)=>{t.addEventListener(ev,fn,o);offs.push(()=>t.removeEventListener(ev,fn,o))};
const mouse = {x:-999,y:-999,sx:-999,sy:-999,in:false,trav:0,tv:0};
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let rnd = mulberry(7);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------- assets ----------
const IMG = {};
function loadImg(k,src){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[k]=i;r()};i.src=src})}
function alphaOf(img,w){const h=Math.round(w*img.height/img.width),c=new OffscreenCanvasOr(w,h),x=c.getContext('2d');x.drawImage(img,0,0,w,h);const d=x.getImageData(0,0,w,h).data;const a=new Uint8Array(w*h),lum=new Uint8Array(w*h);for(let i=0;i<w*h;i++){a[i]=d[i*4+3]>127?1:0;lum[i]=(d[i*4]+d[i*4+1]+d[i*4+2])/3}return{w,h,a,lum}}
function OffscreenCanvasOr(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function distMap(m){const{w,h,a}=m,d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=a[i]?1e4:0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!d[i])continue;if(x>0)d[i]=Math.min(d[i],d[i-1]+1);if(y>0)d[i]=Math.min(d[i],d[i-w]+1);if(x==0||y==0||x==w-1||y==h-1)d[i]=Math.min(d[i],1)}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!d[i])continue;if(x<w-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<h-1)d[i]=Math.min(d[i],d[i+w]+1)}return d}
// 외곽선(가장자리 픽셀) 캔버스
function edgeCanvas(m,ink,r=2,dark=false){const{w,h,a,lum}=m,c=OffscreenCanvasOr(w,h),x=c.getContext('2d'),id=x.createImageData(w,h);const src=dark?a.map((v,i)=>v&&lum[i]<90?1:0):a;const dil=(s,rr)=>{const o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let X=0;X<w;X++){if(!s[y*w+X])continue;for(let dy=-rr;dy<=rr;dy++)for(let dx=-rr;dx<=rr;dx++){const yy=y+dy,xx=X+dx;if(yy>=0&&yy<h&&xx>=0&&xx<w)o[yy*w+xx]=1}}return o};let ring;if(dark){const o=dil(src,r+2),i2=dil(src,1);ring=o.map((v,i)=>v&&!i2[i]?1:0)}else{const inv=a.map(v=>1-v),er=dil(inv,r);ring=a.map((v,i)=>v&&er[i]?1:0)}const [R,G,B]=hex(ink);for(let i=0;i<w*h;i++)if(ring[i]){id.data[i*4]=R;id.data[i*4+1]=G;id.data[i*4+2]=B;id.data[i*4+3]=255}x.putImageData(id,0,0);return c}
function hex(h){const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]}
function starPts(R,rot,n=5,k=.45,jit=.35,rn=rnd){const p=[];for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,rr=(i%2?R*k:R)*(1+(rn()-.5)*jit);p.push([rr*Math.sin(a),-rr*Math.cos(a)])}return p}
function poly(x,p,cx,cy,sc=1){x.moveTo(cx+p[0][0]*sc,cy+p[0][1]*sc);for(let i=1;i<p.length;i++)x.lineTo(cx+p[i][0]*sc,cy+p[i][1]*sc);x.closePath()}
let PAT=null,HL=null,HX=null;
function halftonePattern(ink,step=5,r=1.45){const c=OffscreenCanvasOr(Math.round(step*S*DPR)||1,Math.round(step*S*DPR)||1),x=c.getContext('2d');x.fillStyle=ink;x.beginPath();x.arc(c.width/2,c.height/2,r*S*DPR,0,7);x.fill();return ctx.createPattern(c,'repeat')}
function hBegin(){HX.setTransform(1,0,0,1,0,0);HX.globalCompositeOperation='source-over';HX.clearRect(0,0,HL.width,HL.height);HX.setTransform(DPR*S,0,0,DPR*S,OX*DPR,OY*DPR);HX.fillStyle='#000';HX.strokeStyle='#000'}
function hEnd(){HX.setTransform(1,0,0,1,0,0);HX.globalCompositeOperation='source-in';HX.fillStyle=PAT;HX.fillRect(0,0,HL.width,HL.height);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(HL,0,0);ctx.restore()}
// 픽셀 글자 칸들의 바깥 테두리 선분
function cellEdges(cells){const set=new Set(cells.map(c=>c.join(',')));const seg=[];for(const[x,y]of cells){if(!set.has(x+','+(y-1)))seg.push([x,y,x+1,y]);if(!set.has(x+','+(y+1)))seg.push([x,y+1,x+1,y+1]);if(!set.has((x-1)+','+y))seg.push([x,y,x,y+1]);if(!set.has((x+1)+','+y))seg.push([x+1,y,x+1,y+1])}return seg}
const BIG={P:['1110','1001','1110','1000','1000'],O:['0110','1001','1001','1001','0110'],N:['1001','1101','1011','1001','1001'],G:['0111','1000','1011','1001','0111']};
function letterCells(L){const r=[];BIG[L].forEach((row,y)=>[...row].forEach((c,x)=>{if(c=='1')r.push([x,y])}));return r}
function glowStroke(f,ink,w=4.2){ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=ink;ctx.shadowBlur=5*S*DPR;ctx.beginPath();f();ctx.stroke();ctx.restore()}
const MONO="'JetBrains Mono',Pretendard,monospace";
const WC={};
function textOnPath(pts,lens,total,str,offset,size,ls,alphaF){const f=`${size}px ${MONO}`;ctx.font=f;const key=f+'|'+ls+'|'+str;let wc=WC[key];if(!wc){let acc=0;const cum=[];for(const ch of str){cum.push(acc);acc+=ctx.measureText(ch).width+ls}wc=WC[key]={cum,L:acc,chars:[...str]}}const{cum,L,chars}=wc;let base=-(((offset%L)+L)%L);let j=0;for(let cyc=0;base+cyc*L<total;cyc++){for(let i=0;i<chars.length;i++){const s=base+cyc*L+cum[i];if(s<0)continue;if(s>=total)break;const ch=chars[i];if(ch===' ')continue;while(j<lens.length-2&&lens[j+1]<s)j++;const t=(s-lens[j])/((lens[j+1]-lens[j])||1),x=pts[j][0]+(pts[j+1][0]-pts[j][0])*t,y=pts[j][1]+(pts[j+1][1]-pts[j][1])*t,ang=Math.atan2(pts[j+1][1]-pts[j][1],pts[j+1][0]-pts[j][0]);const a=alphaF?alphaF(x,y):1;if(a<=.02)continue;ctx.globalAlpha=Math.min(1,a);ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.fillText(ch,0,0);ctx.restore()}}ctx.globalAlpha=1}
function near(x,y,r){const dx=x-mouse.sx,dy=y-mouse.sy;return Math.exp(-(dx*dx+dy*dy)/(r*r))}

// ---------- backgrounds ----------
const V = {};
// 1 세로 PONG 기둥 (딸기): 구성은 고정, 마우스를 움직일 때만 살짝 반응해요
V.column = {init(){this.edge=edgeCanvas(alphaOf(IMG.sil,160),C().ink,2);this.hv={P:0,O:0,N:0,G:0}},
 draw(t){const ink=C().ink,cp=COPY[copyKey],u=22,colx=1300,on=mouse.in&&mouse.sx>760;
  // 아주 약한 시차: 글자는 마우스 반대로 1~3px, 퐁은 마우스 쪽으로
  const px=on?Math.max(-1,Math.min(1,(mouse.sx-1150)/400)):0,py=on?Math.max(-1,Math.min(1,(mouse.sy-450)/450)):0;
  'PONG'.split('').forEach((L,i)=>{const oy=60+i*200,cy=oy+5*u/2,near1=on?Math.exp(-((mouse.sy-cy)**2)/(110*110))*Math.exp(-((mouse.sx-1250)**2)/(300*300)):0;this.hv[L]+=(near1-this.hv[L])*.15;const h=this.hv[L];
   const lx=colx-px*3,ly=oy-py*2;
   ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=4.2+h*.8;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=ink;ctx.shadowBlur=(5+h*6)*S*DPR;ctx.beginPath();for(const[x1,y1,x2,y2]of cellEdges(letterCells(L))){ctx.moveTo(lx+x1*u,ly+y1*u);ctx.lineTo(lx+x2*u,ly+y2*u)}ctx.stroke();ctx.restore();
   ctx.fillStyle=ink;ctx.textAlign='right';ctx.font=`8.5px ${MONO}`;ctx.globalAlpha=.75+h*.25;ctx.fillText('0'+(i+1)+'  '+cp.letters[L][0],colx-16-px*1.5,oy+10);
   cp.letters[L][1].forEach((ln,k)=>{const yy=oy+30+k*13,d=on?Math.exp(-((mouse.sy-yy)**2)/(18*18))*Math.exp(-((mouse.sx-(colx-60))**2)/(160*160)):0;ctx.globalAlpha=.6+d*.4;ctx.font=`8px ${MONO}`;ctx.fillText(ln,colx-16-px*1.5-d*4,yy-py)});
   ctx.globalAlpha=.45+h*.4;ctx.setLineDash([1,3]);ctx.strokeStyle=ink;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(colx-200,oy+5*u+22);ctx.lineTo(colx+4*u,oy+5*u+22);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1});
  // 작은 퐁: 커서 쪽으로 살짝 기울어요(최대 4도)
  const pxp=1010,pyp=640,tilt=on?Math.max(-.07,Math.min(.07,(mouse.sx-pxp)/3000)):0,near2=on?Math.exp(-((mouse.sx-pxp)**2+(mouse.sy-pyp)**2)/(160*160)):0;
  ctx.save();ctx.translate(pxp+px*3,pyp+py*3);ctx.rotate(tilt);ctx.shadowColor=ink;ctx.shadowBlur=(4+near2*5)*S*DPR;ctx.drawImage(this.edge,-80,-70,160,140);ctx.restore();
  ctx.fillStyle=ink;ctx.textAlign='left';ctx.font=`9px ${MONO}`;ctx.fillText(cp.cap[0],930+px*2,770);ctx.globalAlpha=.7;ctx.font=`8px ${MONO}`;ctx.fillText(cp.cap[1],930+px*2,786);ctx.globalAlpha=1}};
// 2 한 줄 궤도 중력 (딸기): 커서가 작은 별이 되어 행성을 끌어당기고, 놓으면 꼬리를 남기며 궤도로 돌아가요
V.orbit = {init(){const m=alphaOf(IMG.pong,220);this.m=m;this.dist=distMap(m);this.ring=edgeCanvas(alphaOf(IMG.pong,360),C().ink,3,true);this.out=edgeCanvas(alphaOf(IMG.pong,360),C().ink,3);
  const r=mulberry(3),pts=[];for(let i=0;i<2600;i++){const x=r()*m.w,y=r()*m.h,ii=(y|0)*m.w+(x|0);if(!m.a[ii])continue;const d=this.dist[ii],R=2+Math.min(d,30)/30*7+r()*3;if(pts.some(p=>(p.x-x)**2+(p.y-y)**2<((R+p.R)*.66)**2))continue;pts.push({x,y,R,p:starPts(R,r()*6.3,5,.45,.3,r)})}this.stars=pts;
  this.pl=[[.62,20],[.88,12.4],[.5,7.6],[.1,5],[.3,4],[.75,3.2],[.95,6]].map(([f,R],i)=>({a:f*6.283,R,p:starPts(R,0,5,.45,.2,r),x:null,y:null,tr:[],k:i}))},
 draw(t,dt){const ink=C().ink,cp=COPY[copyKey],ex=1250,ey=250,m=this.m,X0=ex-m.w/2,Y0=ey-m.h*.52;const rot=-24*Math.PI/180,rx=420,ry=260,cs=Math.cos(rot),sn=Math.sin(rot),P=a=>[ex+rx*Math.cos(a)*cs-ry*Math.sin(a)*sn,ey+rx*Math.cos(a)*sn+ry*Math.sin(a)*cs];
  const well=mouse.in&&mouse.sx>820;ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.9;ctx.setLineDash([.1,5]);ctx.lineCap='round';ctx.beginPath();for(let i=0;i<=200;i++){const[x,y]=P(i/200*6.283);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.setLineDash([]);
  const pts=[],lens=[0];for(let i=0;i<=360;i++){pts.push(P(3.3+i/360*1.6));if(i)lens.push(lens[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))}ctx.globalAlpha=.85;textOnPath(pts,lens,lens.at(-1),cp.orbit,-(RM?0:t*12),8.5,2.4);ctx.globalAlpha=1;
  // 행성: 커서가 가까우면 궤도를 벗어나 커서 둘레를 돌아요
  for(const p of this.pl){p.a+=dt*.05;const[ox,oy]=P(p.a);if(p.x===null){p.x=ox;p.y=oy}const d=Math.hypot(p.x-mouse.sx,p.y-mouse.sy);let tx=ox,ty=oy;if(well&&(d<260||p.cap)){p.cap=true;const aa=t*(1.6-p.k*.12)+p.k*.9,rr=34+p.k*14;tx=mouse.sx+rr*Math.cos(aa);ty=mouse.sy+rr*.8*Math.sin(aa)}else p.cap=false;if(!well)p.cap=false;p.x+=(tx-p.x)*(p.cap?.09:.035);p.y+=(ty-p.y)*(p.cap?.09:.035);p.tr.push([p.x,p.y]);if(p.tr.length>40)p.tr.shift()}
  ctx.lineWidth=.8;ctx.setLineDash([.1,4]);for(const p of this.pl){ctx.globalAlpha=.7;ctx.beginPath();p.tr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}ctx.setLineDash([]);ctx.globalAlpha=1;
  if(well){ctx.lineWidth=.6;ctx.setLineDash([2,3]);ctx.beginPath();ctx.arc(mouse.sx,mouse.sy,18+Math.sin(t*3)*2,0,7);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();poly(ctx,starPts(5,t,4,.35,0,()=>.5),mouse.sx,mouse.sy);ctx.fill()}
  hBegin();for(const p of this.pl){if(p.x<812||p.x>1432)continue;HX.beginPath();poly(HX,p.p,p.x,p.y);HX.fill()}
  // 행성이 많이 빠져나갈수록 퐁 속 별이 흐려져요(퐁이 별을 빌려준 느낌)
  const lost=this.pl.filter(p=>p.cap).length/this.pl.length;for(const s of this.stars){if(((s.x*7+s.y*13)%1)<lost*.6)continue;HX.beginPath();poly(HX,s.p,X0+s.x,Y0+s.y);HX.fill()}hEnd();
  for(const p of this.pl){if(p.x<812)continue;ctx.lineWidth=.6;ctx.beginPath();ctx.arc(p.x,p.y,p.R+8,0,7);ctx.stroke()}
  const look=well?[(mouse.sx-ex)/120,(mouse.sy-ey)/120]:[0,0];ctx.save();ctx.shadowColor=ink;ctx.shadowBlur=3*S*DPR;ctx.globalAlpha=.9;ctx.drawImage(this.out,X0,Y0,m.w,m.h);ctx.drawImage(this.ring,X0+look[0],Y0+look[1],m.w,m.h);ctx.restore()}};
// 3 윤곽 글줄 실 (소다): 글줄을 실처럼 잡아당길 수 있고, 놓으면 출렁이며 제자리로 돌아와요
V.contour = {init(){const m=alphaOf(IMG.sil,420),cx=m.w*.5,cy=m.h*.55,sm=[];for(let d=0;d<360;d+=2){const a=d*Math.PI/180;let last=0;for(let r=0;r<600;r++){const x=Math.round(cx+r*Math.cos(a)),y=Math.round(cy+r*Math.sin(a));if(x<0||y<0||x>=m.w||y>=m.h)break;if(m.a[y*m.w+x])last=r}sm.push([a,last])}this.c=sm.map((v,i)=>[v[0],(sm[(i+179)%180][1]+v[1]+sm[(i+1)%180][1])/3]);this.cx=950+cx;this.cy=190+cy;
  this.rings=[0,22,42,60].map(off=>this.c.map(([a,r])=>({bx:this.cx+(r+off)*Math.cos(a),by:this.cy+(r+off)*Math.sin(a),dx:0,dy:0,vx:0,vy:0})));this.pm={x:mouse.sx,y:mouse.sy}},
 draw(t){const ink=C().ink,cp=COPY[copyKey];ctx.fillStyle=ink;const mv=Math.hypot(mouse.sx-this.pm.x,mouse.sy-this.pm.y);this.pm={x:mouse.sx,y:mouse.sy};
  [[9,1.5],[8,2],[7.5,2.5],[7,3]].forEach(([size,ls],k)=>{const R=this.rings[k];
   for(const p of R){const x=p.bx+p.dx,y=p.by+p.dy,ddx=mouse.sx-x,ddy=mouse.sy-y,d2=ddx*ddx+ddy*ddy;if(mouse.in&&d2<90*90){const f=Math.exp(-d2/(45*45))*(.05+Math.min(mv,30)*.004);p.vx+=ddx*f;p.vy+=ddy*f}p.vx+=-p.dx*.035;p.vy+=-p.dy*.035;p.vx*=.9;p.vy*=.9;p.dx+=p.vx;p.dy+=p.vy}
   // 이웃끼리 당겨서 실처럼 이어지게
   for(let it=0;it<2;it++)for(let i=0;i<R.length;i++){const a=R[(i+R.length-1)%R.length],b=R[(i+1)%R.length],p=R[i];p.dx+=((a.dx+b.dx)/2-p.dx)*.25;p.dy+=((a.dy+b.dy)/2-p.dy)*.25}
   const pts=[],lens=[0];for(let i=0;i<=R.length;i++){const p=R[i%R.length];pts.push([p.bx+p.dx,p.by+p.dy]);if(i)lens.push(lens[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))}
   const sp=(RM?0:t)*(10+k*4)*(k%2?-1:1);textOnPath(pts,lens,lens.at(-1),cp.rings[k],sp,size,ls,()=>1-k*.18)});
  ctx.globalAlpha=1;const u=9;'PONG'.split('').forEach((L,i)=>glowStroke(()=>{for(const[x1,y1,x2,y2]of cellEdges(letterCells(L))){ctx.moveTo(880+i*48+x1*u,60+y1*u);ctx.lineTo(880+i*48+x2*u,60+y2*u)}},ink,2.2))}};
// 4 별무리 손전등 (소다): 어두운 밤처럼 거의 안 보이다가, 커서가 비춘 곳만 망점 별과 별자리 선이 드러나요
V.cluster = {init(){const m=alphaOf(IMG.sil,230),d=distMap(m),r=mulberry(11),ex=1250,ey=250,X0=ex-230*.52,Y0=ey-m.h*.5,st=[];
  for(let i=0;i<4200;i++){const x=r()*m.w,y=r()*m.h,ii=(y|0)*m.w+(x|0);if(!m.a[ii])continue;const dd=Math.min(d[ii],40)/5,R=1.6+dd*1.1+r()*(2+dd*.6);if(st.some(p=>(p.bx-x)**2+(p.by-y)**2<((R+p.R)*.6)**2))continue;st.push({bx:x,by:y,R,p:starPts(R,r()*6.3,5,.45,.3,r),line:dd<=1.2})}
  st.forEach(s=>{s.bx+=X0;s.by+=Y0});this.st=st;this.sp=goldenSpiral();
  this.sky=Array.from({length:70},()=>({x:830+r()*600,y:20+r()*860,R:1.5+r()*4,p:starPts(1,r()*3,5,.45,.3,r)}));this.L={x:1250,y:250}},
 draw(t){const ink=C().ink;const auto=[1250+Math.cos(t*.5)*150,300+Math.sin(t*.7)*220];const tg=mouse.in&&mouse.sx>820?[mouse.sx,mouse.sy]:auto;this.L.x+=(tg[0]-this.L.x)*.12;this.L.y+=(tg[1]-this.L.y)*.12;const{x:lx,y:ly}=this.L,LR=115;
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.globalAlpha=.25;ctx.lineWidth=.8;ctx.setLineDash([.1,6]);ctx.lineCap='round';ctx.beginPath();this.sp.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
  // 어둠 속 희미한 윤곽
  ctx.globalAlpha=.16;ctx.lineWidth=.8;ctx.beginPath();for(const s of this.st)if(s.line)poly(ctx,s.p,s.bx,s.by);ctx.stroke();ctx.globalAlpha=1;
  // 비춘 곳: 망점 별
  hBegin();const lit=[];for(const s of this.st){const d=Math.hypot(s.bx-lx,s.by-ly);if(d<LR){lit.push(s);HX.beginPath();poly(HX,s.p,s.bx,s.by);HX.fill()}}
  for(const s of this.sky){if(Math.hypot(s.x-lx,s.y-ly)<LR){HX.beginPath();poly(HX,s.p,s.x,s.y,s.R*2);HX.fill()}}
  HX.globalCompositeOperation='destination-in';const g=HX.createRadialGradient(lx,ly,LR*.35,lx,ly,LR);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');HX.fillStyle=g;HX.fillRect(-3000,-3000,8000,8000);hEnd();
  // 비춘 별 중 큰 것들을 별자리로 이어요
  const big=lit.filter(s=>s.R>4).sort((a,b)=>b.R-a.R).slice(0,9);ctx.lineWidth=.7;ctx.globalAlpha=.9;ctx.beginPath();for(const a of big){let best=null,bd=1e9;for(const b of big){if(a===b)continue;const d=Math.hypot(a.bx-b.bx,a.by-b.by);if(d<bd&&d>14){bd=d;best=b}}if(best&&bd<90){ctx.moveTo(a.bx,a.by);ctx.lineTo(best.bx,best.by)}}ctx.stroke();for(const a of big){ctx.beginPath();ctx.arc(a.bx,a.by,4,0,7);ctx.stroke()}
  ctx.globalAlpha=.55;ctx.setLineDash([2,4]);ctx.beginPath();ctx.arc(lx,ly,LR,0,7);ctx.stroke();ctx.setLineDash([]);ctx.font=`8px ${MONO}`;ctx.fillText(`x ${Math.round(lx)} · y ${Math.round(ly)}`,lx+LR*.72,ly+LR*.8);ctx.globalAlpha=1}};
// 5 문자 픽셀 (세이지)
V.ascii = {init(){const r=mulberry(5),u=22,pos={P:[880,80],O:[1180,120],N:[880,340],G:[1180,380]},ch=[];
  for(const L of 'PONG'){const[ox,oy]=pos[L];BIG[L].forEach((row,ry)=>[...row].forEach((c,rx)=>{for(let sy=0;sy<3;sy++)for(let sx=0;sx<3;sx++){const x=ox+rx*u+sx*u/3+1,y=oy+ry*u+(sy+1)*u/3-1;if(c=='1')ch.push({x,y,b:L,s:8.5,h:0,w:'700'});else if(r()<.35)ch.push({x,y,b:'·',s:7,h:0,o:.45})}}))}
  const m=alphaOf(IMG.sil,190),X0=1160,Y0=640;for(let y=0;y<m.h;y+=8)for(let x=0;x<m.w;x+=6){if(!m.a[y*m.w+x])continue;let e=false;for(const[dx,dy]of[[-7,0],[7,0],[0,-8],[0,8]]){const xx=Math.min(m.w-1,Math.max(0,x+dx)),yy=Math.min(m.h-1,Math.max(0,y+dy));if(!m.a[yy*m.w+xx])e=true}ch.push({x:X0+x,y:Y0+y,b:e?'#':'*+:'[Math.floor(r()*3)],s:8,h:0})}this.ch=ch},
 draw(t){this.f='';const ink=C().ink,cp=COPY[copyKey],G='#*+:/\\<>01░▒';ctx.fillStyle=ink;ctx.textAlign='left';
  for(const c of this.ch){const dx=c.x-mouse.sx,dy=c.y-mouse.sy,d2=dx*dx+dy*dy;if(mouse.in&&d2<55*55)c.h=Math.min(1,c.h+.25);else c.h*=.93;const hot=c.h>.08;
   const g=hot?G[Math.floor(rnd()*G.length)]:c.b,push=hot?c.h*6:0,d=Math.sqrt(d2)+1;ctx.globalAlpha=c.o||1;const f=`${c.w||400} ${c.s}px ${MONO}`;if(f!==this.f){ctx.font=f;this.f=f}ctx.fillText(g,c.x+dx/d*push,c.y+dy/d*push)}
  ctx.globalAlpha=1;ctx.font=`8.5px ${MONO}`;ctx.fillText(cp.cap[0],880,640);ctx.globalAlpha=.7;ctx.fillText(cp.cap[1],880,658);ctx.globalAlpha=1}};
// 6 황금 나선 픽셀 은하 (세이지)
V.galaxy = {init(){const r=mulberry(9),ex=1250,ey=250,dots=[];for(let arm=0;arm<3;arm++)for(let i=0;i<160;i++){const t=i/160,a=t*Math.PI*2.8+arm*2.094,d=62+t*150;for(let j=0;j<2+t*4;j++){const off=(r()+r()+r()-1.5)*(3+t*14)*1.4;dots.push({d:d+off,a:a+(r()-.5)*.04,s:r()<.75?1:2,ox:0,oy:0})}}this.dots=dots;this.cx=ex;this.cy=ey;
  const m=alphaOf(IMG.sil,110),cells=[],inner=[];for(let y=0;y<m.h;y+=4)for(let x=0;x<m.w;x+=4){let n=0;for(let yy=y;yy<y+4&&yy<m.h;yy++)for(let xx=x;xx<x+4&&xx<m.w;xx++)n+=m.a[yy*m.w+xx];if(n>7)cells.push([x/4,y/4])}const d=distMap(m);for(const[x,y]of cells){if(d[(y*4+2)*m.w+x*4+2]>5)inner.push([x,y])}this.cells=cells;this.inner=inner;this.edges=cellEdges(cells);this.px0=ex-55;this.py0=ey-48;
  this.sp=goldenSpiral();this.spr=[.05,.16,.27,.38,.5].map((t,k)=>({t,k}))},
 draw(t){const ink=C().ink,rot=RM?0:t*.05;ctx.fillStyle=ink;
  for(const p of this.dots){const a=p.a+rot*(140/(p.d+40));let x=this.cx+p.d*Math.cos(a)*1.05,y=this.cy+p.d*Math.sin(a)*.85;const dx=x-mouse.sx,dy=y-mouse.sy,d2=dx*dx+dy*dy;if(mouse.in&&d2<60*60){const f=(1-Math.sqrt(d2)/60)*14;p.ox+=(dx/Math.sqrt(d2+1)*f-p.ox)*.2;p.oy+=(dy/Math.sqrt(d2+1)*f-p.oy)*.2}else{p.ox*=.9;p.oy*=.9}ctx.fillRect(Math.round((x+p.ox)/2)*2,Math.round((y+p.oy)/2)*2,p.s,p.s)}
  hBegin();HX.beginPath();HX.ellipse(this.cx,this.cy,120,100,0,0,7);const gr=HX.createRadialGradient(this.cx,this.cy,0,this.cx,this.cy,120);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');HX.fillStyle=gr;HX.fill();HX.fillStyle='#000';for(const[x,y]of this.inner)HX.fillRect(this.px0+x*4,this.py0+y*4,4.3,4.3);hEnd();
  const bob=RM?0:Math.sin(t*1.4)*2;glowStroke(()=>{for(const[x1,y1,x2,y2]of this.edges){ctx.moveTo(this.px0+x1*4,this.py0+bob+y1*4);ctx.lineTo(this.px0+x2*4,this.py0+bob+y2*4)}},ink,1.6);
  const SPR={s5:['00100','00100','11111','01110','01010'],s7:['0001000','0001000','0011100','1111111','0111110','0011100','0110110','1000001'],sp:['0001000','0001000','0000000','1100011','0000000','0001000','0001000'],p3:['010','111','010']};
  this.spr.forEach(o=>{const tt=(o.t+(RM?0:t*.004))%.6,i=Math.min(this.sp.length-1,Math.floor(tt*(this.sp.length-1))),[x,y,rr]=this.sp[i],u=Math.max(1,Math.round(rr/556*6)),sp=SPR[['s7','s5','sp','s5','p3'][o.k]];ctx.fillStyle=ink;sp.forEach((row,ry)=>[...row].forEach((c,rx)=>{if(c=='1')ctx.fillRect(x+(rx-row.length/2)*u,y+(ry-sp.length/2)*u,u+.4,u+.4)}))});
  ctx.strokeStyle=ink;ctx.lineWidth=.6;ctx.setLineDash([.1,7]);ctx.lineCap='round';ctx.beginPath();this.sp.slice(0,Math.floor(this.sp.length*.6)).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([])}};
// 황금 사각형 나선 (오른쪽 556×900, 좌우 반전)
function goldenSpiral(){let x=842,y=0,w=556,h=900,A=[x,y+h];const pts=[],M=X=>842+1398-X;for(let i=0;i<10;i++){const side='brtl'[i%4];let S;if(side=='b'){S=[x,y+h-w,w];h-=w}else if(side=='r'){S=[x+w-h,y,h];w-=h}else if(side=='t'){S=[x,y,w];y+=w;h-=w}else{S=[x,y,h];x+=h;w-=h}const[sx,sy,ss]=S,cs=[[sx,sy],[sx+ss,sy],[sx,sy+ss],[sx+ss,sy+ss]],B=[2*sx+ss-A[0],2*sy+ss-A[1]];const others=cs.filter(c=>!(c[0]==A[0]&&c[1]==A[1])&&!(c[0]==B[0]&&c[1]==B[1]));const C=others.sort((p,q)=>Math.abs(p[0]-(x+w/2))+Math.abs(p[1]-(y+h/2))-Math.abs(q[0]-(x+w/2))-Math.abs(q[1]-(y+h/2)))[0];const a0=Math.atan2(A[1]-C[1],A[0]-C[0]),a1=Math.atan2(B[1]-C[1],B[0]-C[0]);let da=a1-a0;da=Math.atan2(Math.sin(da),Math.cos(da));for(let j=0;j<=24;j++){const a=a0+da*j/24;pts.push([M(C[0]+ss*Math.cos(a)),C[1]+ss*Math.sin(a),ss])}A=B}return pts}

// ---------- 고정 구성 + 은은한 반응: 혼자 움직이지 않고, 마우스를 움직일 때만 살짝 반응해요 ----------
const ON=()=>mouse.in&&mouse.sx>760;
const PAR=(k)=>ON()?[Math.max(-1,Math.min(1,(mouse.sx-1150)/400))*k,Math.max(-1,Math.min(1,(mouse.sy-450)/450))*k]:[0,0];
// 한 줄 궤도: 행성 셋은 제자리, 가까운 행성만 고리가 살짝 커지고 퐁 속 별이 커서 근처에서 조금 커져요
V.orbit.draw=function(){const ink=C().ink,cp=COPY[copyKey],ex=1250,ey=250,m=this.m,X0=ex-m.w/2,Y0=ey-m.h*.52;const rot=-24*Math.PI/180,rx=420,ry=260,cs=Math.cos(rot),sn=Math.sin(rot),P=a=>[ex+rx*Math.cos(a)*cs-ry*Math.sin(a)*sn,ey+rx*Math.cos(a)*sn+ry*Math.sin(a)*cs];
  const[fx,fy]=PAR(4),[nx,ny]=PAR(-2);ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.9;ctx.setLineDash([.1,5]);ctx.lineCap='round';ctx.beginPath();for(let i=0;i<=200;i++){const[x,y]=P(i/200*6.283);i?ctx.lineTo(x+fx,y+fy):ctx.moveTo(x+fx,y+fy)}ctx.stroke();ctx.setLineDash([]);
  const pts=[],lens=[0];for(let i=0;i<=360;i++){const q=P(3.3+i/360*1.6);pts.push([q[0]+fx,q[1]+fy]);if(i)lens.push(lens[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))}textOnPath(pts,lens,lens.at(-1),cp.orbit,-mouse.tv*.12,8.5,2.4,(x,y)=>.75+.25*near(x,y,80));
  const pl=this.pl.slice(0,3);hBegin();for(const p of pl){const[x,y]=P(p.a+mouse.tv*.0016*(1+p.k*.35));p.x=x+fx;p.y=y+fy;p.h=near(p.x,p.y,90);if(p.x<812)continue;HX.beginPath();poly(HX,p.p,p.x,p.y,1+p.h*.12);HX.fill()}
  for(const s of this.stars){const x=X0+s.x+nx,y=Y0+s.y+ny;HX.beginPath();poly(HX,s.p,x,y,1+.25*near(x,y,45));HX.fill()}hEnd();
  for(const p of pl){if(p.x<812)continue;ctx.lineWidth=.6;ctx.beginPath();ctx.arc(p.x,p.y,p.R+8+p.h*5,0,7);ctx.stroke()}
  const look=ON()?[Math.max(-2,Math.min(2,(mouse.sx-ex)/150)),Math.max(-2,Math.min(2,(mouse.sy-ey)/150))]:[0,0];ctx.save();ctx.shadowColor=ink;ctx.shadowBlur=3*S*DPR;ctx.globalAlpha=.9;ctx.drawImage(this.out,X0+nx,Y0+ny,m.w,m.h);ctx.drawImage(this.ring,X0+nx+look[0],Y0+ny+look[1],m.w,m.h);ctx.restore()};
// 윤곽 글줄: 글줄은 멈춰 있고, 바깥 고리일수록 더 많이 밀리는 얕은 시차 + 커서 근처 글자만 진해져요
V.contour.draw=function(){const ink=C().ink,cp=COPY[copyKey];ctx.fillStyle=ink;
  [[9,1.5],[8,2],[7.5,2.5],[7,3]].forEach(([size,ls],k)=>{const[fx,fy]=PAR(1+k*1.3),R=this.rings[k],pts=[],lens=[0];for(let i=0;i<=R.length;i++){const p=R[i%R.length];pts.push([p.bx+fx,p.by+fy]);if(i)lens.push(lens[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))}
   textOnPath(pts,lens,lens.at(-1),cp.rings[k],k*37+mouse.tv*(.16+k*.05)*(k%2?-1:1),size,ls,(x,y)=>(1-k*.18)*(.8+.5*near(x,y,70)))});
  ctx.globalAlpha=1;const u=9,[gx,gy]=PAR(-1.5);'PONG'.split('').forEach((L,i)=>glowStroke(()=>{for(const[x1,y1,x2,y2]of cellEdges(letterCells(L))){ctx.moveTo(880+i*48+x1*u+gx,60+y1*u+gy);ctx.lineTo(880+i*48+x2*u+gx,60+y2*u+gy)}},ink,2.2))};
// 별무리: 별은 제자리, 커서가 지나가면 근처 별만 3~6px 비켜나요
V.cluster.draw=function(){const ink=C().ink,sp=this.sp,[fx,fy]=PAR(3);ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.lineWidth=.8;ctx.setLineDash([.1,6]);ctx.lineCap='round';ctx.beginPath();sp.forEach(([x,y],i)=>i?ctx.lineTo(x+fx,y+fy):ctx.moveTo(x+fx,y+fy));ctx.stroke();ctx.setLineDash([]);
  if(!this.pb){const r=mulberry(4);this.pb=[.06,.13,.2,.27,.34,.41,.48,.55,.62,.68].map((t,k)=>({t,k,p:starPts(1,r()*3,5,.45,.3,r),h:k%3==0}))}this.pth=this.pb.map(o=>{const tt=(o.t+mouse.tv*.00012*(1+o.k*.08))%.7,i=Math.min(sp.length-1,Math.floor(tt*(sp.length-1)));const[x,y,rr]=sp[i];return{x,y,R:Math.max(2.2,rr/556*26),p:o.p,h:o.h}});
  const off=s=>{if(!ON())return[0,0];const dx=s.bx-mouse.sx,dy=s.by-mouse.sy,d=Math.hypot(dx,dy)+1,f=9*Math.exp(-(d*d)/(55*55));return[dx/d*f,dy/d*f]};
  hBegin();for(const s of this.st){if(s.line)continue;const[a,b]=off(s);HX.beginPath();poly(HX,s.p,s.bx+a,s.by+b);HX.fill()}for(const s of this.pth)if(s.h){HX.beginPath();poly(HX,s.p,s.x+fx,s.y+fy,s.R);HX.fill()}hEnd();
  ctx.lineWidth=1.05;ctx.lineJoin='round';ctx.beginPath();for(const s of this.st){if(!s.line)continue;const[a,b]=off(s);poly(ctx,s.p,s.bx+a+1.5,s.by+b-1)}for(const s of this.pth)poly(ctx,s.p,s.x+fx+1.5,s.y+fy-1,s.R);ctx.stroke()};
// 문자 픽셀: 글자는 제자리, 커서 근처 글자만 소문자·기호로 살짝 바뀌고 1~2px 비켜나요
V.ascii.draw=function(){this.f='';const ink=C().ink,cp=COPY[copyKey],ALT={P:'p',O:'o',N:'n',G:'g','#':'+','*':'·','+':'·',':':'.','·':'.'};ctx.fillStyle=ink;ctx.textAlign='left';
  for(const c of this.ch){const dx=c.x-mouse.sx,dy=c.y-mouse.sy,d=Math.hypot(dx,dy)+1,h=ON()?Math.exp(-(d*d)/(38*38)):0;const g=h>.45?(ALT[c.b]||c.b):c.b;ctx.globalAlpha=(c.o||1)*(1-h*.35);const f=`${c.w||400} ${c.s}px ${MONO}`;if(f!==this.f){ctx.font=f;this.f=f}ctx.fillText(g,c.x+dx/d*h*2,c.y+dy/d*h*2)}
  ctx.globalAlpha=1;ctx.font=`8.5px ${MONO}`;ctx.fillText(cp.cap[0],880,640);ctx.globalAlpha=.7;ctx.fillText(cp.cap[1],880,658);ctx.globalAlpha=1};
// 픽셀 은하: 돌지 않고 멈춰 있고, 커서 근처 도트만 살짝 비켜나며 안쪽은 시차로 조금 밀려요
{const gd=V.galaxy.draw;V.galaxy.draw=function(){gd.call(this,mouse.tv*.03)}}

// ---------- loop ----------
const C = ()=>COLORS[ci];
let cur=null,t0=performance.now(),lt=t0,raf=0;
function size(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;if(W<1024){S=W/770;OX=-675*S;OY=-20*S;H=Math.round(840*S);host.style.setProperty('--hh',H+'px')}else{const FW=Math.min(W,1440),FL=(W-FW)/2;S=Math.min(H/900,FW/1440);OX=FL+FW-1440*S;OY=Math.max(0,(H-900*S)/2)}cv.width=W*DPR;cv.height=H*DPR;CT=W<1024?cv.getBoundingClientRect().top+scrollY:0;HL=HL||OffscreenCanvasOr(1,1);HL.width=cv.width;HL.height=cv.height;HX=HL.getContext('2d');PAT=halftonePattern(C().ink)}
function apply(){const c=C();PAT=halftonePattern(c.ink);cur=V[c.bgs[vi]];rnd=mulberry(7);cur.init()}
function drawRip(now){for(let k=RIP.length-1;k>=0;k--){const r=RIP[k],a=(now-r.t)/1100;if(a>=1){RIP.splice(k,1);continue}
  ctx.save();ctx.strokeStyle=C().ink;ctx.lineCap='round';for(let j=0;j<3;j++){const q=a-j*.12;if(q<=0)continue;const R=20+q*260;ctx.globalAlpha=(1-q)*(1-q)*.9;ctx.lineWidth=3.2-j*.7;ctx.setLineDash([.1,9+j*3]);ctx.beginPath();ctx.arc(r.x,r.y,R,0,6.2832);ctx.stroke()}ctx.restore()}}
function frame(now){const t=(now-t0)/1000,dt=Math.min(.05,(now-lt)/1000);lt=now;mouse.tv+=(mouse.trav-mouse.tv)*.08;mouse.sx+=(mouse.x-mouse.sx)*.25;mouse.sy+=(mouse.y-mouse.sy)*.25;
  if(!state.hidden&&(W<1024?scrollY<CT+H:(!state.reading||performance.now()-state.ro<1800))){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(DPR*S,0,0,DPR*S,OX*DPR,OY*DPR);ctx.textAlign='left';cur.draw(t,dt);drawRip(now)}
  if(!dead)raf=requestAnimationFrame(frame)}
const YO=()=>W<1024?scrollY-CT:0;
const RIP=[];let tS=null,relax=0;
on(window,'touchend',()=>{if(tS&&!tS.m&&performance.now()-tS.t<350&&W<1024&&tS.y<900){RIP.push({x:tS.x,y:tS.y,t:performance.now()});mouse.trav+=260}tS=null;clearTimeout(relax);relax=setTimeout(()=>{mouse.in=false;mouse.x=mouse.y=-999},1600)},{passive:true});
on(window,'touchstart',e=>{const t=e.touches[0];tS={x:(t.clientX-OX)/S,y:(t.clientY+YO()-OY)/S,cx:t.clientX,cy:t.clientY,t:performance.now(),m:false};mouse.x=(t.clientX-OX)/S;mouse.y=(t.clientY+YO()-OY)/S;if(!mouse.in){mouse.sx=mouse.x;mouse.sy=mouse.y}mouse.in=true},{passive:true});
on(window,'touchmove',e=>{const t=e.touches[0];if(tS&&Math.hypot(t.clientX-tS.cx,t.clientY-tS.cy)>10)tS.m=true;const nx=(t.clientX-OX)/S,ny=(t.clientY+YO()-OY)/S;mouse.trav+=Math.min(80,Math.hypot(nx-mouse.x,ny-mouse.y));mouse.x=nx;mouse.y=ny;mouse.in=true},{passive:true});
let lsy=scrollY;on(window,'scroll',()=>{if(W<1024)mouse.trav+=Math.min(80,Math.abs(scrollY-lsy)*.8);lsy=scrollY},{passive:true});
on(window,'pointermove',e=>{if(e.pointerType==='touch')return;const nx=(e.clientX-OX)/S,ny=(e.clientY+YO()-OY)/S;if(mouse.in)mouse.trav+=Math.min(80,Math.hypot(nx-mouse.x,ny-mouse.y));mouse.x=nx;mouse.y=ny;if(!mouse.in){mouse.sx=mouse.x;mouse.sy=mouse.y}mouse.in=true});
on(document.documentElement,'mouseleave',()=>{mouse.in=false;mouse.x=mouse.y=-999});
on(window,'resize',()=>{size();cur&&cur.init()});
Promise.all([loadImg('pong',opts.base+'pong.png'),loadImg('sil',opts.base+'sil.png'),document.fonts?document.fonts.load(`10px ${MONO}`).catch(()=>{}):0]).then(()=>{if(dead)return;size();apply();raf=requestAnimationFrame(frame)});
return {
  setReading(b){state.reading=b;if(b)state.ro=performance.now()},
  setHidden(b){state.hidden=b},
  destroy(){dead=true;cancelAnimationFrame(raf);clearTimeout(relax);offs.forEach(f=>f())},
};
}
