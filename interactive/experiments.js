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
// Each lesson draws one figure. Changing a view never resamples the cycle.
const menu=(key,items,title)=>'<select class="'+key+'" aria-label="'+title+'">'+
 items.map(([i,name])=>'<option value="'+i+'">'+name+'</option>').join('')+'</select>';
function distribution(p,t,before){
 const n=Math.max(2,p.findLastIndex(v=>v>1e-5)),wide=590/(n+1),X=k=>66+(k+.5)*wide;
 let g=text(42,25,'第 '+t+' 步末排队概率',D,15,'start',600);
 if(before)g+=text(667,25,'灰色为观测前，青色为更新后',F,13,'end');
 for(let i=0;i<=4;i++)g+=line(60,238-43*i,664,238-43*i)+text(50,242-43*i,25*i+'%',F,12,'end');
 for(let k=0;k<=n;k++){
   const w=Math.min(52,wide*.45);
   if(before)g+=box(X(k)-w,238-172*before[k],w,172*before[k],'#aac0cd',2)+text(X(k)-w/2,229-172*before[k],percent(before[k]),F,12);
   const x=X(k)-(before?0:w/2),h=172*(p[k]||0);
   g+=box(x,238-h,w,h,T,2);
   if(n<10||p[k]>.02)g+=text(x+w/2,229-h,percent(p[k]||0),D,13);
   g+=text(X(k),260,k+(n<10?' 辆':''),F,13);
 }
 return svg(704,282,g,'第 '+t+' 步末的排队车辆数与概率');
}
const hooks=[];
function setup(root,html,init,render) {
  root.innerHTML=html;
  const get=s=>root.querySelector('.'+s);
  const m={...init}, put=(n,s)=>{get(n).innerHTML=s};
  let timer, raf;
  const stop=()=>{clearInterval(timer);cancelAnimationFrame(raf);timer=raf=null;if(get('play'))get('play').textContent='播放'};
  const draw=()=>render(m,get,put);
  const set=o=>{stop();Object.assign(m,o);draw()};
  root.querySelectorAll('select').forEach(el=>el.onchange=()=>set({[el.className]:+el.value}));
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
     menu('view',[[1,'物理时空图'],[0,'Newell 坐标'],[2,'排队分布']],'图示'))+
   ctl(range('slot','查看步号',1,10)+player)+
   legend([B,'行驶概率'],[T,'等待概率'])+chart()+end,
   {source:0,slot:5,view:1},(m,get,put)=>{
   const t=m.slot,n=4,L=10,physical=m.view===1;
   value(get,'slot',t,t+' / 10');select(root,'source',m.source);get('view').value=m.view;get('legend').hidden=m.view===2;
   const rows=m.source?empirical:theory;
   const values=rows[t-1].total;
   const start=0,duration=2*L+.2;
   const S=sec=>47+(sec-start)*617/duration;
   const X=(i,k=0)=>S(2*i-(physical?k*.5:0)),Y=k=>274-222*k/n;
   const wide=6.3,tick=Math.ceil(L/12);
   let g=text(45,24,physical?'上游距离（米）':'空间格号 n',D,14,'start',600)+
     text(664,24,'停止线处的三角形标记第 '+t+' 步',F,12,'end');
   for(let j=0;j<=n;j+=tick)g+=line(47,Y(j),664,Y(j))+text(39,Y(j)+4,physical?7.5*j:j,F,12,'end');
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
   g+=text(355,330,physical?'物理时刻（秒）':'投影时刻（步）');
   put('plot',m.view===2?distribution(values,t):svg(704,338,g,'信号周期内的行驶与等待概率'));
   put('numbers',stats(['第 '+t+' 步平均排队',fx(mean(values),3)+' 辆'],['空队概率',percent(values[0])],['整周期平均延误',fx(2*sum(rows.map(row=>row.q))/sum(rows.map(row=>row.exit[1])))+' 秒/辆']));
   put('note',(m.source?'用 80 轮完整合成轨迹逐段统计，有限样本会有波动。':'到达概率 50%，深色表示较高概率。')+
     (m.view===2?'横轴为放行后尚未通过的车辆数。':'青色横线越长，停车等待时间越久。'));
 });
 root.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>s.set({source:+b.dataset.source}));
 s.sequence(m=>{m.slot=m.slot%10+1;return m.slot===10},400);
}

