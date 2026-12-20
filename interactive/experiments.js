/* Pure in-page graphics. All observations and timings are synthetic. */
(() => {
'use strict';
const data=/*EXPERIMENT_DATA*/null;
const B='#185b85',T='#007d72',O='#c05b28',D='#163c53',G='#dce7ec',F='#536f80',R='#c04a48';
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const sum=a=>a.reduce((x,y)=>x+y,0), mean=a=>sum(a.map((v,i)=>v*i));
const fx=(x,d=2)=>Number(x.toFixed(d)).toString(), percent=(v,d=1)=>v>1e-12&&v<.0005?'&lt;0.05%':v>.9995&&v<1-1e-12?'&gt;99.95%':fx(100*v,d)+'%';
const line=(x,y,X,Y,c=G,w=1,a='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" '+a+'/>';
const box=(x,y,w,h,c,r=0,alpha=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" opacity="'+alpha+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.4"/>';
const text=(x,y,s,c=F,size=13,align='middle',weight=400)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+align+'" font-weight="'+weight+'">'+s+'</text>';
const path=(points,c,w=2,opt='')=>'<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" '+opt+'/>';
const svg=(w,h,s,label)=>'<svg role="img" aria-label="'+label+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>';
const legend=(...a)=>'<div class="legend">'+a.map(([c,l])=>'<span><i style="background:'+c+'"></i>'+l+'</span>').join('')+'</div>';
const stats=(...a)=>a.map(([l,v])=>'<span>'+l+'<b>'+v+'</b></span>').join('');
const hd=s=>'<div class="labhead"><strong>'+s+'</strong><button class="reset" type="button">重置</button></div>';
const range=(id,title,min,max,step=1)=>'<label>'+title+'<input type="range" class="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"><output class="'+id+'Now"></output></label>';
const buttons=(id,options)=>'<div class="choices">'+options.map(([k,v])=>'<button type="button" data-'+id+'="'+k+'">'+v+'</button>').join('')+'</div>';
const ctl=s=>'<div class="controls">'+s+'</div>';
const player='<button class="play primary" type="button">播放</button>';
const chart=(n='plot')=>'<div class="chart '+n+'"></div>';
const end='<div class="numbers"></div><div class="note"></div>';
const hooks=[];
function setup(root,html,init,render) {
  root.innerHTML=html;
  const get=s=>root.querySelector('.'+s);
  const m={...init}, put=(n,s)=>{get(n).innerHTML=s};
  let timer, raf;
  const stop=()=>{clearInterval(timer);cancelAnimationFrame(raf);timer=raf=null;if(get('play'))get('play').textContent='播放'};
  const draw=()=>render(m,get,put);
  const set=o=>{stop();Object.assign(m,o);draw()};
  const reset=()=>set(init);
  hooks.push(reset);
  get('reset').onclick=reset;
  root.querySelectorAll('input').forEach(el=>el.oninput=()=>set({[el.className]:+el.value}));
  root.querySelectorAll('button[data-choice]').forEach(el=>el.onclick=()=>set({choice:+el.dataset.choice}));
  reset();
  return {get,set,m,draw,stop,
    sequence(action,ms){get('play').onclick=()=>{if(timer){stop();return}get('play').textContent='暂停';timer=setInterval(()=>{const done=action(m);draw();if(done)stop()},ms)}},
    animate(action){get('play').onclick=()=>{if(raf){stop();return}get('play').textContent='暂停';let prev=0;
      const next=t=>{const dt=prev?Math.min(t-prev,100):0;prev=t;action(m,dt);draw();raf=requestAnimationFrame(next)};
      raf=requestAnimationFrame(next)}}
  };
}
function value(get,id,v,label){
  get(id).value=v;get(id+'Now').textContent=label;
}
function select(root,id,key) {
  root.querySelectorAll('[data-'+id+']').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset[id]===key)));
}
function newell(root) {
 const s=setup(root,hd('一辆车的两种坐标')+ctl(player+range('clock','物理时刻',0,12,.1))+
   '<div class="plotpair">'+chart('space')+chart('coord')+'</div>'+end,{clock:4.5},(m,get,put)=>{
   const t=m.clock,n=t<4.5?12-2*t:t<=10.5?3:24-2*t,u=t+n*.5;
   value(get,'clock',t,fx(t,1)+' 秒');
   function plot(right){
     const X=a=>40+22.8*a,Y=z=>198-12.6*z;
     let g=text(18,22,right?'Newell 坐标 · 位置格':'物理坐标 · 距停止线（米）',D,14,'start',600);
     for(let j=0;j<=12;j+=3){
       g+=line(40,Y(j),325,Y(j))+text(34,Y(j)+4,right?j:7.5*j,F,12,'end');
       g+=line(X(j),40,X(j),198)+text(X(j),217,j);
     }
     g+=text(181,238,right?'投影时刻 u（秒）':'实际时刻 t′（秒）',F,12);
     if(!right)g+=line(X(4.5),Y(3),X(6),Y(0),F,1.3,'stroke-dasharray="4 3"');
     const pts=right?[[6,12],[6,3],[12,3],[12,0]]:[[0,12],[4.5,3],[10.5,3],[12,0]];
     for(let i=1;i<4;i++)g+=path(pts.slice(i-1,i+1).map(([a,b])=>[X(a),Y(b)]),i===2?O:B,3.7);
     const x=X(right?u:t),y=Y(n);
     g+=line(x,y,x,198,T,1.6,'stroke-dasharray="3 3"')+dot(x,y,6,T);
     g+=text(pts[1][0]*22.8+48,Y(3)-10,'A',O,13,'start')+text(X(pts[2][0])-8,Y(3)-10,'B',O,13,'end');
     return svg(348,248,g,right?'停止线投影时刻和空间格号':'同一轨迹在真实时间中的位置');
   }
   put('space',plot(false));put('coord',plot(true));
   put('numbers',stats(['距停止线',fx(n*7.5,1)+' 米'],['投影时刻 u',fx(u,1)+' 秒'],['空间格号 n',fx(n,1)]));
   put('note',t<4.5?'接近路口。实际时钟在走，自由流投影时刻保持为 6 秒。':t<10.5?'正在等待。车辆停在第 3 格，两个时钟以相同速度前进。':'恢复自由行驶。投影时刻保持为 12 秒，累计损失 6 秒。');
 });
 s.animate((m,dt)=>{m.clock=(m.clock+dt/1000)%12.2;if(m.clock>12)m.clock=0});
}
function binomial(n,p) {
 let d=[1];
 for(let i=0;i<n;i++)d=seq(i+2,k=>(1-p)*(d[k]||0)+p*(d[k-1]||0));
 return d;
}
function pts(root) {
 const buttonsR=buttons('r',[[3,'6 步'],[6,'12 步'],[12,'24 步'],[18,'36 步'],[24,'48 步']]);
 const s=setup(root,hd('从一条轨迹到概率时空图')+ctl(buttonsR)+
 ctl(buttons('angle',[[0,'Newell 坐标'],[100,'物理时空图']])+range('tilt','坐标变换',0,100))+

 ctl(range('prob','红灯到达概率',5,95,5)+range('slot','选中步',1,24))+
 ctl(player+'<button type="button" class="draw">换一组到达</button><button type="button" class="sample">隐藏样本轨迹</button>')+
 legend([B,'行驶概率'],[T,'等待概率'],[O,'同一组到达的实际轨迹'])+
 chart()+end,{red:12,prob:50,slot:12,seed:17,sample:true,tilt:0},(m,get,put)=>{
   const r=m.red,p=m.prob/100,t=m.slot;
   get('slot').max=2*r;value(get,'slot',t,t+' / '+2*r);value(get,'prob',m.prob,m.prob+'%');
   select(root,'r',r);get('sample').textContent=m.sample?'隐藏样本轨迹':'叠加样本轨迹';
   // alpha=1 is physical time in seconds, x = 2i - 7.5 n / 15.
   // alpha in (0,1) is a continuous change of display coordinates only.
   const alpha=m.tilt/100, start=2-.5*alpha*(r+1), duration=4*r-start;
   const S=sec=>40+(sec-start)*454/duration;
   const X=(i,n=0)=>S(2*i-alpha*n*.5),Y=k=>288-228*k/(r+1);
   const axis=alpha===0?'自由流到达时标（步）':alpha===1?'物理时刻（秒）':'过渡时标（秒）';
   value(get,'tilt',m.tilt,m.tilt+'%');
   select(root,'angle',m.tilt);
   const W=704,H=338,wide=Math.max(1.8,Math.min(6.3,84/r));
   let g=text(248,24,'底部灯带 · 停止线',F,13,'start')+text(38,24,alpha===1?'上游距离（米）':'空间格号 n',D,14,'start',600)+text(516,24,'第 '+t+' 步 · 队量分布',D,14,'start',600);
   g+=line(X(t,r+1),Y(r+1),X(t),Y(0),'#fceacb',8);
   const hist=seq(r+1,j=>binomial(j,p)),surv=(j,k)=>sum(hist[j].slice(k));
   const values=seq(r+1,k=>k===0?1-surv(Math.min(r,t),Math.max(0,t-r)+1):hist[Math.min(r,t)][k+Math.max(0,t-r)]||0);
   const tick=Math.max(1,Math.ceil(r/6));
   for(let j=0;j<=r;j+=tick)g+=line(40,Y(j),494,Y(j))+text(30,Y(j)+4,alpha===1?7.5*j:j,F,alpha===1?11.5:13,'end');
   for(let i=1;i<=2*r;i++){
     g+=line(X(i,r+1),Y(r+1),X(i),Y(0),'#edf2f5',.7);
     if(i===1||i===2*r||i%tick===0)g+=text(X(i),311,alpha===0?i:2*i,F,r>=12?12:14);
     const dx=454*.88/duration;
     g+=box(X(i)-dx,293,2*dx,5,i<=r?R:T,1.5);
   }
   if(start<=-1.5)g+=text(40,311,fx(start,1),F,11,'middle');
   if(alpha===1&&start<0)g+=line(S(0),54,S(0),292,F,1,'stroke-dasharray="3 4"');
   for(let i=1;i<=2*r;i++){
     const g0=Math.max(0,i-r);
     for(let k=1;k<=r+1;k++){
       // During red, reach edge k -> k-1 iff final rank < k.
       const move=i<=r?p*(1-surv(i-1,k-1)):(k<=g0?surv(r,g0):0);
       const hold=(k>g0&&i<2*r)?surv(Math.min(i,r),k):0;
       if(move>1e-6)g+=line(X(i,k),Y(k),X(i,k-1),Y(k-1),B,wide,'opacity="'+move+'"');
       if(hold>1e-6)g+=line(X(i,k),Y(k),X(i+1,k),Y(k),T,wide,'opacity="'+hold+'"');
     }
   }
   let seed=m.seed,j=0,observed=0;
   for(let i=1;i<=r;i++){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;
     if(seed/4294967296>=p)continue;
     j++;
     if(t>=i&&t<r+j)observed++;
     if(m.sample)g+=path([[X(i,r+1),Y(r+1)],[X(i,j),Y(j)],[X(r+j,j),Y(j)],[X(r+j),Y(0)]],O,r>=12?1.35:2.2,'opacity=".92"');
   }
   const max=Math.max(...values),dy=223/(r+1);
   for(let k=0;k<=r;k++){
     const y=282-(k+.5)*dy;
     if(k%tick===0||r<=12)g+=text(543,y+4,k,F,12,'end');
     g+=box(551,y-Math.min(9,dy*.37),Math.max(0,89*values[k]/max),Math.min(18,dy*.74),B,1.5);
     if(values[k]>.004&&(r<=12||k%2===0))g+=text(650,y+4,fx(values[k],3),D,12,'start');
   }
   g+=text(265,334,axis)+text(610,310,'队量（辆）与概率',F,13);
   put('plot',svg(W,H,g,'红绿灯、概率时空图与当前队量分布'));
   put('numbers',stats(['选中步的平均队量',fx(mean(values),3)+' 辆'],['空队概率',percent(values[0])],['整周期平均延误',fx(r+1+(r-1)*p)+' 秒/辆']));
   put('note','每步 2 秒。'+(m.sample?'这一次共到达 '+j+' 辆，选中步还在等待 '+observed+' 辆。':'颜色深浅表示概率。')+(alpha===0?'拖动坐标变换，观察橙色轨迹从竖直变为倾斜。':alpha===1?'每格 7.5 米，自由流速度 15 米/秒。浅黄色斜带仍沿同一投影时刻读取队量。':'过渡图每向上游一格，横坐标左移 '+fx(.5*alpha,3)+' 秒。'));
 });
 let tween=0;
 const cancel=()=>cancelAnimationFrame(tween);
 root.addEventListener('pointerdown',cancel);
 root.addEventListener('input',cancel);
 window.addEventListener('beforeprint',cancel);
 root.querySelectorAll('[data-angle]').forEach(btn=>btn.onclick=()=>{
   cancel();s.stop();
   const initial=s.m.tilt,target=+btn.dataset.angle,start=performance.now();
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){s.set({tilt:target});return}
   function change(t){
     const u=Math.min(1,Math.max(0,(t-start)/730));
     s.set({tilt:Math.round(initial+(target-initial)*u*u*(3-2*u))});
     if(u<1)tween=requestAnimationFrame(change);
   }
   tween=requestAnimationFrame(change);
 });
 root.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>s.set({red:+b.dataset.r,slot:+b.dataset.r}));
 s.get('draw').onclick=()=>s.set({sample:true,seed:s.m.seed+104729});
 s.get('sample').onclick=()=>s.set({sample:!s.m.sample});
 s.sequence(m=>{m.slot=m.slot%(2*m.red)+1;return m.slot===2*m.red},330);
}
function filter(root) {
 setup(root,hd('只看见第三步到达的一辆车')+ctl(range('phi','上报概率 φ',5,95,5)+buttons('choice',[[0,'只看时刻'],[1,'位置有误差'],[2,'精确第 2 格']]))+
 chart()+end,{phi:50,choice:1},(m,get,put)=>{
   const p=m.phi/100,q=(1-p)/(2-p),prior=[.125,.375,.375,.125],obs=[0,(1-q)**2,2*q*(1-q),q*q];
   const w=obs.map((v,i)=>v*(i===2?.8:.2));
   const post=m.choice===1?w.map(v=>v/sum(w)):m.choice===2?[0,0,1,0]:obs;
   value(get,'phi',m.phi,m.phi+'%');select(root,'choice',m.choice);
   let g='';
   [prior,obs,post].forEach((values,j)=>{
     const x=8+j*232,c=[B,T,O][j];
     g+=text(x+112,28,['只知道到达规律','再看报告时刻','当前采用的证据'][j],c,16,'middle',600);
     g+=line(x+10,182,x+214,182);
     values.forEach((v,k)=>{
       const X=x+39+k*48,h=v*120;
       g+=box(X-15,182-h,30,h,c,3)+text(X,174-h,fx(v,3),D,13)+text(X,203,k);
     });
     g+=text(x+112,230,'平均 '+fx(mean(values),3)+' 辆',c,14);
   });
   put('plot',svg(704,244,g,'红灯末队长为零至三辆的先验与后验分布'));
   put('numbers',stats(['无报告时仍有到达',percent(q)],['绿灯一步后清空',percent(post[1])],['两步内清空',percent(post[1]+post[2])]));
   put('note','横轴为队量，柱高为概率。'+['未加入位置证据，后两幅图相同。','位置报告在第 2 格附近，三种真实位置的似然分别为 0.2、0.8、0.2。','理想观测给出了刚到达车辆的准确队尾格号。'][m.choice]);
 });
}
function uq(root){
 setup(root,hd('数据量与观测内容')+ctl(buttons('choice',[[20,'20 周期'],[80,'80 周期'],[320,'320 周期']]))+
 '<div class="plotpair">'+chart('counts')+chart('rank')+'</div>'+end,{choice:80},(m,get,put)=>{
  select(root,'choice',m.choice);
  const a=data.grids[m.choice+'-0'],b=data.grids[m.choice+'-1'];
  function view(z,label){
   const x=i=>51+5*i,y=i=>277-5*i;
   let g=text(174,22,label,D,15,'middle',600)+box(48,34,250,246,'#f0f5f6');
   z.heat.forEach((v,i)=>{if(v)g+=box(x(Math.floor(i/49)),y(i%49)-4,5.1,5.1,B,0,Math.sqrt(v/255))});
   for(let k=0;k<=5;k++){
     g+=text(48+50*k,297,fx(k/5),F,12)+text(40,283-49*k,fx(k/5),F,12,'end');
   }
   const tx=x(24)+2.5,ty=279-250*.15;
   g+=line(tx-7,ty,tx+7,ty,O,2.4)+line(tx,ty-7,tx,ty+7,O,2.4);
   g+=text(174,319,'每步到达概率 a',D,13)+text(20,25,'φ',D,16);
   g+=text(172,345,'a　'+fx(z.a[0],3)+'　['+z.a.slice(1).join(', ')+']',D,14)+text(172,367,'φ　'+fx(z.phi[0],3)+'　['+z.phi.slice(1).join(', ')+']',D,14);
   return svg(342,381,g,label+'的参数联合后验');
  }
  put('counts',view(a,'只看报告数'));put('rank',view(b,'增加最后一辆报告车的排位'));
  put('numbers',stats(['累计报告',b.reports+' 辆'],['排位推断的 a',percent(b.a[0])],['排位推断的 φ',percent(b.phi[0])]));
  put('note','橙色十字为真值 (0.50, 0.15)。颜色按各自峰值归一，图下为后验均值与 90% 等尾可信区间。切换周期数使用同一条合成记录的不同长度。');
 });
}
function corridor(root) {
 const s=setup(root,hd('移动下游绿灯，观察同一车队')+
   ctl(buttons('choice',[[1,'早开 2 步'],[3,'车队直通'],[5,'晚开 2 步']]))+
   ctl(range('start','下游开绿',0,8)+range('rate','A 到达概率',10,100,5))+
   ctl(player+range('time','回放时刻',0,16,.05))+
   '<div class="track"></div>'+legend([T,'有效绿灯'],[R,'红灯'],[B,'右图实线 · 整队传播'],[O,'右图虚线 · 独立传播'])+
   '<div class="plotpair">'+chart('paths')+chart('delay')+'</div>'+end,
   {start:1,rate:65,time:6,choice:1},(m,get,put)=>{
   select(root,'choice',m.start);
   value(get,'start',m.start,2*m.start+' 秒');value(get,'rate',m.rate,m.rate+'%');value(get,'time',m.time,fx(m.time*2,1)+' 秒');
   const b=m.start,u=m.time,sets=data.offsets[m.rate];
   // Follow one entire trip, even across the cycle boundary. Time is in slots.
   const cars=[];let served=-100, rank=0;
   {
     for(let i=0;i<3;i++){
       const t=i,arr=t+3;
       let d=Math.max(arr,served+1);
       const first=b+Math.floor((d-b)/12)*12;
       if(d>=first+4)d=first+12;
       rank=d===arr?0:(d===served+1?rank+1:1);
       // A compact stopped platoon has a 7.5 m spacing at 15 m/s.
       // Both views use these same physical stop and release times.
       const advance=rank*.25;
       cars.push({t,arr,d,i,enter:arr-advance,leave:d-advance,advance});served=d;
     }
   }
   const gA=u%12<4,gB=u%12>=b&&u%12<b+4;
   let road=box(4,42,690,50,'#e6edf0',7)+line(5,67,695,67,'#fff',2,'stroke-dasharray="12 8"');
   for(const [x,name,green] of [[92,'A　上游',gA],[548,'B　下游',gB]]){
     road+=text(x,22,name,D,15,'middle',600)+box(x-2,42,4,50,'#fff')+box(x-15,28,30,9,green?T:R,4);
   }
   road+=text(315,26,'自由行驶时间 6 秒',F,14);
   let markers="";
   for(const car of cars){
     if(u<car.t-.55||u>car.d+1.2)continue;
     const x=548+152*(u<car.enter?u-car.arr:u<car.leave?-car.advance:u-car.d);

     if(x<0||x>728)continue;
     const c=[B,'#3591a2','#705798'][car.i];
     const screenY=64+(548-x)*134/456;
     if(screenY<=198&&screenY>35)markers+=dot(0,screenY,4,c);
     road+=box(x-30,57,30,19,c,5)+box(x-11,60,5,13,'#d7eef2',1)+box(x-27,61,4,11,'#cce2e6',1)+box(x-4,59,3,4,'#ffd689',1)+box(x-4,70,3,4,'#ffd689',1);
   }
   road+=text(12,113,'示意车队 · 固定三辆',F,14,'start')+text(686,113,gB?'B 放行':'B 红灯',gB?T:R,14,'end',600);
   put('track',svg(704,124,road,'上游与下游信号、三辆车的位置'));
   if(root.dataset.last===b+'-'+m.rate){
     get('paths').querySelector('.now').setAttribute('transform','translate('+(41+u*17.5)+' 0)');
     get('paths').querySelector('.cars').innerHTML=markers;
     return;
   }
   root.dataset.last=b+'-'+m.rate;
   const X=t=>41+17.5*t;
   let g=text(170,22,'三辆车的时空轨迹',D,15,'middle',600);
   for(const [y,start,name] of [[198,0,'A'],[64,b,'B']]){
     g+=text(23,y+5,name,D,15)+line(41,y,321,y,R,5);
     for(const t of [start,12+start]) if(t<16)g+=line(X(t),y,X(Math.min(t+4,16)),y,T,6);
   }
   for(let t=0;t<=16;t+=2)g+=line(X(t),70,X(t),193)+text(X(t),221,t*2,F,12);
   g+=line(X(12),36,X(12),205,'#7f94a0',1.3,'stroke-dasharray="4 3"');
   for(const car of cars){
     const c=[B,'#3591a2','#705798'][car.i];
     const stopY=64+134*car.advance/3;
     const xy=[[X(car.t),198],[X(car.enter),stopY],[X(car.leave),stopY],[X(car.d),64],[X(car.d+1),64-134/3]];
     g+='<g class="car-path" data-at="'+car.arr+'" data-cross="'+car.d+'">'+
        path(xy,c,2.4,'clip-path="url(#road-clip)"')+dot(X(car.d),64,3.3,c)+'</g>';
   }
   g='<defs><clipPath id="road-clip"><rect x="41" y="35" width="281" height="168"/></clipPath></defs>'+g+'<g class="now" transform="translate('+X(u)+' 0)">'+line(0,40,0,202,O,1.8,'stroke-dasharray="4 3"')+'<g class="cars">'+markers+'</g></g>';
   put('paths',svg(344,252,g+text(180,243,'时刻（秒） · 灰虚线为周期界',F,13),'两路口轨迹，横线为停止等待'));
   const xx=j=>41+34*j,top=Math.max(12, ...sets.flat().map(z=>z.delay)),yy=v=>201-v*151/top;
   let z=text(172,22,'下游平均延误（秒/辆）',D,15,'middle',600)+box(xx(b)-7,41,14,160,'#def0ec',3);
   for(let h=0;h<=12;h+=3)z+=line(41,yy(h),313,yy(h))+text(31,yy(h)+4,h,F,12,'end');
   for(let i=0;i<9;i++)z+=text(xx(i),221,2*i,i===b?T:F,13);
   sets.forEach((rows,k)=>{
     const c=k?O:B;
     z+=path(rows.map((v,i)=>[xx(i),yy(v.delay)]),c,k?2.2:3.2,k?'stroke-dasharray="4 4"':'');
     rows.forEach((v,i)=>{z+=dot(xx(i),yy(v.delay),i===b?5:3,c)});
   });
   put('delay',svg(344,252,z+text(175,243,'B 开绿时刻（秒）',F,13),'两个传播假设下的期望延误曲线'));
   const joint=sets[0][b],ind=sets[1][b];
   put('numbers',stats(['整队传播',joint.delay.toFixed(2)+' 秒/辆'],['独立传播',ind.delay.toFixed(2)+' 秒/辆'],['周期末有余队',percent(joint.residual)]));
   put('note','三车通过 B 的时刻依次为 '+cars.map(car=>car.d*2).join('、')+' 秒。B 在第 '+2*b+' 秒开绿，持续 8 秒。'+(b===3?'两种计算都预测直通，延误为零。':'两种预测相差 '+Math.abs(joint.delay-ind.delay).toFixed(3)+' 秒/辆。')+'独立传播预测的周期末余队概率为 '+percent(ind.residual)+'。');
 });
 root.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>s.set({start:+btn.dataset.choice,time:0}));
 s.animate((m,dt)=>{m.time=(m.time+dt/850)%16});
}
function advance(dist,a,green){
  const out=Array(dist.length+(green?0:1)).fill(0);
  dist.forEach((p,k)=>{
    out[Math.max(0,k-green)]+=p*(1-a);
    out[k+1-green]+=p*a;
  });
  return out;
}
function realtime(root){
 const s=setup(root,hd('逐步看见一支队列')+ctl(range('phi','车辆上报比例',0,100,5)+range('time','观测到第',1,32))+
 ctl(player+'<button type="button" class="prev">退一步</button><button type="button" class="next">进一步</button><button type="button" class="truth">隐藏真值</button><button type="button" class="redraw">换个周期</button>')+
 legend([D,'真实队量'],[T,'滤波均值'],['#c1e0df','10% 至 90% 分位区间'],[O,'收到报告'])+chart()+end,
 {phi:10,time:10,truth:true,seed:23},(m,get,put)=>{
   const phi=m.phi/100,a=.55,q=a*(1-phi)/(1-a*phi);
   let seed=m.seed,count=0,p=[1],reports=0;
   const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
   const rows=seq(32,i=>{
     const red=i<16,car=red&&rng()<a,report=red&&rng()<phi&&car;
     count=Math.max(0,count+Number(car)-Number(!red));
     if(report){p=Array(count+1).fill(0);p[count]=1;if(i<m.time)reports++}
     else p=advance(p,red?q:0,+!red);
     function quantile(alpha){let z=0;return p.findIndex(x=>(z+=x)>=alpha)}
     return {count,report,y:mean(p),lo:quantile(.1),hi:quantile(.9),p0:p[0]};
   });
   value(get,'phi',m.phi,m.phi+'%');value(get,'time',m.time,m.time+' 步');
   get('truth').textContent=m.truth?'隐藏真值':'显示真值';
   get('prev').disabled=m.time<=1;get('next').disabled=m.time>=32;
   const X=t=>39+t*20.1,Y=n=>241-12.5*n;
   let g=box(39,244,322,5,R,1)+box(361,244,321,5,T,1)+text(199,19,'红灯',R)+text(521,19,'绿灯',T);
   for(let k=0;k<=16;k+=4)g+=line(39,Y(k),682,Y(k))+text(30,Y(k)+4,k,F,13,'end');
   for(let k=0;k<=32;k+=4)g+=text(X(k),264,k,F,13);
   g+=text(357,281,'时间步',F,13)+text(18,20,'辆',F);
   const seen=rows.slice(0,m.time);
   const points=(arr,key)=>[[X(0),Y(0)],...arr.map((v,i)=>[X(i+1),Y(v[key])])];
   g+=path([...points(seen,'hi'),...points(seen,'lo').reverse()],'none',0).replace('fill="none"','fill="#cbe7e6"');
   if(m.truth)g+=path(points(rows,'count'),D,2.2,'stroke-dasharray="5 3"');
   g+=path(points(seen,'y'),T,3.3);
   seen.forEach((v,i)=>{if(v.report)g+=line(X(i+1),34,X(i+1),240,O,1.5,'stroke-dasharray="4 3"')+dot(X(i+1),Y(v.y),5,O)});
   const v=seen.at(-1);
   g+=line(X(m.time),34,X(m.time),242,F,1.4)+dot(X(m.time),Y(v.y),5,v.report?O:T);
   put('plot',svg(704,290,g,'真实排队、实时估计与离散分位区间'));
   put('numbers',stats(['收到报告',reports+' 辆'],['估计队量',fx(v.y)+' 辆'],['10% 至 90% 分位数',v.lo+' 至 '+v.hi+' 辆']));
   put('note',v.report?'刚到达的样本车停在第 '+v.count+' 格。在红灯且位置准确的设定下，此刻队量完全确定。':m.time<=16?'本步未上报。条件到达概率为 '+percent(q)+'。':'已转为绿灯。当前清空概率为 '+percent(v.p0)+'，后续没有新增到达。');
 });
 s.get('prev').onclick=()=>s.set({time:s.m.time-1});
 s.get('next').onclick=()=>s.set({time:s.m.time+1});
 s.get('truth').onclick=()=>s.set({truth:!s.m.truth});
 s.get('redraw').onclick=()=>s.set({seed:s.m.seed+104729});
 s.sequence(m=>{m.time=m.time%32+1;return m.time===32},430);
}
function carry(root){
 setup(root,hd('余队会怎样积累')+ctl(range('rate','每个红灯步到达概率',5,95,5)+range('green','每周期绿灯步数',1,4))+
 legend([B,'红灯末'],[O,'绿灯末'])+chart()+end,{rate:50,green:2},(m,get,put)=>{
  const a=m.rate/100;
  value(get,'rate',m.rate,m.rate+'%');value(get,'green',m.green,m.green+' 步');
  let p=[1];
  const series=seq(16,i=>{
    for(let t=0;t<3;t++)p=advance(p,a,0);
    const peak=mean(p);
    for(let t=0;t<m.green;t++)p=advance(p,0,1);
    return {peak,last:mean(p),unclear:1-p[0]};
  });
  const max=Math.max(2,Math.ceil(series.at(-1).peak)),Y=v=>205-168*v/max;
  let g=text(19,19,'辆',F,13);
  for(let j=0;j<=4;j++)g+=text(38,Y(j*max/4)+5,fx(j*max/4),F,13,'end')+line(43,Y(j*max/4),684,Y(j*max/4));
  series.forEach((r,i)=>{
    const x=54+i*40;
    g+=box(x,Y(r.peak),13,205-Y(r.peak),B,2)+box(x+14,Y(r.last),13,205-Y(r.last),O,2)+text(x+13,224,i+1);
  });
  put('plot',svg(704,252,g+text(365,244,'周期序号'),'连续十六个周期的红灯末与绿灯末期望队量'));
  put('numbers',stats(['每周期到达均值',fx(3*a)+' 辆'],['首轮未清空',percent(series[0].unclear)],['第 16 轮未清空',percent(series.at(-1).unclear)]));
  put('note',3*a<m.green?'平均需求低于服务能力。有限次数的计算只能显示接近稳态的过程。':3*a>m.green?'平均需求超过服务能力。队列持续增长，无法假设周期间具有相同的起始分布。':'平均需求与服务能力相同，仍有到达波动，不能据此假定稳定。');
 });
}

