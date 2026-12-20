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
function pts(root) {
 const theory=queueDiagram(4,6,seq(10,i=>opportunities.includes(i+1)?.5:0),4);
 const observed=data.cycles.map(a=>queueDiagram(4,6,a,4));
 const empirical=theory.map((row,i)=>{
   const result={t:i+1};
   for(const k of ['enter','exit','wait','total']){
     result[k]=seq(k==='total'?3:5,j=>sum(observed.map(h=>h[i][k][j]||0))/observed.length);
   }
   result.q=mean(result.total);return result;
 });
 const s=setup(root,hd('单路口概率时空图')+'<div class="fine">初始空队。第 1、3、5、10 步各有一次独立的到达机会。每个绿灯步最多放行一辆。</div>'+
   ctl(buttons('source',[[0,'模型预测'],[1,'80 周期聚合']])+
     buttons('view',[[0,'Newell 坐标'],[1,'物理时空图']]))+
   ctl(range('slot','查看步号',1,10)+player)+
   legend([B,'行驶概率'],[T,'等待概率'])+chart()+end,
   {source:0,slot:5,view:1},(m,get,put)=>{
   const r=2,t=m.slot,n=4,L=10,physical=m.view===1;
   value(get,'slot',t,t+' / 10');select(root,'source',m.source);select(root,'view',m.view);
   const rows=m.source?empirical:theory;
   const values=rows[t-1].total;
   const start=0,duration=2*L+.2;
   const S=sec=>47+(sec-start)*445/duration;
   const X=(i,k=0)=>S(2*i-(physical?k*.5:0)),Y=k=>274-222*k/n;
   const wide=Math.max(1.8,Math.min(6.3,85/r)),tick=Math.ceil(L/12);
   let g=text(45,24,physical?'上游距离（米）':'空间格号 n',D,14,'start',600)+
     text(488,24,'停止线 · 底部灯带',F,12,'end')+text(607,24,'第 '+t+' 步 · 排队分布',D,14,'middle',600);
   for(let j=0;j<=n;j+=tick)g+=line(47,Y(j),492,Y(j))+text(39,Y(j)+4,physical?7.5*j:j,F,12,'end');
   if(start<=0)g+=text(S(0),307,'0',F,12);
   for(const row of rows){
     const i=row.t;
     if(tick===1||i%tick===0||i===L) {
       g+=line(X(i),52,X(i),274,'#e4edf1',.85)+text(X(i),307,physical?2*i:i,F,12);
     }
     const prev=i===1&&!physical?47:X(i-1);
     g+=box(prev+.45,280,X(i)-prev-.9,5,i<=4?R:T,.6);
     for(let k=1;k<=n;k++){
       const move=row.enter[k]+row.exit[k],hold=row.wait[k];
       if(move>1e-6)g+=line(X(i,k),Y(k),X(i,k-1),Y(k-1),B,wide,'opacity="'+move+'"');
       if(hold>1e-6)g+=line(X(i,k),Y(k),X(i+1,k),Y(k),T,wide,'opacity="'+hold+'"');
     }
   }
   g+='<path fill="'+D+'" d="M'+X(t)+' 286l-4 6h8z"/>';
   const max=Math.max(...values),peak=values.indexOf(max),dy=225/(r+1);
   for(let k=0;k<=r;k++){
     const y=277-(k+.5)*dy,v=values[k]||0;
     if(k%tick===0||r<=12||k===r)g+=text(536,y+4,k,F,12,'end');
     g+=box(545,y-Math.min(9,dy*.37),87*v/max,Math.min(18,dy*.74),B,1.5);
     if(v>.0005&&(r<=14||(k-peak)%2===0))g+=text(642,y+4,fx(v,3),D,12,'start');
   }
   g+=text(270,330,physical?'物理时刻（秒）':'投影时刻（步）')+text(603,307,'车辆数与概率',F,13);
   put('plot',svg(704,338,g,'停止线信号、概率时空图与第 '+t+' 步的队量分布'));
   put('numbers',stats(['第 '+t+' 步平均排队',fx(mean(values),3)+' 辆'],['空队概率',percent(values[0])],['整周期平均延误',fx(2*sum(rows.map(row=>row.q))/sum(rows.map(row=>row.exit[1])))+' 秒/辆']));
   put('note',(m.source?'用 80 轮完整合成轨迹逐段统计，有限样本会有波动。':'到达概率 50%，深色表示较高概率。')+
     (physical?'停车位置每向上游移一格，物理时刻提前 0.5 秒。右图仍按投影步号取值。':'灯带下的三角标记对应右图所选的投影步号。'));
 });
 root.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>s.set({source:+b.dataset.source}));
 root.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>s.set({view:+btn.dataset.view}));
 s.sequence(m=>{m.slot=m.slot%10+1;return m.slot===10},400);
}

