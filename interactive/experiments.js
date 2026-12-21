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
// Related views keep their sample and clock when changing coordinates.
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
// Stable defaults for reading. Cross-case handoff requires an explicit link.
const linkedCase=document.body.hasAttribute('data-solo')&&location.hash.match(/^#case-([0-3])$/);
const initialCase=linkedCase?+linkedCase[1]:3;
const sampleName=id=>({49:'无上报',32:'直接通过',8:'停在第 2 格',22:'停在第 3 格'})[id];
const caseMenu=key=>menu(key,[3,0,2,1].map(i=>[i,sampleName(data.cases[i].id)]),'合成观测');
function filter(root) {
 const labels=['无报告','直接通过','第 2 格停车','第 3 格停车'];
 const {prior,events}=opening(data.history.a,data.history.phi);
 const pred=[0,0,0];
 for(const e of events)e.post.slice(0,3).forEach((v,k)=>pred[k]+=e.likelihood*v);
 setup(root,hd('开绿后第一步的观测')+
   '<div class="fine">前 8 秒为红灯，前四步均无报告。现在是第 10 秒，绿灯允许一辆车通过。每辆车停车占用 7.5 米。</div>'+
   ctl(caseMenu('choice')+'<span class="outcome"></span>')+
   '<div class="report-pair">'+chart()+'<div class="updated"></div></div>'+
   '<div class="observation"></div><div class="note"></div><a class="follow" href="#realtime">回放这一周期的队长估计 →</a>',
   {choice:initialCase},(m,get,put)=>{
     const i=m.choice,ev=events[i],sample=data.cases[i];
     get('choice').value=i;
     if(document.body.hasAttribute('data-solo'))get('follow').href='realtime.html#case-'+i;
     put('outcome',labels[i]+'　·　该观测的条件概率 '+percent(ev.likelihood,3));
     const report=sample.probes.map(track=>observe(track,5)).find(r=>r.event);
     const n=report?.event[1]||0,x=7.5*n,t=10-x/15;
     const X=t=>68+48*t,Y=d=>265-2.25*d;
     let z=text(64,28,'距停止线（米）',D,15,'start',600)+text(644,28,sampleName(sample.id),F,14,'end');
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
     if(n)z+=line(X(t),Y(x),X(10),Y(0),O,2,'stroke-dasharray="4 4"');
     put('plot',svg(704,328,z,labels[i]+'的观测轨迹'));
     put('updated','<table><caption>第 5 步末的排队分布</caption><thead><tr><th>排队</th><th>观测前</th><th>观测后</th></tr></thead><tbody>'+
       seq(3,k=>'<tr class="'+(ev.post[k]===1?'included':'')+'"><td>'+k+' 辆</td><td>'+percent(pred[k],2)+'</td><td>'+percent(ev.post[k]||0,2)+'</td></tr>').join('')+'</tbody></table>');
     const eventText=['没有收到报告。可能没有车来，也可能来车没有上报。','上报车在第 10 秒直接过线。它到达时前方没有排队。','第 9 秒，车停在上游 15 米，前面有一辆车。','第 8.5 秒，车停在上游 22.5 米，前面有两辆车。'];
     const outcome=['未上报的车辆可能已经到达，因此排队长度仍有不确定性。','这一步放走上报车，队列为空。','两辆车放走一辆，步末还剩一辆。','三辆车放走一辆，步末还剩两辆。'];
     put('observation',eventText[i]+(i>1?'若保持 15 米/秒行驶，它将在第 10 秒抵达停止线。因此这条观测归入第 5 步。':'')+outcome[i]);
     const reason=i>0?'来车且上报的概率为 10%，此前排队 '+(i-1)+' 辆的概率为 '+percent(prior[i-1],2)+'。两者相乘，得到 '+percent(ev.likelihood,3)+'。':'有 10% 的概率收到报告，因此本步无报告的概率为 90%。';
     put('note',reason+'结合这条记录，本步末排队两辆的概率从 '+percent(pred[2],2)+' 变为 '+percent(ev.post[2],2)+'。');
   });
}

function realtime(root){
 const s=setup(root,hd('实时排队长度估计')+
   '<div class="fine">单车道每步 2 秒，前四步红灯，第 5 步开始每步最多放一辆。第 1、3、5、10 步可能来车。估计时只用已上报的停车或直通事件。</div>'+
   ctl(caseMenu('caseId')+
   range('time','观测至',1,10)+'<button type="button" class="truth">核对合成真值</button>')+
   '<div class="record"></div>'+chart()+'<div class="observation" aria-live="polite"></div>'+
   '<div class="note"></div>'+
   '<a class="follow" href="#filter">核对本周期的观测似然 →</a>',{caseId:initialCase,time:5,truth:false},(m,get,put)=>{
   const q=data.history.k/data.history.u;
   const sample=data.cases[m.caseId];
   if(document.body.hasAttribute('data-solo'))get('follow').href='filter.html#case-'+m.caseId;
   const probes=sample.probes.map(points=>observe(points,m.time));
   const received=probes.map(r=>r.event).filter(Boolean);
   const rows=replayReports(received,m.time,data.history.a,data.history.phi);
   let actual=0;
   if(m.truth)rows.forEach((v,i)=>{actual=Math.max(0,actual+sample.arrivals[i]-Number(i>=4));v.count=actual});
   root.querySelector('.labhead strong').textContent=sampleName(sample.id)+' · 车端观测与实时排队长度';
   const reports=rows.filter(r=>r.report!==null).map(r=>({t:r.t,n:r.report}));
   value(get,'time',m.time,'第 '+m.time+' 步 · '+m.time*2+' 秒');
   get('caseId').value=m.caseId;
   get('truth').textContent=m.truth?'隐藏合成真值':'核对合成真值';
   const last=reports.at(-1);
   const clock=m.time*2;
   const recording=probes.some(o=>o.fixes.length);
   const hit=rows.at(-1).report;
   put('record','第 '+m.time+' 步 · '+(hit===null?'本步无新增停车或直通报告':hit?'收到第 '+hit+' 格停车报告':'上报车直接通过'));
   function drawReport(){
     const X=x=>62+x*29.5,Y=n=>274-18.5*n;
     let z=text(61,26,'距停止线（米）',D,15,'start',600);
     z+=text(645,26,'已观测至第 '+clock+' 秒',F,14,'end');
     for(let j=0;j<=12;j+=3)z+=line(62,Y(j),652,Y(j))+text(52,Y(j)+5,j*7.5,F,13,'end');
     for(let j=0;j<=10;j++){
       const x=X(2*j);
       z+=line(x,Y(12),x,Y(0))+text(x,300,2*j,F,13);
     }
     z+=box(62,277,236,5,R)+box(298,277,354,5,T)+text(357,322,'物理时刻（秒）',F,14);
     const xx=X(clock);
     z+=line(xx,42,xx,274,'#a4bac5',1.5,'stroke-dasharray="4 4"');
     const points=fixes=>fixes.map(([s,x])=>[X(s),Y(x/7.5)]);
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
     if(!recording&&!m.truth)z+=text(355,155,'尚无网联汽车定位点',F,15);
     return svg(704,333,z,'截至当前时刻的上报轨迹与投影');
   }
   let msg=recording?'已有定位点，尚未识别到停车或过线。':'尚未收到轨迹。';
   if(last){
     const u=2*last.t,d=7.5*last.n;
     msg=!last.n?'第 '+last.t+' 步，上报车直接通过停止线。':
       '第 '+fx(u-d/15,1)+' 秒，上报车在上游 '+d+' 米停车。按自由流投影至第 '+u+' 秒，记为第 '+last.t+' 步的第 '+last.n+' 格停车。';
   }
   const estimate=rows.at(-1);
   msg+='第 '+m.time+' 步末，估计排队 <b>'+fx(estimate.y)+' 辆</b>。';
   if(estimate.lo!==estimate.hi)msg+='10% 至 90% 分位数为 '+estimate.lo+' 至 '+estimate.hi+' 辆。';
   if(estimate.report>0)msg+='上报车排在第 '+estimate.report+' 位，这一步放走一辆。';
     else if(estimate.report===0)msg+='上报车直接通过，确认队列为空。';
     else if(m.time===10)msg+='本例的队列在第 7 步末已经清空，最后一步即使来车也能直接通过。';
     else if(opportunities.includes(m.time))msg+='无报告时仍有 '+percent(q)+' 的概率来车。';
     if(m.truth)msg+='本步实际排队 '+actual+' 辆。';
   put('observation',msg);
   const X=t=>62+t*59,Y=n=>190-45*n;
   let g=text(61,21,'排队车辆数（辆）',D,14,'start',600)+
     text(385,21,m.truth?'深蓝虚线为合成真值，仅供核对':'仅使用截至当前步收到的报告',F,12)+
     box(62,193,236,5,R,1)+box(298,193,354,5,T,1);
   for(let k=0;k<=3;k++)g+=line(62,Y(k),652,Y(k))+text(52,Y(k)+4,k,F,13,'end');
   for(let k=0;k<=10;k++)g+=text(X(k),216,k,k===m.time?D:F,13,'middle',k===m.time?700:400);
   const points=key=>[[X(0),Y(0)],...rows.map((v,i)=>[X(i+1),Y(v[key])])];
   g+=path([...points('hi'),...points('lo').reverse()],'none',0).replace('fill="none"','fill="#c6e5e3"');
   g+=path(points('y'),T,3.2);
   if(m.truth)g+=path(points('count'),D,2.1,'stroke-dasharray="5 4"');
   rows.forEach((v,i)=>{g+=dot(X(i+1),Y(v.y),v.report!==null?5.7:3.8,v.report!==null?O:T)});
   g+=line(X(m.time),44,X(m.time),190,F,1.2,'stroke-dasharray="3 4"');
   g+=text(359,238,'投影步号',F,13);
   put('plot',drawReport()+svg(704,245,g,'截至当前的排队长度估计'));
   put('note',(last?.n&&!m.truth?'上图橙色投影线将首次停车归入相应到达步。':'上图每半秒记录一次位置。')+'下图为排队估计均值和 10% 至 90% 分位区间，橙点为上报事件。'+(m.truth?'虚线为合成真值，不参与估计。':''));
 });
 hooks.push(()=>s.set({caseId:3,time:10,truth:false}));
 s.get('caseId').onchange=()=>s.set({caseId:+s.get('caseId').value,truth:false});
 s.get('truth').onclick=()=>s.set({truth:!s.m.truth});
}

// Figures B1 and B2 use the same forward recursion. The shear is the
// physical one: 0.5 seconds per cell, or one quarter of a service slot.
function carryAxes(rows,n) {
 const bottom=251;
 const X=(t,k=0)=>76+36*(t-.25*k), Y=k=>bottom-(bottom-48)*k/n;
 const old='#cb3841',next='#b63891';
 let g=text(20,24,'上游格号',D,13,'start',600);
 for(let k=0;k<=n;k+=n>8?2:1){
   g+=line(26,Y(k),663,Y(k))+text(19,Y(k)+4,k,F,11,'end');
 }
 for(const {t,g:green} of rows){
   g+=line(X(t,n),Y(n),X(t),Y(0),'#e1e9ef',.9);
   g+=box(X(t-1),bottom+3,36,5,green?T:R)+text(X(t),bottom+26,t,F,12);
 }
 g+=text(X(0),bottom+26,'0',F,12)+text(681,bottom+26,'步',F,12);
 g+=text(X(4,0),25,'第一周期',D,14,'middle',600)+text(X(12,0),25,'第二周期',D,14,'middle',600);
 g+=line(X(8,n),Y(n),X(8),Y(0),F,1.2,'stroke-dasharray="3 4"');
 for(const row of rows){
   const {t,cycle}=row;
   for(let k=1;k<=n;k++){
     const segment=(v,color,wait)=>{
       if(v<=0)return;
       g+=line(X(t,k),Y(k),X(t+Number(wait),wait?k:k-1),Y(wait?k:k-1),color,2.7,'opacity="'+Math.min(v,1)+'"');
     };
     segment(row.enter[k],D,false);
     segment(row.old[k],old,true);
     segment(row.transfer[k],'#008f9e',false);
     segment(row.wait[k],cycle?next:old,true);
     segment(row.exit[k],D,false);
   }
 }
 {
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
 const s=setup(root,hd('跨周期排队与二次停车')+'<div class="fine">每周期先红四步、再绿四步。第 8 步结束时仍有两辆车等待，观察它们接下来停在哪里。</div>'+ctl(player+range('step','查看步号',1,16))+
   legend([D,'行驶及首次停车点'],['#cb3841','第一周期 Xₜ⁽¹⁾'],['#008f9e','内部转移 Yₜ'],['#b63891','第二周期 Xₜ⁽²⁾'],[O,'再次停车'])+
   chart()+end,{step:9},(m,get,put)=>{
   const rows=queueDiagram(4,4,carryLesson(),7), t=m.step;
   value(get,'step',t,t+' / 16');
   let {g,X,old,next}=carryAxes(rows,7);
   g+=line(X(t,7),48,X(t),251,O,1.5,'stroke-dasharray="4 4"');
   const trajectory=g+'<path fill="'+D+'" d="M'+X(t)+' 253l-4 -7h8z"/>';
   g='';
   const Y=v=>430-34*v;
   g+=text(20,306,'排队车辆数（辆）',D,13,'start',600)+text(655,306,'虚线为总队长 Xₜ = Xₜ⁽¹⁾ + Xₜ⁽²⁾',F,12,'end');
   for(let j=0;j<=3;j++)g+=line(X(0),Y(j),X(16),Y(j))+text(65,Y(j)+4,j,F,12,'end');
   g+=line(X(8),319,X(8),430,F,1.2,'stroke-dasharray="3 4"');
   const curves=[r=>r.meanX[0],r=>r.meanX[1],r=>sum(r.meanX)];
   curves.forEach((fn,i)=>{
     const pts=[[X(0),Y(0)],...rows.map(row=>[X(row.t),Y(fn(row))])];
     g+=path(pts,[old,next,D][i],i===2?2:4,i===2?'stroke-dasharray="6 4"':'');
   });
   for(let j=0;j<=16;j++)g+=text(X(j),450,j,F,12);
   const row=rows[t-1];
   g+=line(X(t),317,X(t),432,O,1.6)+dot(X(t),Y(sum(row.meanX)),4,O);
   put('plot',svg(704,465,trajectory+g,'上图为车辆轨迹，下图为同一投影步的排队车辆数。'));
   put('numbers',stats(['第一周期 Xₜ⁽¹⁾',curves[0](row)+' 辆'],['第二周期 Xₜ⁽²⁾',curves[1](row)+' 辆'],['第 '+t+' 步总队长 Xₜ',curves[2](row)+' 辆']));
   put('note',t<8?'第一轮绿灯有四次放行机会。':t===8?'第一轮绿灯结束。两辆车仍停在第 5、6 格，跨入第二周期时位置不变。':
     t===9?'第 5 格的车前移至第 1 格再次停车。另一辆仍停在第 6 格。':
     t===10?'第二辆车从第 6 格移到第 2 格。两车都已转入新队列，总队长仍为 2 辆。':
     t<13?'两辆车在第 1、2 格等待第二轮绿灯。':t<16?'第二轮绿灯放行，上一周期的车辆陆续通过停止线。':'最后一辆车直接通过，两支队列均已清空。');
 });
 s.sequence(m=>{m.step=m.step%16+1;return m.step===16},850);
}
// A common clock and fixed colours connect the five regions to the balance
// equations. The blue rays are release waves, not vehicle trajectories.
function annotatedCycles(rows,t,small){
 const row=rows[t-1],parts=cycleSlice(row),N=18;
 const dx=30,X=(step,k=0)=>166+dx*(step-.25*k),Y=k=>392-18.5*k;
 const palette=['#13824f','#cb3841','#008f9e','#b63891','#ad6509'];
 const titles=['外部到达','上游排队','内部转移','下游排队','过线放行'];
 const symbol=['A','X','Y','X','B'];
 const unit=small?22:15,extra=small?24:17;
 const width=small?690:961,height=small?815:463;
 const order=['enter','old','transfer','wait','exit'];
 const label=(x,y,s,size=unit,c=F,anchor='middle',bold=400)=>text(x,y,s,c,size,anchor,bold);
 let z=label(10,30,'上游格号',unit,D,'start',600)+label(216,30,'第一周期',extra,D,'middle',600)+label(472,30,'第二周期',extra,D,'middle',600);
 for(let k=0;k<=N;k+=small?3:2){
   z+=line(X(1,k),Y(k),X(17,k),Y(k),'#dfebef',1)+label(X(1,k)-11,Y(k)+5,k,unit-1,F,'end');
 }
 for(let i=1;i<=17;i++)z+=line(X(i,N),Y(N),X(i),Y(0),'#deeaef',1);
 z+=line(X(8.5,N),Y(N),X(8.5),Y(0),'#758a99',1.3,'stroke-dasharray="4 4"');
 z+=line(X(t,N),Y(N),X(t),Y(0),'#e2ebef',11);
 // The first cycle gives context. In the second, each edge is weighted
 // by its own probability. Never repaint selected edges at a higher weight.
 let context='',groups=parts.map(()=>''),guides='',names='',dots='';
 for(const r of rows)for(let k=1;k<=N;k++){
   order.forEach((id,i)=>{
     const v=r[id][k];if(v<=0)return;
     const wait=!!parts[i].cycle;
     const edge=line(X(r.t,k),Y(k),X(r.t+Number(wait),wait?k:k-1),Y(wait?k:k-1),
       r.cycle?palette[i]:'#445865',r.cycle?4.5:2.8,'stroke-opacity="'+Math.min(1,v)+'"');
     if(!r.cycle)context+=edge;
     else groups[i]+=edge;
   });
 }
 z+=context;
 for(let j=0;j<5;j++)z+='<g class="phase-edges" data-kind="'+order[j]+'">'+groups[j]+'</g>';
 for(const first of [4,12]){
   // k=t-first. Stop at the last modelled time, even in the last green.
   const last=16;
   z+=line(X(first),Y(0),X(last,last-first),Y(last-first),'#3860ba',1.9,'stroke-dasharray="7 5"');
 }
 for(let i=1;i<=16;i++){
   z+=box(X(i-1)+.5,397,dx-1,6,rows[i-1].g?T:R,1);
   z+=label(X(i),427,i,unit-1,t===i?D:F,'middle',t===i?700:400);
 }
 z+=label(X(0),427,0,unit-1)+label(680,427,'步',unit,F,'end');
 z+='<path d="M'+X(t)+' 395l-6 -9h12z" fill="'+D+'"/>';
 z+=line(148,450,185,450,'#3860ba',2,'stroke-dasharray="7 5"')+label(196,456,'绿灯启动波',unit-1,F,'start');
 z+=label(659,456,'深浅表示各段出现概率',unit-1,F,'end');
 const now='第 '+t+' 步 · '+(row.g?'绿灯':'红灯');
 if(!small)z+=label(820,30,now,18,D,'middle',650);
 else z+=label(34,506,now,23,D,'start',650);
 const value=(p,queue)=>queue?(p>0&&p<.0005?'&lt;0.001':fx(p,3))+' 辆':percent(p,2);
 const desc=[];
 parts.forEach(({kind,cell:k,cycle,value:v},i)=>{
   const c=palette[i],queue=!!cycle,num=value(v,queue);
   const y=75+i*85,x=695;
   const before=queue?rows[t-2].meanX[cycle-1]:0;
   const display=queue?fx(before,3)+' → '+num:num;
   const ax=X(t+(queue ? .52 : 0),queue?k:k-.5),ay=Y(queue?k:k-.5);
   const name=titles[i],index=cycle?'⁽'+(cycle===1?'¹':'²')+'⁾':'';
   const mark=symbol[i]+'ₜ'+index;
   desc.push(name+mark+'，'+(queue?'平均':'概率')+num);
   // A marker names an existing edge; when the event is impossible there
   // must be no connector to an invented path (e.g. a red-light departure).
   const exists=row[kind][k]>0;
   if(exists&&!small){
     const pts=[[ax,ay],[ax+11,ay],[675,y],[x-6,y]];
     guides+='<g class="phase-leader" data-kind="'+kind+'">'+path(pts,'#fff',4.8)+path(pts,c,1.6)+'</g>';
   }
   if(exists){
     const px=small?ax+10:ax,py=small?ay-2:ay;
     dots+='<g class="phase-dot" data-kind="'+kind+'">'+dot(px,py,small?12.5:5.2,c)+
         (small?label(px,py+6,i+1,18,'#fff','middle',650):'')+'</g>';
   }
   const y2=552+i*60;
   if(i){
     const px=small?340:815,py=small?y2-29:y-32;
     names+=line(px,py-18,px,py-6,F,1.6)+'<path d="M'+px+' '+py+'l-5 -8h10z" fill="'+F+'"/>';
   }
   names+='<g class="phase-label" data-kind="'+kind+'" data-value="'+v+'">';
   if(small){
     names+=box(20,y2-27,648,37,c,4,.06)+dot(46,y2-8,14,c)+label(46,y2,i+1,21,'white','middle',650)+
       label(75,y2,name,23,D,'start',600)+label(242,y2,mark,26,c,'start',650)+
       label(360,y2,queue?'均值':'概率',20,F)+label(650,y2,display,22,c,'end',650);
   }else{
     names+=box(x,y-30,258,61,c,5,.065)+box(x,y-30,3.5,61,c,1)+
       label(x+12,y-6,(i+1)+'　'+name,17,D,'start',600)+label(940,y-6,mark,20,c,'end',650)+
       label(x+12,y+18,queue?'平均队长':'发生概率',15,F,'start')+label(940,y+18,display,16,c,'end',650);
   }
   names+='</g>';
 });
 return svg(width,height,z+guides+dots+names,now+'。'+desc.join('。')+'。蓝色虚线为绿灯启动波。');
}

function residual(root){
 const mobile=window.matchMedia('screen and (max-width:650px)');
 const s=setup(root,hd('跨周期排队的概率时空图')+
   '<div class="fine demand" aria-live="polite"></div>'+
   ctl('<label>每步到达概率 a<span class="rate-axis"><input type="range" class="rate" min="0" max="100" step="5"><span class="threshold">50% 临界</span></span><output class="rateNow"></output></label>'+
       range('step','第二周期读数',9,16)+player)+
   chart()+'<div class="slice-note"></div>'+end,{rate:65,step:13,fresh:true},(m,get,put)=>{
    const p=m.rate/100,rows=uniformCycles(p),first=rows[7],last=rows[15],t=m.step,row=rows[t-1];
    const regime=p<.5?'未饱和':p===.5?'临界饱和':'过饱和';
    const remaining=r=>percent(sum(r.total.slice(1)),2);
    const avg=r=>fx(sum(r.meanX),4)+' 辆';
    value(get,'rate',m.rate,m.rate+'%');value(get,'step',t,'第 '+t+' 步');
    put('demand','两周期共 16 步，均独立到达。每周期平均到达 <b>'+fx(8*p)+' 辆</b>，最多放行 4 辆，饱和度 <b>'+fx(2*p,2)+'（'+regime+'）</b>。');
    put('plot',annotatedCycles(rows,t,mobile.matches));
    put('slice-note','第 '+t+' 步末平均排队 <b>'+avg(row)+'</b>。'+
       (!p?'没有车辆到达。':!row.g?'红灯期间仍可从上游向下游转移，停止线不放行。':'上游向下游转移与停止线放行可以在同一步发生。'));
    put('numbers',stats(['周期末平均排队',avg(first)+' → '+avg(last)],['未清空概率',remaining(first)+' → '+remaining(last)],['第二周期再次停车',fx(sum(rows.map(r=>sum(r.again))),3)+' 辆']));
    put('note','箭头从第一周期末指向第二周期末。'+(p===0?'两周期均为空队。':
      p<.5?'平均需求低于容量，仍可能有车辆留到下一周期。':
      p===.5?'平均到达量等于容量。空闲的放行机会无法留到下一周期。':
      '平均需求每周期超过容量 '+fx(8*p-4)+' 辆。若需求持续，排队将不断累积。'));
 });
 mobile.addEventListener('change',s.draw);
 s.sequence(m=>{m.step++;return m.step===16},1300);
 const play=s.get('play'),toggle=play.onclick;
 play.onclick=()=>{
   if(s.m.fresh||s.m.step===16)s.set({step:9,fresh:false});
   toggle();
 };
 s.get('step').oninput=e=>s.set({step:+e.target.value,fresh:false});
 // No mode switch: a label temporarily isolates the corresponding family.
 const plot=s.get('plot');
 const focus=kind=>{
   plot.querySelectorAll('[data-kind]').forEach(el=>el.classList.toggle('subdued',!!kind&&el.dataset.kind!==kind));
 };
 plot.onpointerover=e=>focus(e.target.closest('.phase-label')?.dataset.kind);
 plot.onpointerleave=()=>focus(null);
 plot.onpointerup=e=>{if(e.pointerType!=='mouse')focus(null)};
}

/*ARTERIAL*/
const labs={validation,pool,overview,clockView,benchmark:()=>{},arterial,newell,six:pts,pts,carry,residual,likelihood,fullCycle,filter,realtime,uq/*GALLERY*/};
document.querySelectorAll('[data-experiment]').forEach(root=>labs[root.dataset.experiment](root));
connectStudies();
window.addEventListener('beforeprint',()=>hooks.forEach(reset=>reset()));
})();
