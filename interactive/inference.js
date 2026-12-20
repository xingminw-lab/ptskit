// Common random numbers reproduce the book's original 320 synthetic cycles.
// Only observed (projected step, stop cell) pairs enter the likelihood.
function arrivalExperiment(){
 const steps=[1,3,5,10];
 function generate(draws,n,a,phi){
   return draws.slice(0,n).map(c=>{
     const cars=[],reports=[];
     c.forEach(([u,w],i)=>{
       if(u>=a)return;
       const t=steps[i],rank=cars.length+1;
       const cell=4+rank>t?rank:0;
       cars.push(t);
       if(w<phi)reports.push([t,cell]);
     });
     return {cars,reports};
   });
 }
 function summarize(reports){
   const totals=Array(4).fill(0);
   let m=0,u=0,k=0;
   for(const list of reports){
     const early=list.filter(([t])=>t!==10);
     for(const [t] of list){totals[steps.indexOf(t)]++;m++}
     if(early.length){
       const [t,cell]=early.at(-1);
       u+=steps.indexOf(t)+1-early.length;
       k+=(cell||1)-early.length;
     }
   }
   return {n:4*reports.length,m,u,k,totals};
 }
 function estimate({n,m,u,k},rank){
   const grid=Array.from({length:49},(_,i)=>(i+1)/50),p=[];
   for(const a of grid)for(const phi of grid){
     const v=a*phi,q=a*(1-phi)/(1-v);
     p.push(m*Math.log(v)+(n-m)*Math.log1p(-v)+(rank?k*Math.log(q)+(u-k)*Math.log1p(-q):0));
   }
   const mx=Math.max(...p),d=p.map(v=>Math.exp(v-mx)),total=d.reduce((x,y)=>x+y,0);
   const marginal=outer=>{
     const v=grid.map((_,i)=>grid.reduce((r,_,j)=>r+d[outer?49*i+j:49*j+i]/total,0));
     const at=q=>{let s=0;return grid[v.findIndex(x=>(s+=x)>=q)]};
     return [grid.reduce((s,x,i)=>s+x*v[i],0),at(.05),at(.95)];
   };
   return {a:marginal(true),phi:marginal(false),heat:d.map(x=>Math.round(255*x))};
 }
 return {generate,summarize,estimate,steps};
}
if(typeof module!=='undefined'&&module.exports)module.exports=arrivalExperiment;