const cycleLink={choice:3,replay:null};
function filter(root) {
 const labels=['未收到报告','直接通过','停在第 2 格','停在第 3 格'];
 const {prior,events}=opening(data.history.a,data.history.phi);
 const mini=(i)=>{
   const X=t=>22+6.9*t,Y=d=>95-d*.83;
   let z='';
   for(let k of [0,45,90])z+=line(22,Y(k),160,Y(k))+text(12,Y(k)+4,k,F,10);
   for(let t=0;t<=20;t+=5)z+=line(X(t),20,X(t),95)+text(X(t),113,t,F,10);
   z+=box(22,97,55.2,3,R)+box(77.2,97,82.8,3,T);
   const track=data.cases[i].probes[0],obs=track&&observe(track,5).event;
   if(!obs)z+=box(44,44,96,23,'#eef2f5',3)+text(92,60,'未观测到轨迹',F,12);
   else{
     const [t,n]=obs;
     const first=track.find(([s,x])=>x===n*7.5);
     const leave=track.findLast(([s,x])=>x===n*7.5);
     const pts=[track[0],first,leave,track.at(-1)].map(([s,x])=>[X(s),Y(x)]);
     z+=path(pts.slice(0,2),B,2.7);
     if(n){
       const now=[X(10),pts[1][1]];
       z+=path([pts[1],now],T,3.5);
       z+=path([now,...pts.slice(2)],F,1.6,'stroke-dasharray="3 2"');
     }
     z+=dot(...pts[1],3.8,O);
   }
   return svg(168,122,z,labels[i]);
 };
 const cards=events.map((ev,i)=>'<button type="button" data-choice="'+i+'"><strong>'+labels[i]+'</strong>'+mini(i)+
    '<small>第 '+data.cases[i].id+' 周期</small><span>'+['1 − aφ','aφ · p₀','aφ · p₁','aφ · p₂'][i]+'</span><b>'+percent(ev.likelihood,2)+'</b></button>').join('');
 setup(root,hd('开绿后第一步的轨迹观测与状态推断')+
   '<div class="fine">第 1、3 步有来车机会，前四步均无报告。用 80 个周期估计的参数 a = 42.4%、φ ≈ 23.58% 回放。开绿前，队中有 0、1、2 辆的概率 p₀、p₁、p₂ 分别为 '+prior.slice(0,3).map(v=>percent(v,2)).join('、')+'。</div>'+
   '<div class="events">'+cards+'</div><div class="observation"></div>'+chart()+end+'<a class="follow" href="#realtime">沿用这条观测，查看逐步估计 →</a>',
   {choice:3},(m,get,put)=>{
     const i=m.choice,ev=events[i];
     cycleLink.choice=i;
     if(cycleLink.replay)cycleLink.replay();
     select(root,'choice',i);
     const explanation=[
       '无报告可能源于没有到达，也可能有车到达但未上报。本步若有车等待，可放行一辆。',
       '车辆直接过线，说明到达前队列为空。该车用掉本步的放行机会，步末仍为空队。',
       '停在第 2 格表明前方有 1 辆。加上报告车共 2 辆，本步放走 1 辆，步末剩 1 辆。',
       '停在第 3 格表明前方有 2 辆。加上报告车共 3 辆，本步放走 1 辆，步末剩 2 辆。'
     ];
     put('observation',explanation[i]+'<br>本步观测的条件概率为 '+(i===0?'1 − 10%':('10% × '+percent(prior[i-1],2)))+' = '+percent(ev.likelihood,3)+'。');
     let z='';
     const first=[...prior],pred=[0,0,0];
     for(const e of events)e.post.slice(0,3).forEach((v,k)=>pred[k]+=e.likelihood*v);
     [first,pred,ev.post].forEach((values,j)=>{
       const x=7+j*232,c=[B,F,T][j];
       z+=text(x+112,23,['第 4 步末 · 已知历史','第 5 步末 · 观测前预测','第 5 步末 · 观测后更新'][j],D,13.5,'middle',600);
       z+=line(x+9,135,x+215,135);
       values.slice(0,3).forEach((v,k)=>{
         const xx=x+47+k*65,h=76*v;
         z+=box(xx-14,135-h,28,h,c,2)+text(xx,128-h,percent(v),D,12)+text(xx,153,k+' 辆',F,12);
       });
     });
     put('plot',svg(704,164,z,'比较第 4 步末分布、第 5 步末观测前预测与观测后分布'));
     put('numbers',stats(['所选观测的似然',percent(ev.likelihood,2)],['步末平均排队',fx(mean(ev.post))+' 辆'],['步末空队概率',percent(ev.post[0])]));
     put('note','横轴为物理时刻（秒），纵轴为上游距离（米）。青色为已发生的停车。灰色虚线是第 10 秒以后的行程，供事后核对。更新只用首次停车或直接通过的记录。');
   });
}

