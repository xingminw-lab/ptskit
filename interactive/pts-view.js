// Empty initial queue, one red then one green, independent Bernoulli arrivals.
// n is the UPSTREAM endpoint of n -> n-1. A car stopping at n never traverses it.
// Factor the event for the reader independently of the forward PTS recursion.
function edgeFactors(rows,t,n,kind){
 const row=rows[t-1],prev=rows[t-2],prior=prev?prev.total:[1];
 const mass=xs=>xs.reduce((s,p)=>s+p,0);
 if(kind==='wait'){
   const need=n-row.g;
   return {type:'wait',need,p:need>0?mass(row.total.slice(need)):0};
 }
 if(n<=row.g){
   // These disjoint cases include direct crossings once, even on an empty green.
   const queued=mass(prior.slice(1)),direct=row.a*prior[0];
   return {type:'out',queued,direct,p:queued+direct};
 }
 const limit=n-2-(prev?prev.g:0);
 const cdf=mass(prior.slice(0,Math.max(0,limit+1)));
 return {type:'in',limit,cdf,p:row.a*cdf};
}
// Partition a segment event into disjoint queue lengths. Use the same
// ordered list for the sum, the highlighted cells, and the arithmetic.
function edgeSum(rows,t,n,kind){
 const f=edgeFactors(rows,t,n,kind),row=rows[t-1];
 const prior=t===1?[1]:rows[t-2].total;
 const index=f.type==='wait'?t:t-1,dist=f.type==='wait'?row.total:prior;
 const queue=(q,p)=>({id:'q'+index+'-'+q,q,p,step:index});
 const terms=[];
 for(let q=dist.length-1;q>=0;q--){
   if(!dist[q])continue;
   if(f.type==='wait'?f.need>0&&q>=f.need:f.type==='in'?q<=f.limit:q>0)
     terms.push(queue(q,dist[q]));
 }
 const arrive={id:'in',p:row.a,step:t};
 const direct=f.type==='out'&&row.a>0?queue(0,prior[0]):null;
 return {...f,terms,arrive,directTerm:direct};
}
if(typeof module!=='undefined'&&module.exports){
 module.exports=edgeFactors;
 module.exports.edgeSum=edgeSum;
}

