const el=id=>document.getElementById(id);
const kit={text,line,dot,box,path,svg,B,T,O,D,F,R};
const narrow=matchMedia('screen and (max-width:650px)');
function ledger(){
 el('ledger').innerHTML=trajectoryPanel(kit,true,narrow.matches);
}
ledger();narrow.addEventListener('change',ledger);
clockView(el('clock'),true);
function connect(id,draw){
 const node=el(id),input=node.querySelector('input,select');
 const render=()=>{
   const output=node.querySelector('output');
   if(output)output.textContent=input.value+(id==='posterior'?'':'%');
   const [image,caption]=draw(input,node);
   node.querySelector('.chart').innerHTML=image;
   node.querySelector('.note').innerHTML=caption;
 };
 node.oninput=render;render();narrow.addEventListener('change',render);
}
connect('probability',input=>{
 const a=+input.value/100,rows=queueDiagram(3,3,[a,a,a,0,0,0],4);
 const X=(t,k)=>47+49*(t-k/4),Y=k=>204-40*k;
 const dx=narrow.matches?0:378,dy=narrow.matches?259:0;
 let g=text(30,22,'Time–space diagram',D,16,'start',600);
 for(let k=0;k<=4;k++){
   g+=line(47,Y(k),341,Y(k))+text(31,Y(k)+5,k,F,15,'end');
 }
 for(const row of rows){
   const t=row.t;
   g+=box(X(t-1,0)+1,211,47,5,t<=3?R:T)+text(X(t,0),236,t,F,14);
   for(let k=1;k<=4;k++){
    const v=row.enter[k]+row.exit[k],w=row.wait[k];
    if(v)g+=line(X(t,k),Y(k),X(t,k-1),Y(k-1),B,5,'opacity="'+v+'"');
    if(w)g+=line(X(t,k),Y(k),X(t+1,k),Y(k),T,5,'opacity="'+w+'"');
   }
 }
 g+=text(dx+16,dy+22,'Queue size after each step',D,16,'start',600);
 for(let k=0;k<=3;k++){
   const y=dy+181-k*40;
   g+=text(dx+36,y+5,k,D,15);
   rows.forEach((r,i)=>{
     const x=dx+72+i*52,p=r.total[k]||0;
     g+=box(x-25,y-19,50,38,B,2,.05+.93*p);
     if(i===2&&k>=2)g+=line(x-22,y+16,x+22,y+16,O,3);
     g+=text(x,y+5,a===.5?(8*p)+'/8':fx(p,2),p>.56?'white':D,14);
     if(!k)g+=text(x,dy+236,i+1,D,14);
   });
 }
 const p=rows[2].total;
 return [svg(dx+370,dy+250,g,'Waiting in cell two versus an exact queue size of two'), 'Blue segments represent motion. Teal marks waiting. At step 3 the chance of waiting in cell 2 is <b>'+percent((p[2]||0)+(p[3]||0),2)+'</b>. The two underlined entries are '+percent(p[2]||0,2)+' and '+percent(p[3]||0,2)+'.'];
});
connect('residual',input=>{
 const a=input.value/100,rows=uniformCycles(a);
 let g='';
 for(let j=0;j<2;j++){
   const x=54+j*232;
   g+=text(x+105,23,['Internal transfer Y','Departure B'][j],D,16,'middle',600);
   for(let i=0;i<=2;i++)g+=line(x,146-i*50,x+206,146-i*50)+text(x-4,151-50*i,(50*i)+'%',F,12,'end');
   rows.slice(8).forEach((r,i)=>{
     const h=100*(j?r.b:r.y);
     g+=box(x+26*i,146-h,21,h,j?B:T,1)+box(x+26*i,150,21,4,r.g?T:R)+text(x+26*i+10,172,i+9,D,12);
   });
 }
 return [svg(510,184,g,'Second cycle transfer and exit probabilities'), 'Step 9 is red. Transfer probability is '+percent(rows[8].y,2)+' and exit probability is 0%. At step 13 the probabilities are '+percent(rows[12].y,2)+' and '+percent(rows[12].b,2)+'. Demand / capacity = '+fx(2*a)+'.'];
});
connect('bayes',select=>{
 const j=select.selectedIndex,prior=[25/81,40/81,16/81];
 const p=j?prior.map((_,i)=>Number(i===j-1)):[prior[0]+prior[1]*5/9,prior[1]*4/9+prior[2]*5/9,prior[2]*4/9];
 const likelihood=j?.1*prior[j-1]:.9;
 let g='';
 for(let i=0;i<3;i++){
  const x=103+153*i;
  g+=box(x-32,161-prior[i]*124,31,124*prior[i],B,2)+box(x+2,161-p[i]*124,31,124*p[i],T,2);
  g+=text(x+17,152-p[i]*124,percent(p[i]),T,14)+text(x,184,i+' waiting',D,15);
 }
 return [svg(510,198,g,'Queue before and after step five'), 'Blue shows the end of step 4. Teal shows the updated end of step 5 after service. Probability of this report given the past is <b>'+percent(likelihood,2)+'</b>. The updated mean is '+fx(mean(p),3)+' vehicles.'];
});
const estimation=arrivalExperiment();
connect('posterior',(input,node)=>{
 const n=+input.value,position=node.querySelector('input[type=checkbox]').checked;
 const obs=estimation.generate(draws,n,.5,.2).map(r=>r.reports);
 const h=estimation.summarize(obs),result=estimation.estimate(h,position);
 let g='';
 result.heat.forEach((v,i)=>{const x=Math.floor(i/49),y=i%49;g+=box(67+6*x,15+(48-y)*6,6.1,6.1,B,0,.04+.96*v/255)});
 for(let i=0;i<=5;i++){
  g+=text(64+60*i,328,i/5,F,13)+text(55,314-60*i,i/5,F,13,'end');
 }
 g+=text(211,352,'Arrival probability a',D,14)+text(31,166,'φ',D,18);
 g+=line(207,252,221,252,O,2)+line(214,245,214,259,O,2);
 const interval=v=>percent(v[0])+' ('+percent(v[1])+'–'+percent(v[2])+')';
 return ['<div style="max-width:420px;margin:auto">'+svg(405,365,g,'Joint posterior for arrival and penetration')+'</div>',h.m+' reports in '+h.n+' opportunities. The cross is the generating truth. Posterior means and central 90% intervals<br><b>a</b> '+interval(result.a)+' &nbsp; <b>φ</b> '+interval(result.phi)];
});
arterial(el('twoWay'));
