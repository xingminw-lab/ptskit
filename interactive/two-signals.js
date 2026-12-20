// Optional three-car example in the code gallery only.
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