// An edge, a queue-length marginal, and the raw count always share a clock.
function pts(root){
 const counter=ptsCounter(),banks={};
 const exact=(p,d=2)=>{
   const scale=10**d,rounded=Math.round(100*p*scale);
   if(p>0&&!rounded)return '&lt;'+(1/scale)+'%';
   if(p<1-1e-12&&rounded===100*scale)return '&gt;'+(100-1/scale)+'%';
   return (rounded/scale)+'%';
 };
 const classic=root.dataset.experiment==='six';
 root.innerHTML=hd(classic?'六步周期的轨迹与排队分布':'十步周期的轨迹与排队分布')+
  '<div class="fine">'+(classic?'前三步红灯，各有一次独立到达机会。后三步绿灯，无新车到达。':'第 1、3、5、10 步各有一次独立到达机会。其余步无车到达。')+'每步 2 秒，每个绿灯步至多放行一辆。</div>'+

  ctl(range('common',classic?'红灯各步到达概率':'每次机会的到达概率',0,100,5)+(classic?'':range('red','红灯步数',1,9)))+
  '<div class="edge-fig"></div><div class="readline" aria-live="polite"></div>'+
  '<div class="numbers"></div><div class="note"></div>'+
  (classic?'':'<details class="edit"><summary>按步绘制到达曲线与切换坐标</summary>'+
    '<div class="arrange">在各列拖动，单独改变这一步的到达概率。<span class="greenAt"></span></div>'+
    '<div class="profile" role="group" aria-label="每步到达概率"></div>'+
    ctl(menu('view',[[1,'物理时空图'],[0,'Newell 坐标']],'时空坐标'))+'</details>')+
  '<details class="edges"><summary>逐格核对轨迹段概率</summary>'+
  ctl(range('slot','核对第',1,10)+menu('trials',[[80,'逐车抽样 80 轮'],[4096,'逐车抽样 4,096 轮']],'抽样次数'))+
  '<div class="matrix"></div></details>'+
  '<details class="paths"><summary>展开到达历史</summary><div class="histories"></div></details>';
 const get=n=>root.querySelector('.'+n);
 get('edges').hidden=true;
 let a,red,t,n,N,physical,rows,emp,K,k,kind,hist,drag;
 const prob=(r,j,key)=>key==='wait'?r.wait[j]:r.enter[j]+r.exit[j];
 const label=key=>key==='wait'?'等待':'行驶';
 function reset(len=classic?6:10){
   n=len;a=counter.base(n);red=n===10?4:3;t=red+(n===10?1:0);k=2;kind='wait';
   physical=1;N=80;if(!classic){get('edit').open=false;get('view').value='1';}get('trials').value='80';
   if(!classic)get('red').max=n-1;
   get('slot').max=n;
   get('edges').open=get('paths').open=false;
   const profile=get('profile');
   if(classic){recalculate();return}
   profile.style.setProperty('--steps',n);
   profile.innerHTML=a.map((_,i)=>'<button class="column" role="slider" type="button" data-i="'+i+
     '" aria-label="第 '+(i+1)+' 步到达概率" aria-valuemin="0" aria-valuemax="100"><small></small><span class="well"><i></i></span><span class="stepno">'+(i+1)+'</span></button>').join('');
   recalculate();
 }
 function recalculate(){
   if(!banks[n])banks[n]=counter.bank(data.uniforms,n);
   rows=queueDiagram(red,n-red,a,n);
   emp=counter.simulate(a,red,banks[n],N);
   hist=counter.histories(a,red);
   K=Math.max(4,...rows.map(r=>1+r.wait.findLastIndex(p=>p>0)));
   K=Math.min(n,K);k=Math.min(k,K);draw();
 }
 function selectEdge(time,cell,key,focus=false){
   t=time;k=cell;kind=key;draw();
   if(focus)get('matrix').querySelector('[data-cell="'+k+'"][data-kind="'+kind+'"]')?.focus({preventScroll:true});
 }
 function draw(){
   const row=rows[t-1],sample=emp[t-1],values=row.total;
   if(!classic)value(get,'red',red,red+' / '+n);value(get,'slot',t,t+' 步');
   const base=counter.base(n),v=a[0],custom=a.some((p,i)=>p!==(base[i]?v:0));
   value(get,'common',Math.round(v*100),custom?'自定':fx(100*v)+'%');
   root.querySelector('.fine').textContent=(custom?'到达概率采用下方逐步指定的曲线。拖动统一概率滑杆可恢复四次机会。':classic?'前三步红灯，各有一次独立到达机会。后三步绿灯，无新车到达。':'第 1、3、5、10 步各有一次独立到达机会。其余步无车到达。')+'每步 2 秒，每个绿灯步至多放行一辆。';
   if(!classic){
   get('greenAt').textContent='第 '+2*red+' 秒开绿';
   get('profile').querySelectorAll('.column').forEach((el,i)=>{
     const v=Math.round(100*a[i]);
     el.setAttribute('aria-valuenow',v);el.setAttribute('aria-valuetext',v+'%');
     el.classList.toggle('selected',i+1===t);
     el.querySelector('small').textContent=v+'%';
     el.querySelector('i').style.height=v+'%';
     el.querySelector('.stepno').style.borderColor=i<red?R:T;
   });
   }
   const denom=physical?2:1,begin=physical?Math.min(0,2-K*.5):0;
   const residual=1-(rows.at(-1).total[0]||0);
   const stop=denom*(n+(rows.at(-1).wait.some(p=>p>0)?1:0));
   const W=525,H=410,x0=52,x1=502;
   const maxQ=Math.max(3,...rows.map(r=>r.total.length-1));
   const h=216/(1+maxQ),dx=446/n,top=99,cellTop=j=>top+(maxQ-j)*h;
   // In the red phase queue rank and stop cell coincide. After release
   // the waiting event uses a shifted tail of the queue-length distribution.
   const baseY=cellTop(0)+h/2,Y=j=>baseY-j*(baseY-72)/K;
   const S=u=>x0+(x1-x0)*(u-begin)/(stop-begin);
   const X=(i,j=0)=>S(i*denom-(physical?j*.5:0));
   let g=text(27,30,physical?'上游距离（米）':'上游格号',D,18,'start',600);
   g+=line(192,24,213,24,B,5)+text(222,30,'行驶',F,17,'start')+line(275,24,296,24,T,5)+text(305,30,'等待',F,17,'start');
   g+=text(508,30,'深色表示高概率',F,15,'end');
   for(let j=0;j<=K;j++)g+=line(x0,Y(j),x1,Y(j))+text(40,Y(j)+4,physical?j*7.5:j,F,16,'end');
   for(let i=0;i<=n;i++){
     g+=line(X(i),60,X(i),baseY,'#e2ebef',.9)+text(X(i),baseY+34,i*denom,i===t?T:F,16,'middle',i===t?700:400);
     if(i)g+=box(X(i-1)+.7,baseY+8,X(i)-X(i-1)-1.4,5,i<=red?R:T,1);
   }
   if(begin<-1)g+=text(x0,baseY+34,begin,F,14);
   g+=text(275,365,physical?'物理时刻（秒）':'投影步号',D,16);
   g+='<path d="M'+X(t)+' '+(baseY+5)+'l-5 -8h10z" fill="'+D+'"/>';
   let hit='',mark='';
   for(const r of rows)for(let j=1;j<=K;j++)for(const key of ['move','wait']){
     const p=prob(r,j,key),on=t===r.t&&j===k&&key===kind;
     if(!p)continue;
     const move=key==='move',c=move?B:T;
     const seg=[X(r.t,j),Y(j),move?X(r.t,j-1):X(r.t+1,j),Y(move?j-1:j)];
     g+=line(...seg,c,7,'opacity="'+Math.min(1,p)+'"');
     if(on){
       // Outline the edge without repainting its interior and changing its opacity.
       const [x,y,u,v]=seg,d=5/Math.hypot(u-x,v-y),dx=(v-y)*d,dy=(x-u)*d;
       mark=line(x+dx,y+dy,u+dx,v+dy,O,1.8)+line(x-dx,y-dy,u-dx,v-dy,O,1.8)+
         dot(x,y,3.7,O)+dot(u,v,3.7,O);
     }
     hit+=line(...seg,'transparent',16,'style="cursor:pointer" data-t="'+r.t+'" data-cell="'+j+'" data-kind="'+key+'"');
   }
   const plot=svg(W,H,g+mark+hit,'点击任意行驶或等待段查看概率。底端为停止线，灯带上方的三角形标出选中步。');
   const equal=hist.every(item=>Math.abs(item.p-1/hist.length)<1e-10);
   const scale=n===6?10000:1000;
   const fmt=p=>p===0||Math.abs(p-1)<1e-13?String(Math.round(p)):equal&&hist.length<=16?Math.round(p*hist.length)+'/'+hist.length:p<.001?'&lt;.001':p>.999?'&gt;.999':String(Math.round(p*scale+1e-10)/scale).replace(/^0\./,'.');
   const factors=edgeSum(rows,t,k,kind),p=prob(row,k,kind);
   const {type,need,limit}=factors;
   const selected=new Set(factors.terms.map(term=>term.id));
   const isDirect=!!factors.directTerm;
   let table=text(264,25,'到达、步末排队与离开概率',D,19,'middle',600);
   table+=text(58,51,'步号',F,16,'end')+text(58,82,'到达',B,17,'end',600)+
          text(58,342,'离开',B,17,'end',600)+text(58,372,'均值',T,17,'end',600);
   table+=line(66,96,516,96)+line(66,317,516,317)+line(66,354,516,354);
   for(let j=0;j<=maxQ;j++)table+=text(58,cellTop(j)+h*.5+6,j+' 辆',F,16,'end');
   function ring(x,y,height,part,color=O){
     return '<rect data-factor="'+part+'" x="'+(x+1.4)+'" y="'+(y+1.4)+'" width="'+(dx-2.8)+'" height="'+(height-2.8)+'" rx="2" fill="none" stroke="'+color+'" stroke-width="2.6"/>';
   }
   for(const r of rows){
     const x=70+dx*(r.t-1),mid=x+dx/2,chosen=r.t===t;
     table+=text(mid,51,r.t,chosen?D:F,17,'middle',chosen?700:500);
     for(const [id,value,y] of [['in',r.a,60],['out',r.b,319]]){
       const active=chosen&&(id==='in'?type==='in'&&limit>=0||isDirect:type==='out');
       const arrival=id==='in';
       const show=fmt(value);
       table+=box(x+1,y+1,dx-2,31,active?(arrival?'#e6f1ff':'#d8f2ed'):'#e3f2ee',2);
       if(active)table+=ring(x,y,33,id,arrival?B:T);
       table+=text(mid,y+22,show,active&&!arrival?T:B,n===6?18:show.length>=5?13:15,'middle',active?700:500);
     }
     for(let j=0;j<=maxQ;j++){
       const value=r.total[j]||0,y=cellTop(j);
       const shade='rgb('+[238,245,249].map((a,i)=>Math.round(a+([19,95,148][i]-a)*value)).join(',')+')';
       const key='q'+r.t+'-'+j,operand=selected.has(key);
       const empty=isDirect&&j===0&&r.t===t-1;
       const highlight=operand||empty;
       table+=box(x+1.4,y+1.4,dx-2.8,h-2.8,shade,2);
       if(highlight)table+=ring(x,y,h,key,empty?B:O);
       table+=text(mid,y+h*.5+5,fmt(value),value>.64?'white':D,Math.min(n===6?(fmt(value).length>=5?17:19):fmt(value).length>=5?13:15.8,h*.77),'middle',highlight?700:450);
       table+='<rect x="'+x+'" y="'+y+'" width="'+dx+'" height="'+h+'" fill="transparent"><title>第 '+r.t+' 步末，'+j+' 辆，概率 '+exact(value,4)+'，抽样 '+(emp[r.t-1].queue[j]||0)+' / '+N+'</title></rect>';
     }
     // A plus on a shared border denotes mutually exclusive queue lengths.
     for(let j=1;j<=maxQ;j++){
       if(selected.has('q'+r.t+'-'+j)&&selected.has('q'+r.t+'-'+(j-1))){
         const cy=cellTop(j-1),radius=Math.min(8,h*.23);
         table+=dot(mid,cy,radius,'#fff5e7')+line(mid-radius*.63,cy,mid+radius*.63,cy,O,2)+line(mid,cy-radius*.63,mid,cy+radius*.63,O,2);
       }
     }
     table+=text(mid,372,n===6?fx(r.q,3):fx(r.q,3).replace(/^0\./,'.'),T,n===6?19:14.1,'middle',600);
   }
   table+=text(270,401,'每列排队概率之和为 1，小数为近似值',F,15);
   get('edge-fig').innerHTML='<div class="edgeSpace">'+plot+'</div><div class="qdist">'+svg(W,H,table,'逐步到达概率、步末排队分布、离开概率与平均排队车辆数。排队车辆数自下向上递增。橙框内各项相加，蓝框标出乘数，绿框标出离开概率。')+'</div>';
   const count=sample[kind][k],f=count/N;
   const step='第 '+t+' 步',edge=kind==='wait'?'第 '+k+' 格等待':'第 '+k+' 格 → '+(k===1?'停止线':'第 '+(k-1)+' 格');
   const hits=hist.filter(item=>counter.hits(item,t,k,kind));
   const sub=i=>'<sub>'+i+'</sub>';
   const varAt=(v,i)=>'<i>'+v+'</i>'+sub(i);
   const mass=(i,q)=>varAt('p',i)+'('+q+')';
   const sumOf=(i,condition)=>'<span class="sum-op"><span>∑</span><small>'+condition+'</small></span>'+mass(i,'<i>k</i>');
   const fraction=equal&&hist.length<=16;
   const small=v=>v>0&&v<.0000005;
   const decimal=v=>small(v)?v.toExponential(2):fx(v,6);
   const approx=v=>!fraction&&Math.abs(Number(decimal(v))-v)>1e-14;
   const literal=v=>fraction?fmt(v):decimal(v);
   const chip=term=>{
     const desc=term.id==='in'?'第 '+t+' 步到达':term.step===0?'初始空队':'第 '+term.step+' 步末排队 '+term.q+' 辆';
     return '<span class="term '+(term.id==='in'?'arrival':term.q===0&&type==='out'?'empty':'queue')+'" data-from="'+term.id+'" title="'+desc+'">'+literal(term.p)+'</span>';
   };
   const terms=factors.terms,arrival=factors.arrive,direct=factors.directTerm;
   const add=terms.map(chip).join(' + ')||'0';
   let reasoning,formula,arithmetic=add;
   if(type==='wait'){
     reasoning=need>0?'第 '+t+' 步末至少有 '+need+' 辆车排队，第 '+k+' 格才有车等待。':'启动波已通过第 '+k+' 格，该格已无车等待。';
     if(need>0&&row.g)reasoning='绿灯已持续 '+row.g+' 步。第 '+k+' 格是启动波上游的第 '+need+' 格，队中至少有 '+need+' 辆车时，这里仍有车等待。';
     formula=need<=0?'0':'P('+varAt('X',t)+' ≥ '+need+') = '+sumOf(t,'k ≥ '+need);
   }else if(type==='out'){
     formula=varAt('b',t)+' = '+sumOf(t-1,'k ≥ 1');
     reasoning='第 '+(t-1)+' 步末有车排队，本步就能放行一辆。';
     if(direct){
       formula+=' + '+varAt('a',t)+' × '+mass(t-1,0);
       arithmetic+=' + <span class="product">('+chip(arrival)+' × '+chip(direct)+')</span>';
       reasoning+='若上一步末为空队，本步到达的车可以直接通过。';
     }else{
       formula+=' = 1 − '+mass(t-1,0);
       reasoning+='本步没有新车到达，空队时没有车通过。';
     }
   }else if(limit<0){
     reasoning='红灯期间不能通过停止线。';formula='0';
   }else{
     const before=t===1?'初始队列为空':limit===0?'第 '+(t-1)+' 步末为空队':'第 '+(t-1)+' 步末至多排 '+limit+' 辆';
     reasoning=before+'，本步新到的车才能经过该段。';
     formula=varAt('a',t)+' × '+(limit===0?mass(t-1,0):sumOf(t-1,'0 ≤ k ≤ '+limit));
     arithmetic=chip(arrival)+' × '+(terms.length>1?'('+add+')':add);
   }
   const approximate=approx(p)||terms.some(u=>approx(u.p))||(direct&&approx(direct.p));
   const num=fraction&&hist.length>1?hits.length+' / '+hist.length:literal(p);
   const result='<strong class="result"'+(type==='out'?' data-from="out"':'')+'>'+num+'</strong>';
   const op=approximate?' ≈ ':' = ';
   const calc=formula==='0'?'':arithmetic+'<span class="equals">'+op+result+'</span>';
   if(!p)reasoning+=' 图中不绘制概率为零的线段。';
   get('readline').innerHTML='<div class="rule"><b>'+step+' · '+edge+'</b><span class="symbolic">'+formula+
     '</span><strong class="chance">'+exact(p,4)+'</strong></div>'+
     (calc?'<div class="arithmetic">'+calc+'</div>':'')+'<div class="reason">'+reasoning+'</div>';
   const number=sum(a),delay=number?fx(2*sum(rows.map(r=>r.q))/number,3)+' 秒/辆':'无来车';
   get('numbers').innerHTML=stats(['第 '+t+' 步平均排队',fx(row.q,3)+' 辆'],['空队概率',exact(values[0]||0)],residual>1e-12?['周期末未清空',exact(residual)]:['车均延误',delay]);
   get('note').textContent=(residual>1e-12?'本轮可能未清空。末步等待段延伸到下一步，不推算下一轮。':'')+
     (begin<0?'负时刻代表车辆在周期开始前已驶入图示范围。':'')+
     '点选行驶段或等待段，查看上方算式。'+(physical?'行驶段沿斜线向下投影到停止线读步号。':'横轴与表中步号一致。');
   get('edges').querySelector('summary').textContent=step+' · 轨迹段概率与抽样频率';
   get('paths').querySelector('summary').textContent='到达历史 · '+hist.length+' 种中有 '+hits.length+' 种经过所选线段';
   let matrix='<div class="fine">固定随机数，逐车确定首次停车与过线时刻。所选线段在 '+N+' 轮中出现 '+count+' 次，频率 '+exact(f)+'，理论概率 '+exact(p)+'。</div><table><thead><tr><th>格号</th><th>行驶段概率</th><th>逐车频率</th><th>等待段概率</th><th>逐车频率</th></tr></thead><tbody>';
   for(let j=K;j>=1;j--){
     matrix+='<tr><th scope="row">'+j+'</th>';
     for(const key of ['move','wait']){
       const pr=prob(row,j,key),num=sample[key][j];
       matrix+='<td><button type="button" data-kind="'+key+'" data-cell="'+j+'" aria-label="第 '+j+' 格'+label(key)+'概率 '+exact(pr)+'" aria-pressed="'+(key===kind&&j===k)+'">'+exact(pr)+'</button></td><td>'+exact(num/N)+'</td>';
     }
     matrix+='</tr>';
   }
   get('matrix').innerHTML=matrix+'</tbody></table><div class="fine">行驶段从该格向停止线前进一格。等待段在该格停留一步。每一项表示整轮中该段出现的概率。</div>';
   function fillPaths(){
     if(!get('paths').open)return;
     const bits=hist.map(item=>{
       const ok=counter.hits(item,t,k,kind);
       const q=item.cars.filter(c=>c.arrive<=t&&c.pass>t).length;
       return '<tr class="'+(ok?'included':'')+'"><td>'+item.arr.join(' ')+'</td><td>'+exact(item.p,4)+'</td><td>'+q+' 辆</td><td>'+(ok?'✓':'—')+'</td></tr>';
     });
     get('histories').innerHTML='<div class="fine">每位对应一步，1 表示来车，0 表示没有来车。浅绿色行的概率之和为 '+exact(p)+'。</div><div class="records"><table><thead><tr><th>到达序列</th><th>概率</th><th>步末排队</th><th>经过</th></tr></thead><tbody>'+bits.join('')+'</tbody></table></div>';
   }
   get('paths').ontoggle=fillPaths;fillPaths();
 }
 function edgeClick(e){
   const el=e.target.closest('[data-cell]');if(!el)return;
   selectEdge(+el.dataset.t||t,+el.dataset.cell,el.dataset.kind,e.detail===0);
 }
 get('matrix').onclick=get('edge-fig').onclick=edgeClick;
 // Trace a term across the calculation and the table without extra controls.
 const link=e=>{
   const node=e.target.closest('[data-from]');
   for(const r of root.querySelectorAll('[data-factor]'))
     r.classList.toggle('lit',!!node&&e.type==='pointerover'&&r.dataset.factor===node.dataset.from);
 };
 get('readline').onpointerover=get('readline').onpointerout=link;
 get('slot').oninput=e=>{t=+e.target.value;draw()};
 get('trials').onchange=e=>{N=+e.target.value;recalculate()};
 get('common').oninput=e=>{a=counter.base(n).map(p=>p?+e.target.value/100:0);recalculate()};
 get('reset').onclick=()=>reset();hooks.push(()=>reset());reset();
 if(classic)return;
 get('red').oninput=e=>{red=+e.target.value;recalculate()};
 get('view').onchange=e=>{physical=+e.target.value;draw()};
 const profile=get('profile');
 function paint(event){
    const rect=profile.getBoundingClientRect(),well=profile.querySelector('.well').getBoundingClientRect();
    const i=Math.max(0,Math.min(n-1,Math.floor(n*(event.clientX-rect.left)/rect.width)));
    const v=Math.max(0,Math.min(20,Math.round(20*(well.bottom-event.clientY)/well.height)));
    const first=drag?.i??i,steps=Math.abs(i-first);
    for(let u=0;u<=steps;u++)a[first+Math.sign(i-first)*u]=Math.round(steps?drag.v+(v-drag.v)*u/steps:v)/20;
    drag={i,v};recalculate();
 }
 profile.onpointerdown=e=>{if(e.button!==0)return;profile.setPointerCapture(e.pointerId);paint(e)};
 profile.onpointermove=e=>{if(drag&&profile.hasPointerCapture(e.pointerId))paint(e)};
 profile.onpointerup=profile.onpointercancel=profile.onlostpointercapture=()=>{drag=null};
 profile.onkeydown=e=>{
   const col=e.target.closest('.column');if(!col)return;
   const i=+col.dataset.i,keys={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,Home:-20,End:20};
   if(!(e.key in keys))return;
   e.preventDefault();a[i]=Math.max(0,Math.min(20,Math.round(a[i]*20)+keys[e.key]))/20;recalculate();
 };
}
