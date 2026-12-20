// A single decision at C, conditional on the reference corridor inflows.
// No downstream recomputation or claim of closed-loop performance.
function returnOptions(network,diagram,weights){
 const paths=network.forecast(network.base,false).paths;
 const arrivals=paths.map(p=>Array.from(p.rows.find(r=>r.id===2).a));
 const total=a=>a.reduce((u,v)=>u+v,0);
 const count=total(arrivals.map(total));
 return [0,1,2].map(extra=>{
   const start=network.red-2+extra;
   const waits=arrivals.map(a=>2*total(diagram(start,network.period-start,a,1).map(r=>r.q)));
   return {extra,start,clear:total(weights.slice(0,extra+1)),waits,delay:total(waits)/count};
 });
}
if(typeof module!=='undefined' && module.exports)module.exports=returnOptions;

function coordination(root){
 const net=arterialModel();
 const prior=opening(data.history.a,data.history.phi).prior.slice(0,3);
 const plans=[prior,[0,0,1]].map(p=>returnOptions(net,queueDiagram,p));
 const arrivals=net.forecast(net.base,false).paths.map(p=>p.rows.find(r=>r.id===2).a);
 setup(root,hd('C 路口的支路清空与主线返绿')+
  '<div class="fine">沿用六路口原方案，主线于第 50 秒开绿。支路最小绿已满足，还可放行 0、1 或 2 步。选择支路报告的内容，观察两个方向的主线车队。</div>'+
  ctl(buttons('choice',[[0,'仅知到达'],[1,'已知停在第 3 格']])+range('level','清空概率阈值',70,100))+
  legend([B,'到达概率'],[T,'主线有效绿灯'],[O,'所选方案'])+chart()+end,
  {level:85,choice:0},(m,get,put)=>{
    const set=plans[m.choice],s=set.find(row=>row.clear>=m.level/100-1e-9);
    select(root,'choice',m.choice);value(get,'level',m.level,m.level+'%');
    let z=text(33,22,'主线到达与放行时段',D,14,'start',600);
    const X=i=>34+8*i;
    for(let i=0;i<=45;i+=5)z+=text(X(i),224,2*i,F,11);
    arrivals.forEach((a,k)=>{
      const y=113+86*k;
      z+=text(34,y-61,k?'北向　B → C':'南向　D → C',D,13,'start');
      a.forEach((v,j)=>{z+=box(X(j),y-50*v,6.6,50*v,B,1)});
      z+=box(X(0),y,X(s.start)-34,5,R)+box(X(s.start),y,X(45)-X(s.start),5,T);
    });
    z+=line(X(s.start),33,X(s.start),206,O,1.8,'stroke-dasharray="4 3"')+text(212,249,'干线时钟（秒）');
    for(const [i,h] of ['延长','清空概率','主线延误'].entries())z+=text(457+88*i,22,h,D,14,'middle',600);
    set.forEach((row,j)=>{
      const y=66+j*54;
      if(row===s)z+=box(422,y-24,258,40,'#fceede',5);
      [row.extra*2+' 秒',percent(row.clear,2),fx(row.delay)].forEach((h,i)=>z+=text(457+88*i,y,h,row===s?O:D,14,'middle',row===s?600:400));
    });
    z+=text(549,222,'主线延误为两向合计的车均值',F,12)+text(549,243,'单位为秒/辆，仅计 C 路口',F,12);
    put('plot',svg(704,260,z,'不同相位延长时间下支路清空与主线等待的关系'));
    put('numbers',stats(['支路再放行',2*s.extra+' 秒'],['主线开始放行',s.start*2+' 秒'],['支路未清空概率',percent(Math.max(0,1-s.clear),2)]));
    put('note','选择满足阈值的最短延长时间。'+(m.choice?'停车位置确定了步末还有两辆，需再放行两步。':'若阈值高于 87.04%，需要再放行两步。')+'到达曲线取自原方案，主线绿灯结束时刻固定。');
  });
}