// Stable defaults for reading. Cross-case handoff requires an explicit link.
const linkedCase=document.body.hasAttribute('data-solo')&&location.hash.match(/^#case-([0-3])$/);
const initialCase=linkedCase?+linkedCase[1]:3;
const caseMenu=key=>menu(key,[3,0,2,1].map(i=>[i,'第 '+data.cases[i].id+' 周期']),'合成观测');
function filter(root) {
 const labels=['无报告','直接通过','第 2 格停车','第 3 格停车'];
 const {prior,events}=opening(data.history.a,data.history.phi);
 const pred=[0,0,0];
 for(const e of events)e.post.slice(0,3).forEach((v,k)=>pred[k]+=e.likelihood*v);
 const panel=setup(root,hd('开绿后第一步的观测')+
   '<div class="fine">前 8 秒为红灯，前四步均无报告。现在是第 10 秒，绿灯允许一辆车通过。每辆车停车占用 7.5 米。</div>'+
   ctl(caseMenu('choice')+
   '<button type="button" class="infer"></button>')+chart()+
   '<div class="observation"></div><div class="note"></div><a class="follow" href="#realtime">回放这一周期的队长估计 →</a>',
   {choice:initialCase,posterior:false},(m,get,put)=>{
     const i=m.choice,ev=events[i],sample=data.cases[i];
     get('choice').value=i;
     if(document.body.hasAttribute('data-solo'))get('follow').href='realtime.html#case-'+i;
     get('infer').textContent=m.posterior?'返回车辆轨迹':'查看排队概率 →';
     const report=sample.probes.map(track=>observe(track,5)).find(r=>r.event);
     const n=report?.event[1]||0,x=7.5*n,t=10-x/15;
     const X=t=>68+48*t,Y=d=>265-2.25*d;
     let z=text(64,28,'距停止线（米）',D,15,'start',600)+text(644,28,'第 '+sample.id+' 周期',F,14,'end');
     for(let d=0;d<=90;d+=22.5)z+=line(68,Y(d),644,Y(d))+text(57,Y(d)+5,d,F,13,'end');
     for(let k=0;k<=12;k+=2)z+=line(X(k),Y(90),X(k),Y(0))+text(X(k),294,k,F,13);
     z+=box(68,269,384,5,R)+box(452,269,192,5,T)+text(352,317,'物理时刻（秒）',F,14);
     z+=line(X(10),Y(90),X(10),Y(0),F,1.4,'stroke-dasharray="4 4"')+text(X(10)+8,78,'现在',F,13,'start');
     if(report){
       const pts=report.fixes.map(([s,d])=>[X(s),Y(d)]);
       for(let k=1;k<pts.length;k++)z+=path(pts.slice(k-1,k+1),pts[k][1]===pts[k-1][1]?T:B,3.6);
       for(const [u,v] of pts)z+=dot(u,v,3.3,B);
       z+=dot(X(t),Y(x),6,O)+text(X(t)-27,Y(x)+(n?7:-6),n?x+' 米处停车':'直接通过',O,15,'end',600);
     }else z+=text(305,151,'截至第 10 秒，没有收到车辆轨迹',F,15);
     put('plot',m.posterior?distribution(ev.post,5,pred):svg(704,328,z,labels[i]+'的观测轨迹'));
     const eventText=['没有收到报告。可能没有车来，也可能来车没有上报。','上报车在第 10 秒直接过线。它到达时前方没有排队。','第 9 秒，车停在上游 15 米，前面有一辆车。','第 8.5 秒，车停在上游 22.5 米，前面有两辆车。'];
     const outcome=['未上报的车辆可能已经到达，因此排队长度仍有不确定性。','这一步放走上报车，队列为空。','两辆车放走一辆，步末还剩一辆。','三辆车放走一辆，步末还剩两辆。'];
     put('observation',eventText[i]+(m.posterior?outcome[i]:i>1?'若保持 15 米/秒行驶，它将在第 10 秒抵达停止线。因此这条观测归入第 5 步。':''));
     const reason=i>0?'来车且上报的概率为 10%，此前排队 '+(i-1)+' 辆的概率为 '+percent(prior[i-1],2)+'。两者相乘，得到 '+percent(ev.likelihood,3)+'。':'有 10% 的概率收到报告，因此本步无报告的概率为 90%。';
     put('note',m.posterior?'结合这条记录，步末排队两辆的概率从 '+percent(pred[2],2)+' 变为 '+percent(ev.post[2],2)+'。':reason);
   });
 panel.get('choice').onchange=()=>panel.set({choice:+panel.get('choice').value,posterior:false});
 panel.get('infer').onclick=()=>panel.set({posterior:!panel.m.posterior});
}

function uq(root){
 setup(root,hd('到达概率与渗透率的联合后验')+
 '<div class="fine">每周期有四次来车机会。沿用同一批合成记录，深色表示更可能的参数组合。橙色十字为真值（0.50，0.20）。</div>'+
 ctl(menu('detail',[[0,'仅报告数'],[1,'加入停车和直通信息']],'观测信息')+buttons('choice',[[20,'20 周期'],[80,'80 周期'],[320,'320 周期']]))+
 chart()+end,{choice:80,detail:1},(m,get,put)=>{
  select(root,'choice',m.choice);get('detail').value=m.detail;
  const b=data.grids[m.choice+'-'+m.detail];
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
   return svg(342,326,g,label+'的参数联合后验');
  }
  put('plot',view(b,m.detail?'加入停车位置或直通信息':'只看报告数'));
  put('numbers',stats(['报告',b.reports+' 份'],['到达概率后验均值',percent(b.a[0])],['渗透率后验均值',percent(b.phi[0])]));
  const ci=v=>v.slice(1).map(x=>percent(x)).join(' 至 ');
  put('note','到达概率的 90% 可信区间为 '+ci(b.a)+'，渗透率的区间为 '+ci(b.phi)+'。'+(m.detail?'停车排位约束了未上报的来车数。':'沿深色弯带，两项参数的乘积接近。'));
 });
}
function realtime(root){
 const s=setup(root,hd('实时排队长度估计')+
   '<div class="fine">单车道每步 2 秒，前四步红灯，第 5 步开始每步最多放一辆。第 1、3、5、10 步可能来车。估计时只用已上报的停车或直通事件。</div>'+
   ctl(caseMenu('caseId')+
   player+range('time','观测至',1,10))+
   '<div class="record"></div>'+chart()+'<div class="observation" aria-live="polite"></div>'+
   '<div class="note"></div>'+ctl('<button type="button" class="nextframe"></button><button type="button" class="truth">核对合成真值</button>')+
   '<a class="follow" href="#filter">核对本周期的观测似然 →</a>',{caseId:initialCase,time:5,truth:false,frame:0},(m,get,put)=>{
   const q=data.history.k/data.history.u;
   const sample=data.cases[m.caseId];
   if(document.body.hasAttribute('data-solo'))get('follow').href='filter.html#case-'+m.caseId;
   const probes=sample.probes.map(points=>observe(points,m.time));
   const received=probes.map(r=>r.event).filter(Boolean);
   const rows=replayReports(received,m.time,data.history.a,data.history.phi);
   let actual=0;
   if(m.truth)rows.forEach((v,i)=>{actual=Math.max(0,actual+sample.arrivals[i]-Number(i>=4));v.count=actual});
   root.querySelector('.labhead strong').textContent='第 '+sample.id+' 周期 · '+['车端轨迹','停车投影','实时排队长度'][m.frame];
   const reports=rows.filter(r=>r.report!==null).map(r=>({t:r.t,n:r.report}));
   value(get,'time',m.time,'第 '+m.time+' 步 · '+m.time*2+' 秒');
   get('caseId').value=m.caseId;
   get('truth').hidden=m.frame===1;
   get('truth').textContent=m.truth?'隐藏合成真值':'核对合成真值';
   get('nextframe').textContent=['查看停车投影 →','查看队长估计 →','返回车辆轨迹'][m.frame];
   const last=reports.at(-1);
   const clock=m.time*2;
   const recording=probes.some(o=>o.fixes.length);
   const hit=rows.at(-1).report;
   put('record',m.frame===0?'每半秒记录一次位置。橙点标出首次停车或直接通过的位置。':m.frame===1?'第 '+m.time+' 步 · '+(hit===null?'无新增上报事件':hit?'第 '+hit+' 格停车':'直接通过'):'第 '+m.time+' 步 · 已收到 '+reports.length+' 次上报事件');
   function drawReport(mapped){
     const X=x=>62+x*(mapped?59:29.5),Y=n=>274-18.5*n;
     let z=text(61,26,mapped?'上游格号':'距停止线（米）',D,15,'start',600);
     for(let j=0;j<=12;j+=3)z+=line(62,Y(j),652,Y(j))+text(52,Y(j)+5,mapped?j:j*7.5,F,13,'end');
     for(let j=0;j<=10;j+=2){
       const x=X(mapped?j:2*j);
       z+=line(x,Y(12),x,Y(0))+text(x,300,mapped?j:2*j,F,13);
     }
     z+=box(62,277,236,5,R)+box(298,277,354,5,T)+text(357,322,mapped?'投影步号':'物理时刻（秒）',F,14);
     const xx=X(mapped?m.time:clock);
     z+=line(xx,42,xx,274,'#a4bac5',1.5,'stroke-dasharray="4 4"');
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
           if(n&&!m.truth)z+=line(...xy,X(2*t),Y(0),O,1.4,'data-projection="true" stroke-dasharray="2 4"');
           z+=dot(...xy,4.7,O)+text(xy[0]-28,xy[1]+(n?4:-8),n?fx(n*7.5,1)+' 米':'直接通过',O,14,'end',600);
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
       z+=dot(X(t),Y(n),4.7,O)+text(X(t)-12,Y(n)-8,n?'第 '+n+' 格':'直接通过',O,14,'end',600);
     }
     if(mapped&&!last)z+=text(353,155,'尚无停车或直通记录',F,15);
     if(!mapped&&!recording&&!m.truth)z+=text(350,155,'尚无网联汽车定位点',F,15);
     return svg(704,338,z,mapped?'停车点的投影步号与格号':'截至当前时刻的上报轨迹');
   }
   let msg=recording?'已经收到定位点，但车辆还在行驶。':'尚未收到车辆轨迹。';
   if(last){
     const u=2*last.t,d=7.5*last.n;
     msg=!last.n?'第 '+last.t+' 步，上报车直接通过停止线。':
       m.frame===0?'第 '+fx(u-d/15,1)+' 秒，上报车停在距停止线 '+d+' 米处。每辆车占用 7.5 米，它前面有 '+(last.n-1)+' 辆。':
       '自由流速度为 15 米/秒。停车点投影到第 '+u+' 秒（第 '+last.t+' 步），距停止线 '+d+' 米对应第 '+last.n+' 格。';
   }
   const estimate=rows.at(-1);
   if(m.frame===2){
     msg='第 '+m.time+' 步末，估计排队 <b>'+fx(estimate.y)+' 辆</b>。';
     if(estimate.lo!==estimate.hi)msg+='10% 至 90% 分位数为 '+estimate.lo+' 至 '+estimate.hi+' 辆。';
     if(estimate.report>0)msg+='上报车排在第 '+estimate.report+' 位，这一步放走一辆。';
     else if(estimate.report===0)msg+='上报车直接通过，确认队列为空。';
     else if(m.time===10)msg+='本例的队列在第 7 步末已经清空，最后一步即使来车也能直接通过。';
     else if(opportunities.includes(m.time))msg+='无报告时仍有 '+percent(q)+' 的概率来车。';
     if(m.truth)msg+='本步实际排队 '+actual+' 辆。';
   }
   put('observation',msg);
   const X=t=>40+t*63.6,Y=n=>206-49*n;
   let g=text(15,21,'排队车辆数（辆）',D,14,'start',600)+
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
   put('plot',m.frame===2?svg(704,257,g,'截至当前的排队长度估计'):drawReport(m.frame===1));
   put('note',m.frame===2?'深绿线为估计均值，浅色带为分位区间，橙点标出上报事件。'+(m.truth?'虚线为合成真值。':''):
     m.frame===1?'自由行驶段在投影时钟上成为竖线。队长估计只读取第一次停车或直通的记录。':
     (m.truth?'灰色虚线为未上报车辆，估计时不可见。':(last?.n?'橙色虚线沿原速度延伸至停止线，交点表示自由流到达时刻。':'蓝色为行驶，青色为等待。底部灯带表示停止线处的信号。')));
 });
 // A printed page cannot advance from the physical track to the estimate.
 hooks.push(()=>s.set({caseId:3,time:10,frame:2,truth:false}));
 s.get('caseId').onchange=()=>s.set({caseId:+s.get('caseId').value,truth:false});
 s.get('truth').onclick=()=>s.set({truth:!s.m.truth});
 s.get('nextframe').onclick=()=>s.set({frame:(s.m.frame+1)%3,truth:false});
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
 const s=setup(root,hd('跨周期排队与二次停车')+'<div class="fine">每周期先红四步、再绿四步。第 8 步结束时仍有两辆车等待，观察它们接下来停在哪里。</div>'+ctl(menu('frame',[[0,'车辆轨迹'],[1,'排队车辆数']],'图示')+player+range('step','查看步号',1,16))+
   legend([D,'行驶及首次停车点'],['#885299','第一周期队列'],[T,'第二周期队列'],[O,'再次停车'])+
   chart()+end,{step:9,frame:0},(m,get,put)=>{
   const rows=queueDiagram(4,4,carryLesson(),7), t=m.step;
   value(get,'step',t,t+' / 16');
   let {g,X,old,next}=carryAxes(rows,7,false);
   get('frame').value=m.frame;
   const trajectory=g+'<path fill="'+D+'" d="M'+X(t)+' 253l-4 -7h8z"/>';
   g='';get('legend').hidden=!!m.frame;
   const Y=v=>430-34*v;
   g+=text(20,306,'排队车辆数（辆）',D,13,'start',600)+text(655,306,'紫为首轮，青为次轮，虚线为总数',F,12,'end');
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
   put('plot',m.frame?svg(704,199,'<g transform="translate(0 -270)">'+g+'</g>','紫线为上周期队列，青线为本周期队列，虚线为总量'):svg(704,289,trajectory,'两个周期的车辆轨迹及再次停车位置'));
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
    const p=m.rate/100,rows=queueDiagram(4,4,carryLesson(p),12);
    const {g}=carryAxes(rows,12,true),last=rows.at(-1);
    value(get,'rate',m.rate,m.rate+'%');
    put('plot',svg(704,289,g,'五种轨迹段，颜色深浅表示各段出现的概率。'));
    put('numbers',stats(['第二轮末平均排队车辆数',fx(last.r+last.q,3)+' 辆'],['第二轮末未清空',percent(1-last.total[0])],['第二轮再次停车',fx(sum(rows.map(r=>sum(r.again))),3)+' 辆']));
    put('note','第一轮固定。第二轮第 9 至 12 步独立到达，第 14、16 步各有一辆车到达。'+(p===0?'此时回到上一幅图的到达序列。':'颜色深浅表示各段的出现概率。'));
 });
}

/*ARTERIAL*/
const labs={arterial,newell,pts,carry,residual,likelihood,fullCycle,filter,realtime,uq/*GALLERY*/};
document.querySelectorAll('[data-experiment]').forEach(root=>labs[root.dataset.experiment](root));
connectStudies();
window.addEventListener('beforeprint',()=>hooks.forEach(reset=>reset()));
})();
