from pathlib import Path
from html import escape
from math import atan2,cos,sin
out=Path(__file__).resolve().parent/"插图"
out.mkdir(exist_ok=True)
navy="#103452"; ink="#153957"; blue="#1a659f"; teal="#047b76"; orange="#aa501c"; mute="#496882"; pale="#e1effb"; mint="#dcf1ec"; sand="#f9e9da"; white="#ffffff"; road="#dae5ed"
def begin(h=270,bg="#f4f8fb"):
 global body
 body=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" width="900" height="{h}" font-family="Arial, PingFang SC, Hiragino Sans GB, sans-serif"><rect width="900" height="{h}" fill="{bg}"/>']
def finish(i):
 (out/f"{i:02}.svg").write_text(''.join(body)+'</svg>')
def t(x,y,s,c=ink,z=19,a="middle",w=500):
 body.append(f'<text x="{x}" y="{y}" fill="{c}" font-size="{z}" font-weight="{w}" text-anchor="{a}">{escape(str(s))}</text>')
def r(x,y,w,h,c,rad=4,stroke="none",sw=1.4):
 body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rad}" fill="{c}" stroke="{stroke}" stroke-width="{sw}"/>')
def p(d,c=ink,w=2,dash="none",fill="none"):
 body.append(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-dasharray="{dash}" stroke-linecap="round" stroke-linejoin="round"/>')
def l(x,y,X,Y,c=ink,w=2,dash="none"):p(f"M{x} {y} L{X} {Y}",c,w,dash)
def dot(x,y,c=teal,rr=5):
 body.append(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{c}"/>')
def arrow(x,y,X,Y,c=blue,w=2.6,dash="none",size=10):
 l(x,y,X,Y,c,w,dash)
 a=atan2(Y-y,X-x)
 pts=[(X-size*cos(a+q),Y-size*sin(a+q)) for q in (-.53,.53)]
 p(f'M{pts[0][0]:.2f} {pts[0][1]:.2f} L{X} {Y} L{pts[1][0]:.2f} {pts[1][1]:.2f}',c,w)
def box(x,y,w,h,s,u,bg=pale,c=blue):
 r(x,y,w,h,bg,6)
 t(x+w/2,y+h/2-5,s,c,21,w=650);t(x+w/2,y+h/2+22,u,ink,17)
def car(x,y,c=blue,w=42):
 r(x-w/2,y-10,w,20,c,5);r(x+w/2-12,y-7,6,14,white,2)

from collections import Counter
from itertools import product
def grid(x,y,dx,dy,single):
 def xy(i,j):return x+(i-j/4)*dx,y+(4-j)*dy
 for j in range(5):
  l(*xy(j/4,j),*xy(10+j/4,j),road,1.5)
  t(x-14,y+(4-j)*dy+6,f"{7.5*j:g}",mute,16,'end')
 for i in range(11):
  X,Y=xy(i,0)
  l(X,y,X,Y,road,1.5)
  if i:l(X-dx+2,Y+8,X-2,Y+8,"#c04a48" if i<=4 else teal,5)
  t(X,Y+29,2*i,mute,17)
 steps=Counter()
 histories=[(1,1,1,1)] if single else list(product((0,1),repeat=4))
 for hist in histories:
  rank=0
  for i,a in zip((1,3,5,10),hist):
   if not a:continue
   rank+=1
   d=max(i,4+rank)
   n=rank if d>i else 0
   for k in range(n,4):steps[(i,k,i,k+1)]+=1
   for k in range(i,d):steps[(k,n,k+1,n)]+=1
   for k in range(n):steps[(d,k,d,k+1)]+=1
 for (a,b,c,d),freq in steps.items():
  X,Y=xy(a,b);U,V=xy(c,d)
  color=teal if a!=c else blue
  body.append(f'<path d="M{X} {Y}L{U} {V}" fill="none" stroke="{color}" stroke-width="7" stroke-opacity="{freq/len(histories)}"/>')
begin(340)
t(70,33,'距停止线（米）',ink,18,'start')
grid(74,62,76,52,True)
dot(74+4.25*76,114,orange,6)
t(375,105,'停车',orange,17,'end',600)
t(855,301,'秒',mute,17,'start')
finish(1)
begin(240)
for i,(label,cells,count,g) in enumerate([('第 4 步末',(1,2),2,0),('第 5 步末',(2,3),2,1)]):
 y=72+90*i
 t(38,y+7,label,ink,20,'start',600)
 l(174,y,550,y,road,5)
 l(198,y-22,198,y+22,'#be4348' if i==0 else teal,6)
 for k in cells:car(198+94*k,y,blue if k!=3 else orange,50)
 t(587,y+7,f'X{chr(8324+i)} = {count}　　g{chr(8324+i)} = {g}　　N{chr(8324+i)} = {cells[-1]}',ink,20,'start')
t(198,32,'停止线',mute,17)
for k in (1,2,3):t(198+94*k,32,f'第 {k} 格',mute,17)
t(452,221,'放行一辆，新增一辆　　排队车辆数不变，队尾向上游移动一格',mute,18)
finish(7)
# Supplementary Fig. 2a, instantiated on the exact arrivals in Appendix B.1.
# Each queue node is an update with two outputs (end state and outflow).
# The vertical arrow carries the outflow, not a function of the end state alone.
import os,json,subprocess
repo=Path(__file__).resolve().parents[2]
hist=json.loads(subprocess.check_output(['node','-e',"""
const m=require('./interactive/residual');
console.log(JSON.stringify(m.queueDiagram(4,4,m.carryLesson(),7)
 .map(({t,g,a,meanX,y,b})=>({t,g,a,x:meanX,y,b}))));
"""],cwd=repo))
assert hist[7]['x']==[2,0] and hist[12]['x']==[0,1]
for h in hist[8:]:
 prev=hist[h['t']-2]['x']
 assert h['x']==[prev[0]+h['a']-h['y'],prev[1]+h['y']-h['b']]
begin(440,'#f7fafc')
body.append('<title>第二周期内两支队列的状态转移</title><desc>第 9、10 步各一辆车转入下游。第 14 步一辆新车转入，原先排队的另一辆车过线。</desc>')
colors=['#137248','#b3323e','#007b88','#9d277b','#94510d']
fills=['#eaf6ee','#fceef0','#e4f6f7','#f9ebf5','#fef3df']
yrows=[84,177,244,311,403]
for j,name in enumerate(['外部到达','上游队长','内部转移','下游队长','过线放行']):
 t(72,yrows[j]+8,name,colors[j],23,w=600)
l(142,49,142,429,'#d6e3ec',1.3)
def term(x,y,symbol,step,val,cycle=0,color=ink):
 # Independent text anchors keep indices clear in both the SVG and its PDF copy.
 assert int(val)==val
 sx=x-(53 if cycle else 43)
 def mathtext(x,y,v,z,ital=False):
  face='italic' if ital else 'normal'
  body.append(f'<text x="{x}" y="{y}" font-family="Times New Roman, Liberation Serif, serif" font-size="{z}" font-style="{face}" fill="{color}">{escape(str(v))}</text>')
 mathtext(sx,y+9,symbol,30,True)
 mathtext(sx+21,y+16,step,18)
 if cycle:mathtext(sx+21,y-6,f'({cycle})',18)
 mathtext(sx+(54 if cycle else 45),y+9,f'= {int(val)}',28)
for x,i in [(252,9),(470,10),(789,14)]:
 h=hist[i-1]
 light='绿灯' if h['g'] else '红灯'
 col=teal if h['g'] else colors[1]
 t(x,32,f'第 {i} 步 · {light}',col,22,w=600)
 for j,(sym,v,c) in enumerate([('A',h['a'],0),('X',h['x'][0],1),('Y',h['y'],0),('X',h['x'][1],2),('B',h['b'],0)]):
  y=yrows[j]
  if j==2:
   arrow(x,209,x,279,colors[2],2.8,size=10)
   term(x+(55 if i!=10 else -53),y,sym,i,v,color=colors[2])
   continue
  r(x-78,y-28,156,56,fills[j],9,colors[j],1.7)
  term(x,y,sym,i,v,c)
 arrow(x,114,x,146,mute,2.3,size=9)
 arrow(x,341,x,372,mute,2.3,size=9)
for y in (177,311):
 arrow(333,y,389,y,ink,2.2,size=9)
 arrow(551,y,708,y,mute,2,'7 6',9)
t(647,213,'第 11–13 步',mute,19)
t(647,244,'第 13 步开绿',teal,18,w=600)
t(647,272,'放行一辆',mute,18)
finish(25)
# A single sequence of inferences, with fixed anchors for each line.
begin(368)
l(92,48,92,322,road,4)
for k,(label,meaning) in enumerate([('车辆轨迹','第 22 周期，第 8.5 秒停在上游 22.5 米处'),('停车观测','按自由行程投影至第 5 步，按停车间距换算为第 3 格'),('参数估计','汇总 80 个周期，估计来车与上报的概率'),('实时估计','回到第 22 周期，推断每一步的排队车辆数'),('干线优化','在双向车队中选择相位差，按逐车延误检验配时方案')]):
 y=50+68*k
 dot(92,y,teal if k in (1,3) else blue,8)
 t(125,y+7,label,ink,22,'start',600)
 t(277,y+7,meaning,mute,20,'start')
finish(21)

# Seven fixes for the reporting vehicle in cycle 22. Northing is exaggerated.
fixes=[(2.5,0,12),(4.5,30,11),(6.5,60,4),(8.5,90,11),
       (12.5,90,11),(14,112.5,12),(16,142.5,12)]
stopline=112.5
def pin(x,y,name,c):
 dot(x,y,white,14);dot(x,y,c,11.8);t(x,y+6,name,white,16,w=700)
def east(m):return 120+m*5
begin(330)
t(24,32,'青禾路　西进口',navy,21,'start',650)
dot(321,25,orange,6);t(338,31,'定位点',ink,17,'start')
l(439,25,468,25,teal,4);t(482,31,'主路直行',ink,17,'start')
t(862,31,'东向坐标（米）',mute,17,'end')
r(711,51,73,245,'#d9e4eb')
l(748,54,748,286,white,2,'9 8')
t(747,77,'松林路',navy,17,w=600)
for y,lab in [(112,'主路 B'),(232,'辅路 A')]:
 l(92,y,863 if y==112 else 685,y,'#cbdce6',42)
 t(76,y+7,lab,navy,19,'end',600)
for x1,y1,x2,y2 in [(286,112,399,232),(439,232,549,112)]:
 l(x1,y1,x2,y2,'#cbdce6',20);arrow(x1,y1,x2,y2,mute,2.2,'6 4')
arrow(95,112,870,112,teal,4,size=12)
p('M 100 232 H 688 Q 730 232 730 272 V 286',mute,3)
arrow(730,270,730,288,mute,3)
t(625,264,'仅右转',mute,17)
l(east(stopline),90,east(stopline),134,navy,5)
t(677,78,'停止线',navy,17,'end',600)
l(420,112,420,232,orange,2,'3 4')
t(397,153,'8 m',orange,17,'end',600);r(334,198,47,23,'#f4f8fb');t(373,215,'4 m',orange,17,'end',600);l(381,210,414,210,orange,1.2)
for j,(sec,e,n) in enumerate(fixes,1):
 if j==5:continue
 x=east(e)
 if j==4:
  r(x-27,109,54,26,orange,13,white,2);t(x,128,'4, 5',white,16,w=650)
 else:pin(x,232-10*n,str(j),orange)
 t(x,316,f'{e:g}',mute,17)
 l(x,287,x,293,mute,1.4)
t(170,185,'青禾路　向东 →',teal,18,w=600)
t(812,180,'东侧出口',navy,17,w=600)
l(99,287,693,287,road);l(790,287,865,287,road)
finish(27)

begin(300)
for i,x in enumerate([172,454,735],2):
 t(x,30,f'第 {i} 点',navy,19,w=650)
for x in [172,735]:
 for y,c,q in [(90,teal,'0.9'),(168,orange,'0.1')]:
  left=x<454
  arrow(223 if left else 504,90 if left else y,402 if left else 683,y if left else 90,c,2.6)
  t(313 if left else 592,78 if y==90 else 159,q,c,18,w=600)
for x,y,q,c in [(172,90,'B',teal),(454,90,'B',teal),(454,168,'A',orange),(735,90,'B',teal)]:
 r(x-48,y-22,96,44,white,9,c,2);t(x,y+7,q,c,22,w=650)
for x in (172,735):
 arrow(x,115,x,228,mute,2,'5 5')
arrow(453,193,453,228,mute,2,'5 5')
p('M 423 113 L 392 139 V 209 L 414 229',mute,2,'5 5')
arrow(402,219,414,229,mute,2)
t(21,96,'道路',navy,19,'start',650)
t(21,258,'定位',navy,19,'start',650)
t(188,200,'发射',mute,16,'start')
t(490,216,'发射',mute,16,'start')
t(754,200,'发射',mute,16,'start')
for x,desc in [(172,'距 B 1 米'),(454,'距 B 8 米，距 A 4 米'),(735,'距 B 1 米')]:
 r(x-110,232,220,45,'#e1ebf0',7);t(x,261,desc,ink,18,w=550)
finish(30)

# All probability intervals come from fresh synthetic samples.
import os,sys,json,subprocess
repo=Path(__file__).resolve().parents[2]
records=json.loads(subprocess.check_output([sys.executable,'examples/intervals.py'],cwd=repo,env=dict(os.environ,PYTHONPATH=str(repo/'src'))))
begin(301)
for n,ca,cp,wa,wp in [(20,357,360,.499,.422),(80,379,372,.307,.182),(320,363,379,.160,.082)]:
 stats=records[str(n)]
 for key,count,width in [('a',ca,wa),('phi',cp,wp)]:
  assert stats[key]['covered']==count and round(stats[key]['width'],3)==width
t(450,30,'每组观测 80 个周期　·　到达概率的 90% 可信区间',ink,20,w=600)
for q in (0,.25,.50,.75,1):
 x=60+780*q
 l(x,43,x,262,teal if q==.5 else road,1.8)
 t(x,286,f'{q:g}',mute,16)
for i,(lo,hi) in enumerate(records['80']['a']['intervals'][:30]):
 y=49+i*7.1
 l(60+780*lo,y,60+780*hi,y,blue if lo<=.5<=hi else orange,3.1)
finish(28)
begin(272)
l(61,119,842,119,road,65)
l(61,119,842,119,white,2,'12 11')
r(475,66,11,106,teal,1)
for j,x in enumerate([120,232,344,456,568,680,792]):
 dot(x,136,blue,6)
 if j%2==0:t(x,189,str(j*2)+' 秒',mute,17)
car(344,136,blue,45)
t(480,40,'固定断面　·　车辆何时通过',teal,21,w=600)
t(450,241,'移动观测　·　同一辆车在不同时间的位置',blue,21,w=600)
finish(29)

# A single coordinate search with five offsets held fixed.
query="""const m=require('./interactive/arterial')();
const plot=Array.from({length:45},(_,i)=>{
 const o=m.base.slice();o[2]=i;
 const v=m.forecast(o,false);return [i*2,v.delay,v.paths[1].delay,v.paths[0].delay];
});
const plans=[m.base,m.maxBand(),m.maxBand(0),m.improve(m.base)];
console.log(JSON.stringify([plot,plans.map(o=>[o.map(t=>t*2),m.forecast(o,false).delay,m.replay(o,0,false).delay])]))"""
points,plans=json.loads(subprocess.check_output(['node','-e',query],cwd=repo))
assert min(points,key=lambda row:row[1])[0]==28
assert [(round(a,1),round(b,1)) for o,a,b in plans]==[(95.0,96.8),(79.2,81.3),(94.3,95.6),(49.7,54.1)]
begin(304)
t(22,30,'车均延误（秒/辆）',ink,18,'start',600)
for x,cc,desc in [(334,blue,'北向'),(470,orange,'南向'),(606,teal,'双向加权平均')]:
 l(x,24,x+38,24,cc,4)
 t(x+48,30,desc,ink,18,'start')
X=lambda x:70+x*9
Y=lambda q:242-q
for j in range(0,181,45):
 l(70,Y(j),862,Y(j),road,1.4)
 t(56,Y(j)+6,j,mute,16,'end')
for j in [0,10,20,30,40,50,60,70,80,88]:
 t(X(j),265,j,mute,16)
for j,cc in [(50,mute),(28,teal)]:
 l(X(j),Y(180),X(j),Y(0),cc,1.8,'5 5')
for j,cc in [(2,blue),(3,orange),(1,teal)]:
 p('M'+' L'.join(f'{X(row[0])} {Y(row[j]):.2f}' for row in points),cc,4 if j==1 else 3)
for j,cc in [(50,mute),(28,teal)]:
 dot(X(j),Y(points[j//2][1]),cc,6)
t(309,116,'28 秒 · 最低',teal,17,'end',650)
t(529,54,'50 秒 · 原方案',ink,17,'start')
t(455,294,'C 路口开绿时刻（秒）',ink,17)
finish(31)


# Follow the identical trip. Fix 7 establishes direction beyond the stop line.
begin(466)
t(24,32,'西进口直行　·　沿主路投影',navy,21,'start',650)
t(869,32,'距停止线（米）',mute,17,'end')
l(86,91,867,91,road,37)
arrow(94,91,858,91,teal,3)
l(east(stopline),68,east(stopline),114,ink,4)
for j,(_,e,_) in enumerate(fixes,1):
 if j==5:continue
 x=east(e)
 if j==4:
  r(x-27,78,54,26,orange,13,white,2);t(x,97,'4, 5',white,16,w=650)
 else:pin(x,91,j,blue if j<7 else mute)
 t(x,140,f'{stopline-e:g}' if j!=7 else '已过线',mute,17)
l(24,160,876,160,road)
t(24,194,'西进口时空轨迹',navy,21,'start',650)
t(869,194,'横轴为时刻（秒）',mute,17,'end')
def xy1(a,x):return 110+61*(a-2.5),412-1.57*x
for x in (0,22.5,52.5,82.5,112.5):
 l(*xy1(2.5,x),*xy1(14,x),road,1.5);t(94,xy1(2.5,x)[1]+6,x,mute,17,'end')
for j,(s,e,n) in enumerate(fixes[:6],1):
 x,y=xy1(s,stopline-e)
 l(x,y,x,426,road,1.3,'4 5');t(x,450,f'{s:g}',mute,17)
 if j>1:l(*prev,x,y,teal if j==5 else blue,4)
 prev=x,y
for j,(s,e,n) in enumerate(fixes[:6],1):
 x,y=xy1(s,stopline-e)
 dot(x,y,white,8);dot(x,y,orange if j in [4,5] else blue,6)
 t(x+17,y-9,j,ink,17,w=650)
t(596,353,'停车 4 秒',teal,18,w=650)
t(613,254,'距停止线 22.5 米',ink,18,w=600)
p('M 612 266 V 316',teal,1.7,'4 4')
arrow(612,316,612,330,teal,1.7)
finish(32)

begin(450)
traces=[([(4,30),(5,15),(11,15),(12,0)],blue), ([(8,30),(8.5,22.5),(12.5,22.5),(14,0)],orange), ([(16,30),(18,0)],teal)]
for mode in (0,1):
 y=168+223*mode
 dx=12.6*(3 if mode else 1)
 t(26,y-133,('连续物理时刻' if not mode else '周期内时刻')+'（秒）',navy,21,'start',650)
 t(846,y-133,'纵轴为距停止线的距离（米）',mute,17,'end')
 for dist in (0,7.5,15,22.5,30):
  l(78,y-3.55*dist,834,y-3.55*dist,road,1.3)
  t(66,y-3.55*dist+5,dist,mute,16,'end')
 for i in range(0,21 if mode else 61,4 if mode else 10):
  x=78+dx*i
  l(x,y-106,x,y,road,1)
  t(x,y+32,i,mute,17)
 for i,(tr,c) in enumerate(traces):
  x=78+(0 if mode else 20*i*dx)
  if not mode or i==0:
   l(x,y+9,x+8*dx,y+9,'#c04a48',5)
   l(x+8*dx,y+9,x+20*dx,y+9,teal,5)
  if not mode and i:l(x,y-108,x,y,mute,1.7,'4 5')
  pts=[(x+dx*a,y-dist*3.55) for a,dist in tr]
  p('M'+' L'.join(f'{a} {b}' for a,b in pts),c,4)
  for a,b in pts:dot(a,b,c,4)
l(25,220,875,220,road,1.3)
finish(33)

# Positions from the seven-fix example, augmented by samples during the stop.
def wave_figure(en):
 def tr(zh,other): return other if en else zh
 begin(426)
 x=lambda u:72+54*u
 y=lambda d:348-2.4*d
 t(22,26,tr('距停止线（米）','Distance to stop line (m)'),navy,17,'start',650)
 for d in (0,22.5,52.5,82.5,112.5):
  l(72,y(d),882,y(d),road,1.2)
  t(61,y(d)+6,d,mute,16,'end')
 for u in (0,2,4,6,8,10,12,14):
  l(x(u),49,x(u),348,road,1)
  t(x(u),383,u,teal if u==8 else mute,17)
 t(879,408,tr('时刻（秒）','Time (s)'),ink,17,'end')
 d0=22.5
 l(72,355,x(8),355,'#c04a48',5)
 l(x(8),355,x(15),355,teal,5)
 l(x(8.5),y(d0),x(8.5),348,orange,1.3,'4 5')
 l(x(12.5),y(d0),x(12.5),348,orange,1.3,'4 5')
 pts=[(2.5,112.5),(4.5,82.5),(6.5,52.5),(8.5,22.5),(12.5,22.5),(14,0)]
 p('M'+' L'.join(f'{x(a)} {y(b)}' for a,b in pts),blue,4)
 l(x(8.5),y(d0),x(12.5),y(d0),orange,4)
 for a,dst in pts:dot(x(a),y(dst),orange if dst==d0 else blue,5)
 for u,e in [(9,-.1),(9.5,.2),(10,-.3),(10.5,.1),(11,0),(11.5,-.2),(12,.2)]:dot(x(u),y(d0+e),orange,3)
 arrow(x(12.5),y(d0),x(8),348,teal,3,'7 5',13)
 dot(x(8),348,teal,6)
 t(x(8)-14,334,tr('开绿估计 8 s','Green estimate 8 s'),teal,17,'end',650)
 t(x(8.5)-69,279,tr('停车 8.5 s','Stop 8.5 s'),orange,17,'end',600)
 t(x(12.5),270,tr('起步 12.5 s','Restart 12.5 s'),orange,17,'middle',600)
 t(x(10.5),250,tr('静止段','Dwell'),mute,16)
 l(x(10.5),256,x(10.5),286,mute,1.3)
 r(482,51,382,153,white,8,road)
 t(505,81,tr('沿启动波回推至停止线','Back-project the release wave'),navy,19,'start',650)
 t(505,116,tr('停车位置　22.5 m','Stop position   22.5 m'),ink,17,'start')
 t(505,148,tr('传播时间　22.5 m ÷ 5 m/s = 4.5 s','Travel time   22.5 m ÷ 5 m/s = 4.5 s'),ink,17,'start')
 t(505,181,tr('开绿时刻　12.5 s − 4.5 s = 8 s','Green start   12.5 s − 4.5 s = 8 s'),teal,18,'start',600)
 t(107,412,tr('灯带仅用于核对，估计只使用车辆轨迹。','Signal colors are shown for validation only.'),mute,16,'start')
 finish(35 if en else 34)
wave_figure(False)
wave_figure(True)
