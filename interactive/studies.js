// Keep one instance of each calculation. On screen related views share a
// single figure. Restore linear reading order for printing and deep links.
function connectStudies(){
 const byName=name=>document.querySelector('[data-experiment="'+name+'"]');
 const article=!!document.querySelector('#wr-outline');
 if(document.body.hasAttribute('data-solo'))return;
 if(article){
   // In the column the reader simply scrolls. Each example owns its selection.
   for(const key of ['filter','realtime'])byName(key).querySelector('.follow').hidden=true;
   return;
 }
 if(byName('filter')&&byName('realtime')){
  const link=(from,to,src,dst)=>byName(from).querySelector('.follow').onclick=()=>{
    const choice=byName(to).querySelector(dst);
    choice.value=byName(from).querySelector(src).value;choice.dispatchEvent(new Event('change'));
  };
  link('filter','realtime','.choice','.caseId');link('realtime','filter','.caseId','.choice');
 }
 const onStudyChange=id=>{if(id==='arterial')requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))};
 const panels=new Map(),studies=[];
 const add=(title,labels,ids,initial=0)=>{
   const views=ids.map(byName);
   if(!views.every(Boolean))return;
   const pages=views;
   const keys=pages.map(v=>v.id);
   const dock=document.createElement('div');
   dock.className='study';
   dock.innerHTML='<div class="study-title">'+title+'</div><div class="study-menu">'+
     keys.map((k,j)=>'<a href="#'+k+'">'+labels[j]+'</a>').join('')+'</div>';
   const anchor=pages[initial];
   const parent=anchor.parentElement;
   const slots=pages.map(el=>{
     const place=document.createComment('print position');
     parent.insertBefore(place,el);
     return place;
   });
   const home=slots[initial],tabs=dock.querySelectorAll('a');
   let current=initial;
   function activate(i){
     current=i;
     for(let j=0;j<pages.length;j++){
       const page=pages[j],on=i===j;
       if(!on&&views[j].querySelector('.play')?.textContent==='暂停')views[j].querySelector('.play').click();
       page.classList.toggle('study-off',!on);
       page.classList.add('study-page');
       if(on)tabs[j].setAttribute('aria-current','page');
       else tabs[j].removeAttribute('aria-current');
     }
     onStudyChange(ids[i]);views[i].dispatchEvent(new Event("redraw"));
     pages[i].before(dock);
   }
   function screen(){
     for(const page of pages)home.before(page);
     activate(current);
   }
   function paper(){
     dock.remove();
     pages.forEach((page,j)=>{slots[j].after(page);page.classList.remove('study-page','study-off')});
   }
   screen();
   keys.forEach((key,i)=>panels.set(key,()=>{activate(i);return dock}));
   studies.push({screen,paper});
 };
 add('实验一　单路口的交通状态估计',['轨迹观测与似然','极大似然估计','贝叶斯参数估计','实时排队长度'],['filter','likelihood','uq','realtime']);
 add('实验二　双向干线信号协调',['双向干线与最大绿波带','单路口完整周期','相位差响应曲线'],['arterial','fullCycle','offsetSearch']);
 add('跨周期排队与二次停车',['车辆轨迹','概率时空图'],['carry','residual']);
 add('单路口的车辆运动与排队',['车辆轨迹','概率时空图'],['newell','pts'],1);
 function focus(key){
   if(key==="moment"){key="likelihood";}
   if(key==="six")key="pts";
   if(!panels.has(key))return;
   const el=panels.get(key)();
   el.scrollIntoView({block:'start'});
   window.dispatchEvent(new Event('scroll'));
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const key=a.hash.slice(1);
   if(!panels.has(key))return;
   e.preventDefault();
   if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   focus(key);
 });
 const restore=()=>focus(location.hash.slice(1));
 window.addEventListener('hashchange',restore);
 window.addEventListener('load',restore);
 window.addEventListener('beforeprint',()=>[...studies].reverse().forEach(s=>s.paper()));
 window.addEventListener('afterprint',()=>studies.forEach(s=>s.screen()));
 restore();
}