function uq(root){
 setup(root,hd('到达概率与渗透率的联合后验')+'<div class="fine">沿用每轮四次到达机会的样本。左图只用报告数，右图再用前三次到达机会中最后一次报告的时刻与停车格号，直接通过也有信息。深色区域对应后验密度较高的参数组合。</div>'+ctl(buttons('choice',[[20,'20 周期'],[80,'80 周期'],[320,'320 周期']]))+
 '<div class="plotpair">'+chart('counts')+chart('rank')+'</div>'+end,{choice:80},(m,get,put)=>{
  select(root,'choice',m.choice);
  const a=data.grids[m.choice+'-0'],b=data.grids[m.choice+'-1'];
  function view(z,label){
   const x=i=>50.5+5*i,y=i=>276.5-5*i;
   let g=text(174,22,label,D,15,'middle',600)+box(48,30,250,250,'#f0f5f6');
   z.heat.forEach((v,i)=>{if(v)g+=box(x(Math.floor(i/49)),y(i%49)-4,5.1,5.1,B,0,Math.sqrt(v/255))});
   for(let k=0;k<=5;k++){
     g+=text(48+50*k,297,fx(k/5),F,12)+text(40,284-50*k,fx(k/5),F,12,'end');
   }
   const tx=x(24)+2.5,ty=y(9)-1.5;
   g+=line(tx-7,ty,tx+7,ty,O,2.4)+line(tx,ty-7,tx,ty+7,O,2.4);
   g+=text(174,319,'到达概率 a',D,13)+text(20,25,'φ',D,16);
   g+=text(172,345,'a　'+fx(z.a[0],3)+'　['+z.a.slice(1).join(', ')+']',D,14)+text(172,367,'φ　'+fx(z.phi[0],3)+'　['+z.phi.slice(1).join(', ')+']',D,14);
   return svg(342,381,g,label+'的参数联合后验');
  }
  put('counts',view(a,'只看报告数'));put('rank',view(b,'加入停车位置或直通信息'));
  put('numbers',stats(['累计报告',b.reports+' 辆'],['排位推断的 a',percent(b.a[0])],['排位推断的 φ',percent(b.phi[0])]));
  put('note','橙色十字为真值 (0.50, 0.20)。颜色按各自峰值归一，图下为后验均值与 90% 等尾可信区间。切换周期数使用同一条合成记录的不同长度。');
 });
}
function corridor(root) {
 const s=setup(root,hd('信号相位差与车队传播')+'<div class="fine">A 至 B 自由行驶 6 秒。上图与左图跟踪同样三辆车。右图保持上游需求不变，比较完整车队和独立到达两种计算。</div>'+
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
   put('numbers',stats(['整队传播',joint.delay.toFixed(2)+' 秒/辆'],['独立传播',ind.delay.toFixed(2)+' 秒/辆'],['周期末未清空',percent(joint.residual)]));
   put('note','三车通过 B 的时刻依次为 '+cars.map(car=>car.d*2).join('、')+' 秒。B 在第 '+2*b+' 秒开绿，持续 8 秒。'+(b===3?'两种计算都预测直通，延误为零。':'两种预测相差 '+Math.abs(joint.delay-ind.delay).toFixed(3)+' 秒/辆。')+'独立传播预测的周期末未清空概率为 '+percent(ind.residual)+'。');
 });
 root.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>s.set({start:+btn.dataset.choice,time:0}));
 s.animate((m,dt)=>{m.time=(m.time+dt/850)%16});
}
function realtime(root){
 const s=setup(root,hd('轨迹观测与实时队列估计')+
   '<div class="fine">第 1、3、5、10 步可能来车，第 5 步开始放行。到达概率 42.4%，渗透率约 23.58%。左图是每半秒记录的位置，右图按投影时刻截取。下方逐步列出可用的报告，“—”表示该步无来车机会。</div>'+
   ctl(player+range('time','观测至',1,10)+'<button type="button" class="truth">显示全体车辆</button>')+
   '<div class="plotpair">'+chart('trackobs')+chart('mapped')+'</div>'+
   '<div class="record" aria-label="投影步号与可用观测"></div><div class="observation" aria-live="polite"></div>'+
   legend([T,'后验均值'],['#b8dddb','10% 至 90% 分位区间'],[O,'报告时刻'])+
   chart()+end+'<a class="follow" href="#filter">← 切换第 5 步的观测情形</a>',{time:5,truth:false},(m,get,put)=>{
   const q=data.history.k/data.history.u;
   const sample=data.cases[cycleLink.choice];
   const probes=sample.probes.map(points=>observe(points,m.time));
   const received=probes.map(r=>r.event).filter(Boolean);
   const rows=replayReports(received,m.time,data.history.a,data.history.phi);
   let actual=0;
   if(m.truth)rows.forEach((v,i)=>{actual=Math.max(0,actual+sample.arrivals[i]-Number(i>=4));v.count=actual});
   root.querySelector('.labhead strong').textContent='第 '+sample.id+' 周期的轨迹观测与实时排队长度估计';
   const reports=rows.filter(r=>r.report!==null).map(r=>({t:r.t,n:r.report}));
   value(get,'time',m.time,'第 '+m.time+' 步 · '+m.time*2+' 秒');
   get('truth').textContent=m.truth?'隐藏未上报车辆':'显示全体车辆';
   const last=reports.at(-1);
   const clock=m.time*2;
   const recording=probes.some(o=>o.fixes.length);
   const tokens=seq(10,i=>{
     const r=rows[i],eligible=opportunities.includes(i+1);
     const label=!r?'':r.report!==null?(r.report===0?'直通':r.report+' 格'):eligible?'未报':'—';
     const cls=!r?'future':r.report!==null?'hit':'';
     return '<span class="'+cls+'"'+(i+1===m.time?' aria-current="step"':'')+'><small>'+(i+1)+'</small>'+label+'</span>';
   }).join('');
   put('record',tokens);
   function drawReport(mapped){
     const X=x=>42+x*(mapped?26.4:13.2),Y=n=>166-9.9*n;
     let z=text(14,21,mapped?'②　Newell 坐标 · 上游格号':'①　车端记录 · 上游距离（米）',D,14,'start',600);
     for(let j=0;j<=12;j+=3)z+=line(42,Y(j),306,Y(j))+text(34,Y(j)+4,mapped?j:j*7.5,F,12,'end');
     for(let j=0;j<=10;j+=2){
       const x=X(mapped?j:2*j);
       z+=line(x,Y(12),x,Y(0))+text(x,187,mapped?j:2*j,F,12);
     }
     z+=box(42,169,105.6,3,R)+box(147.6,169,158.4,3,T)+text(173,206,mapped?'投影步号':'物理时刻（秒）',F,12);
     const xx=X(mapped?m.time:clock);
     z+=line(xx,40,xx,166,'#a4bac5',1,'stroke-dasharray="4 4"');
     const points=fixes=>fixes.map(([s,x])=>[X(s),Y(x/7.5)]);
     if(!mapped){
       if(m.truth)for(const ref of sample.reference){
         const cut=points(ref.filter(([s])=>s<=clock&&s>=0));
         if(cut.length)z+=path(cut,F,1.65,'stroke-dasharray="4 3"');
       }
       for(const {fixes,event} of probes){
         const pts=points(fixes);
         for(let i=1;i<pts.length;i++)z+=path(pts.slice(i-1,i+1),fixes[i][1]===fixes[i-1][1]?T:B,3);
         for(const [x,y] of pts)z+=box(x-1.8,y-1.8,3.6,3.6,B,1.8);
         if(event){
           const [t,n]=event,p=fixes.find(([s,x])=>x===7.5*n);
           const xy=points([p])[0];
           if(n&&!m.truth)z+=line(...xy,X(2*t),166,O,1.4,'stroke-dasharray="2 4"');
           z+=dot(...xy,4.7,O)+text(xy[0]+9,xy[1]-13,n?fx(n*7.5,1)+' 米':'直接通过',O,13,'start',600);
         }
       }
     }
     if(mapped)for(const {fixes,event} of probes){
       if(!event)continue;
       const [t,n]=event;
       // Clip in projection time too. A stopped vehicle's physical clock
       // precedes its projected clock. No projected segment beyond the cursor.
       const projected=fixes.map(([s,x])=>[(s+x/15)/2,x/7.5]).filter(([u])=>u<=m.time);
       for(let i=1;i<projected.length;i++){
         const [u,k]=projected[i-1],[v,j]=projected[i];
         z+=line(X(u),Y(k),X(v),Y(j),j===k?T:B,3);
       }
       z+=dot(X(t),Y(n),4.7,O)+text(X(t)+9,Y(n)-13,n?'第 '+n+' 格':'直接通过',O,13,'start',600);
     }
     if(mapped&&!last)z+=box(99,83,148,26,'#f2f6f8',4)+text(173,101,'尚无停车或直通记录',F,13);
     if(!mapped&&!recording)z+=text(180,59,'尚无网联汽车定位点',F,12);
     return svg(344,212,z,mapped?'停车点的投影步号与格号':'上报的停车前行驶段，虚线为自由行驶外推');
   }
   put('trackobs',drawReport(false));put('mapped',drawReport(true));
   let msg=recording?'已收到行驶中的定位点，尚未观测到停车或过线。':'截至第 '+m.time+' 步，尚未收到车辆报告。';
   if(last){
     const u=2*last.t,d=7.5*last.n;
     msg=!last.n?'第 '+last.t+' 步，最近的上报车直接通过停止线，过线前没有排队。':'上报车在 '+fx(u-d/15,1)+' 秒停于上游 '+fx(d,1)+' 米。投影时刻 '+fx(u-d/15,1)+' + '+fx(d,1)+' ÷ 15 = '+u+' 秒（第 '+last.t+' 步），停车位置为第 '+last.n+' 格。';
     if(last.n)msg+='前方有 '+(last.n-1)+' 辆。'+(last.t===5?'这一步还放走了 1 辆，步末剩 '+(last.n-1)+' 辆。':'红灯尚未放行，步末共有 '+last.n+' 辆。');
   }else msg+='此时没有新的停车排位约束。';
   if(m.truth)msg+=' 灰色虚线为未上报车辆，深蓝虚线为真实排队车辆数。';
   if(last && last.n && m.time>5)msg+='此后继续放行，第 '+(4+last.n)+' 步'+(m.time<4+last.n?'预计清空。':'队列清空。');
   put('observation',msg);
   const X=t=>40+t*63.6,Y=n=>206-49*n;
   let g=text(15,21,'③　排队车辆数（辆）',D,14,'start',600)+
     text(385,21,m.truth?'深蓝虚线为合成真值，仅供核对':'仅使用截至当前步收到的报告',F,12)+
     box(40,209,254.4,5,R,1)+box(294.4,209,381.6,5,T,1);
   for(let k=0;k<=3;k++)g+=line(40,Y(k),676,Y(k))+text(30,Y(k)+4,k,F,13,'end');
   for(let k=0;k<=10;k++)g+=text(X(k),232,k,k===m.time?D:F,13,'middle',k===m.time?700:400);
   const points=key=>[[X(0),Y(0)],...rows.map((v,i)=>[X(i+1),Y(v[key])])];
   g+=path([...points('hi'),...points('lo').reverse()],'none',0).replace('fill="none"','fill="#c6e5e3"');
   g+=path(points('y'),T,3.2);
   if(m.truth)g+=path(points('count'),D,2.1,'stroke-dasharray="5 4"');
   rows.forEach((v,i)=>{g+=dot(X(i+1),Y(v.y),v.report!==null?5.7:3.8,v.report!==null?O:T)});
   g+=text(359,250,'投影步号',F,13);
   put('plot',svg(704,257,g,'各步后验均值与分位区间，橙点表示该步收到停车报告'));
   const v=rows.at(-1);
   put('numbers',stats(['已确认的到达报告',reports.length+' 辆'],['第 '+m.time+' 步估计排队',fx(v.y)+' 辆'],['10% 至 90% 分位数',v.lo+' 至 '+v.hi+' 辆']));
   put('note',(opportunities.includes(m.time)?'本步观测的条件概率为 '+percent(v.likelihood,3)+'。':'')+(v.report!==null?'此前各步保留当时的估计。':
      m.time<=4?(opportunities.includes(m.time)?'本步没有收到报告，仍有 '+percent(q)+' 的概率有车到达。':'本步没有到达机会，红灯期间排队车辆数保持不变。'):m.time===5?'虽未上报，仍有 '+percent(q)+' 的概率有车到达。绿灯允许一辆车通过。':
      m.time===10?'本步未收到报告。若有车到达，此时也会直接通过。':'绿灯每步最多放行一辆，本步无新增到达。空队概率为 '+percent(v.p0)+'。'));
 });
 cycleLink.replay=()=>s.set({time:5,truth:false});
 s.get('truth').onclick=()=>s.set({truth:!s.m.truth});
 const play=s.get('play');
 s.sequence(m=>{m.time=m.time%10+1;return m.time===10},1200);
 const toggle=play.onclick;
 play.onclick=()=>{if(play.textContent==='播放' && s.m.time===10)s.set({time:1});toggle()};
}

