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
  '<div class="fine">沿用六路口原方案，主线于第 50 秒开绿。支路最小绿已满足，还可放行 0、1 或 2 步。选择支路报告的内容，观察主线上的来车是否遇到红灯。</div>'+
  ctl(buttons('choice',[[0,'仅知到达'],[1,'已知停在第 3 格']])+range('level','清空概率阈值',70,100))+
  legend([B,'平均到达量'],[T,'主线有效绿灯'],[O,'所选方案'])+chart()+end,
  {level:85,choice:0},(m,get,put)=>{
    const set=plans[m.choice],s=set.find(row=>row.clear>=m.level/100-1e-9);
    select(root,'choice',m.choice);value(get,'level',m.level,m.level+'%');
    const X=i=>62+i*12.8,Y=v=>212-v*78;
    let z=text(60,24,'两向到达量之和（辆 / 步）',D,14,'start',600);
    for(const q of [0,.5,1,1.5,2])z+=line(62,Y(q),638,Y(q))+text(50,Y(q)+5,q,F,12,'end');
    for(let i=0;i<=45;i+=5)z+=text(X(i),240,2*i,F,12);
    arrivals[0].forEach((v,j)=>{const count=v+arrivals[1][j];z+=box(X(j),Y(count),11,78*count,B,1)});
    z+=box(62,215,X(s.start)-62,5,R)+box(X(s.start),215,X(45)-X(s.start),5,T);
    z+=line(X(s.start),48,X(s.start),220,O,2,'stroke-dasharray="4 3"')+text(X(s.start),40,s.start*2+' 秒返绿',O,14)+text(350,264,'干线时钟（秒）');
    put('plot',svg(704,274,z,'主线两个方向的到达量之和与信号放行时段'));
    put('numbers',stats(['支路再放行',2*s.extra+' 秒'],['主线开始放行',s.start*2+' 秒'],['支路未清空概率',percent(Math.max(0,1-s.clear),2)]));
    put('note','C 路口主线平均延误为 '+fx(s.delay)+' 秒/辆。选择满足阈值的最短延长时间。'+(m.choice?'停车位置确定了步末还有两辆，需再放行两步。':'若阈值高于 87.04%，需要再放行两步。')+'到达曲线取自原方案，主线绿灯结束时刻固定。');
  });
}