function moment(root) {
 setup(root,hd('用平均延误寻找渗透率')+
  ctl(range('rate','每步上报率',2,40)+range('obs','平均延误',4.1,6,.05))+
  ctl(range('phi','假设渗透率',2,100)+'<button type="button" class="fit primary">匹配延误</button>')+
  legend([B,'给定上报率的模型延误'],[O,'观测平均延误'],[T,'当前候选值'])+chart()+end,
  {rate:10,obs:5,phi:30},(m,get,put)=>{
   m.phi=Math.max(m.rate,m.phi);
   const h=m.rate/100,phi=m.phi/100,p=h/phi,d=4+2*p;
   const match=h*2/(m.obs-4);
   value(get,'rate',m.rate,m.rate+'%');value(get,'obs',m.obs,fx(m.obs)+' 秒');
   get('phi').min=m.rate;get('phi').step=.01;
   value(get,'phi',m.phi,fx(m.phi,2)+'%');
   const X=x=>57+x*602,Y=y=>215-83*(y-4);
   let g=text(53,22,'平均延误（秒/辆）',D,14,'start',600);
   for(let v=4;v<=6;v+=.5)g+=line(57,Y(v),659,Y(v))+text(48,Y(v)+4,v,F,13,'end');
   g+=box(57,49,602*h,166,'#f3e7da',0,.65);
   for(let k=0;k<=10;k++)g+=text(X(k/10),235,k*10+'%',F,13);
   g+=path(seq(240,i=>{const x=h+(1-h)*i/239;return [X(x),Y(4+2*h/x)]}),B,3)+
      line(57,Y(m.obs),659,Y(m.obs),O,2,'stroke-dasharray="6 3"')+
      line(X(phi),Y(d),X(phi),215,T,2)+dot(X(phi),Y(d),6,T)+text(363,258,'候选渗透率 φ',D,14);
   if(match<=1+1e-9)g+=dot(X(Math.min(1,match)),Y(m.obs),4,O);
   put('plot',svg(704,269,g,'理论平均延误曲线与观测值的交点'));
   put('numbers',stats(['还原到达概率',percent(p)],['模型平均延误',fx(d,3)+' 秒/辆'],['匹配的渗透率',match>1+1e-9?'无可行解':percent(match)]));
   get('fit').disabled=match>1+1e-9;
   put('note',match>1+1e-9?'即使全部车辆上报，模型延误仍偏大。检查代表性、时钟或模型假设。':'浅色区域要求到达概率超过 1，不能取。两条线的交点同时满足上报率和平均延误。');
 });
 // Keep the candidate feasible when observations change.

 root.querySelector('.rate').addEventListener('input',()=>{
   const el=root.querySelector('.phi');
   el.dispatchEvent(new Event('input'));
 });
 root.querySelector('.fit').onclick=()=>{
   const input=c=>root.querySelector('.'+c);
   input('phi').value=2*input('rate').value/(input('obs').value-4);
   input('phi').dispatchEvent(new Event('input'));
 };
}

/*ARTERIAL*/
const labs={offsetSearch,arterial,newell,pts,carry,moment,filter,realtime,uq,corridor};
document.querySelectorAll('[data-experiment]').forEach(root=>labs[root.dataset.experiment](root));
window.addEventListener('beforeprint',()=>hooks.forEach(reset=>reset()));
})();