// Figures B1 and B2 use the same forward recursion. The shear is the
// physical one: 0.5 seconds per cell, or one quarter of a service slot.
function carryAxes(rows,n,detail) {
 const X=(t,k=0)=>detail?108+34*(t-.25*k):76+36*(t-.25*k), Y=k=>251-203*k/n;
 const old='#885299',next=T,flow=B, internal='#0095aa',leave='#b46b20';
 let g=text(20,24,'上游格号',D,13,'start',600);
 for(let k=0;k<=n;k+=n>8?2:1){
   g+=line(26,Y(k),663,Y(k))+text(19,Y(k)+4,k,F,11,'end');
 }
 for(const {t,g:green} of rows){
   g+=line(X(t,n),Y(n),X(t),Y(0),'#e1e9ef',.9);
   g+=box(X(t-1),254,detail?34:36,5,green?T:R)+text(X(t),277,t,F,12);
 }
 g+=text(X(0),277,'0',F,12)+text(674,277,'步',F,12);
 g+=text(X(4),25,'第一周期',D,14,'middle',600)+text(X(12),25,'第二周期',D,14,'middle',600);
 g+=line(X(8,n),Y(n),X(8),Y(0),F,1.2,'stroke-dasharray="3 4"');
 for(const row of rows){
   const {t,cycle}=row;
   for(let k=1;k<=n;k++){
     const segment=(v,color,wait)=>{
       if(v<1e-8)return;
       g+=line(X(t,k),Y(k),X(t+Number(wait),wait?k:k-1),Y(wait?k:k-1),color,detail?3.8:2.7,'opacity="'+Math.min(v,1)+'"');
     };
     segment(row.enter[k],detail?flow:D,false);
     segment(row.old[k],old,true);
     segment(row.transfer[k],detail?internal:D,false);
     segment(row.wait[k],cycle?next:old,true);
     segment(row.exit[k],detail?leave:D,false);
   }
 }
 if(!detail) {
   const marks=[[],[]];
   for(const row of rows){
     for(let k=1;k<=n;k++){
       if(row.wait[k] && !rows[row.t-2]?.wait[k]){
         const x=X(row.t,k),y=Y(k),again=row.again[k];
         marks[row.cycle].push([x,y]);
         g+=again?dot(x,y,5,O):dot(x,y,3.8,D);
       }
     }
   }
   for(const [i,list] of marks.entries()){
     if(list.length>1)g+=path(list,i?next:old,1.5,'stroke-dasharray="3 3"');
   }
   g+=box(420,64,116,24,'white',5,.96)+text(478,81,'两辆车再次停车',O,13,'middle',600);
   g+=path([[455,88],[468,150],[X(10,2)+5,Y(2)-5]],O,1.2);
 }
 return {g,X,old,next};
}
function carry(root){
 const s=setup(root,hd('跨周期排队与二次停车')+'<div class="fine">每轮四步红灯、四步绿灯。上图按物理时间画车，下图按投影步号分解排队车辆数。移动步号，对照第 8 至 10 步的两支队列。</div>'+ctl(player+range('step','查看步号',1,16))+
   legend([D,'行驶及首次停车点'],['#885299','第一周期队列'],[T,'第二周期队列'],[O,'再次停车'])+
   chart()+end,{step:9},(m,get,put)=>{
   const rows=queueDiagram(4,4,twoCycles(),7), t=m.step;
   value(get,'step',t,t+' / 16');
   let {g,X,old,next}=carryAxes(rows,7,false);
   const Y=v=>430-34*v;
   g+=text(20,306,'排队车辆数（辆）',D,13,'start',600)+text(655,306,'虚线为总队量',F,12,'end');
   for(let j=0;j<=3;j++)g+=line(X(0),Y(j),X(16),Y(j))+text(65,Y(j)+4,j,F,12,'end');
   g+=line(X(8),319,X(8),430,F,1.2,'stroke-dasharray="3 4"');
   const curves=[r=>r.cycle?r.r:r.q,r=>r.cycle?r.q:0,r=>r.r+r.q];
   curves.forEach((fn,i)=>{
     const pts=[[X(0),Y(0)],...rows.map(row=>[X(row.t),Y(fn(row))])];
     g+=path(pts,[old,next,D][i],i===2?2:4,i===2?'stroke-dasharray="6 4"':'');
   });
   for(let j=0;j<=16;j++)g+=text(X(j),450,j,F,12);
   const row=rows[t-1];
   g+=line(X(t),317,X(t),432,D,1.2)+dot(X(t),Y(row.r+row.q),4,D);
   g+='<path fill="'+D+'" d="M'+X(t)+' 253l-4 -7h8z"/>';
   put('plot',svg(704,460,g,'补充图 1 重绘。上图是单车轨迹，下图是分周期队量和总队量。'));
   put('numbers',stats(['第一周期队列',curves[0](row)+' 辆'],['第二周期队列',curves[1](row)+' 辆'],['第 '+t+' 步总队量',curves[2](row)+' 辆']));
   put('note',t<8?'第一轮绿灯有四次放行机会。':t===8?'第一轮绿灯结束。两辆车仍停在第 5、6 格。':
     t===9?'第 5 格的车前移至第 1 格再次停车。另一辆仍停在第 6 格。':
     t===10?'第二辆车从第 6 格移到第 2 格。两车都已转入新队列，总队量仍为 2。':
     t<13?'两辆车在第 1、2 格等待第二轮绿灯。':t<16?'第二轮绿灯放行，上一周期的车辆陆续通过停止线。':'最后一辆车直接通过，两支队列均已清空。');
 });
 s.sequence(m=>{m.step=m.step%16+1;return m.step===16},850);
}
function residual(root){
 setup(root,hd('跨周期排队的概率时空图')+
   ctl(range('rate','第二轮红灯到达概率',0,100,5))+
   legend([B,'外部到达'],['#885299','上一周期队列等待'],['#0095aa','内部转移'],[T,'本周期队列等待'],['#b46b20','过线放行'])+
   chart()+end,{rate:50},(m,get,put)=>{
    const p=m.rate/100,rows=queueDiagram(4,4,twoCycles(p),12);
    const {g}=carryAxes(rows,12,true),last=rows.at(-1);
    value(get,'rate',m.rate,m.rate+'%');
    put('plot',svg(704,289,g,'补充图 3 的五种轨迹段，颜色深浅表示各段出现的概率。'));
    put('numbers',stats(['第二轮末平均排队车辆数',fx(last.r+last.q,3)+' 辆'],['第二轮末未清空',percent(1-last.total[0])],['第二轮再次停车',fx(sum(rows.map(r=>sum(r.again))),3)+' 辆']));
    put('note','第一轮固定。第二轮第 9 至 12 步独立到达，第 13、16 步各有一辆车到达。'+(p===0?'此时恢复补充图 1 的到达序列。':'颜色深浅表示各段的出现概率。'));
 });
}

/*ARTERIAL*/
const labs={coordination,offsetSearch,arterial,newell,pts,carry,residual,likelihood,fullCycle,filter,realtime,uq,corridor};
document.querySelectorAll('[data-experiment]').forEach(root=>labs[root.dataset.experiment](root));
connectStudies();
window.addEventListener('beforeprint',()=>hooks.forEach(reset=>reset()));
})();