function uq(root){
 const model=arrivalExperiment();
 const s=setup(root,hd('从到达与上报记录估计两个参数')+
   '<div class="fine">每步 2 秒，前四步红灯。各周期仅第 1、3、5、10 步可能有车按自由流速度抵达停止线。用 a 生成车辆，再以 φ 的概率独立抽取上报车。</div>'+
   ctl(range('rate','来车概率 a',5,95,5)+range('share','每车上报概率 φ',5,95,5))+
   ctl(buttons('choice',[[20,'20 周期'],[80,'80 周期'],[320,'320 周期']])+'<span class="samplecount"></span>')+
   '<div class="history"></div><div class="fine sample-note"></div>'+
   '<div class="postpair">'+chart('counts')+chart('rank')+'</div>'+
   '<div class="readline"></div><div class="note"></div>'+
   '<details class="traces"><summary>逐周期查看合成车队与上报事件</summary><div class="records"></div></details>',
   {choice:80,rate:50,share:20},(m,get,put)=>{
     const a=m.rate/100,phi=m.share/100,n=m.choice;
     value(get,'rate',m.rate,m.rate+'%');value(get,'share',m.share,m.share+'%');select(root,'choice',n);
     const batch=model.generate(data.uniforms,n,a,phi),e=model.summarize(batch.map(b=>b.reports));
     const total=batch.reduce((s,b)=>s+b.cars.length,0);
     const counts=model.estimate(e,false),rank=model.estimate(e,true);
     put('samplecount',e.n+' 次机会，来车 '+total+' 辆，上报 '+e.m+' 辆');
     const row=(name,fn,cl)=>'<tr class="'+cl+'"><th scope="row">'+name+'</th>'+seq(10,i=>'<td>'+fn(i+1,model.steps.indexOf(i+1))+'</td>').join('')+'</tr>';
     const num=(j,fn)=>j<0?'—':fn();
     put('history','<table><tbody>'+row('投影步号',t=>t,'cycle-clock')+
       row('来车概率',(_,j)=>num(j,()=>m.rate+'%'),'true-row')+
       row('合成来车',(t,j)=>num(j,()=>batch.filter(b=>b.cars.includes(t)).length),'true-row')+
       row('收到报告',(_,j)=>num(j,()=>e.totals[j]),'observed-row')+'</tbody></table>');
     put('sample-note','灰色两行是生成条件与真值。估计器只能看到上报事件。停在第 3 格意味着前面有两辆车，即使这两辆车都没有上报。');
     function plot(p,label){
       const X=a=>42+246*a,Y=v=>278-246*v;
       let g=text(164,19,label,D,14,'middle',600)+box(42,32,246,246,'#eff4f6');
       p.heat.forEach((v,i)=>{if(v)g+=box(X((1+Math.floor(i/49))/50)-2.46,Y((i%49+1)/50)-2.46,4.98,4.98,B,0,Math.sqrt(v/255))});
       for(let k=0;k<=5;k++)g+=text(X(k/5),295,fx(k/5),F,11.5)+text(35,Y(k/5)+4,fx(k/5),F,11.5,'end');
       g+=text(16,18,'φ',D,15)+text(166,313,'来车概率 a',D,12);
       g+=line(X(a)-6,Y(phi),X(a)+6,Y(phi),O,2.1)+line(X(a),Y(phi)-6,X(a),Y(phi)+6,O,2.1);
       // Projections onto the axes are marginal intervals, not a joint rectangle.
       g+=line(X(p.a[1]),280,X(p.a[2]),280,T,4)+line(40,Y(p.phi[1]),40,Y(p.phi[2]),T,4);
       g+=text(160,336,'a　'+percent(p.a[0])+'　['+percent(p.a[1])+', '+percent(p.a[2])+']',D,12.5)+
          text(160,355,'φ　'+percent(p.phi[0])+'　['+percent(p.phi[1])+', '+percent(p.phi[2])+']',D,12.5);
       return svg(320,365,g,label+'。横轴到达概率，纵轴渗透率。');
     }
     put('counts',plot(counts,'只用报告数'));put('rank',plot(rank,'再用停车和直通记录'));
     put('readline','只数报告，能估计的是乘积 aφ ≈ '+percent(e.m/e.n)+'。'+(e.u?'加入排位信息后，在 '+e.u+' 个原本没有报告的机会中，可以推断共来了 '+e.k+' 辆车。':'这批报告没有提供额外的排位约束。')+
       '来车概率的 90% 可信区间从 '+percent(counts.a[1])+'–'+percent(counts.a[2])+' 变为 '+percent(rank.a[1])+'–'+percent(rank.a[2])+'。');
     put('note','深蓝表示相对后验密度高，橙色十字为生成真值。青色轴段与方括号为 90% 等尾区间，括号前为后验均值。');
     function logs(){
       if(!get('traces').open)return;
       const lines=batch.map(({cars,reports},i)=>'<tr class="'+(i===21?'included':'')+'"><td>'+(i+1)+'</td><td>'+(cars.join('、')||'无')+'</td><td>'+(reports.map(([t,c])=>'第 '+t+' 步'+(c?'停第 '+c+' 格':'直通')).join('，')||'无')+'</td></tr>');
       put('records','<table><thead><tr><th>周期</th><th>来车步号（核对用）</th><th>可用报告</th></tr></thead><tbody>'+lines.join('')+'</tbody></table>');
     }
     get('traces').ontoggle=logs;logs();
   });
}
