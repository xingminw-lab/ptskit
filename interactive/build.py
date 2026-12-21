"""Build a portable interactive gallery or embed the same labs in a reader."""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'src'))
from ptskit import corridor
from ptskit.lesson import sample, CASES, summary, experiment_draws


def assets(article=False):
    cycles = list(sample())
    data = [row['reports'] for row in cycles]
    cases = []
    for i in CASES:
        row = cycles[i-1]
        # Separate the probe stream from the optional reference trajectories.
        cases.append(dict(id=i, probes=[r['points'] for r in row['traces'] if r['seen']],
                          reference=[r['points'] for r in row['traces'] if not r['seen']],
                          arrivals=row['arrivals']))
    draws=list(experiment_draws())
    samples = dict(uniforms=draws,cases=cases,
                   history=summary(data[:80]))
    scripts = ['feedback.js','cycle.js','lesson-view.js','full-cycle.js','studies.js','observations.js','residual.js',
               'point-queue.js','arterial.js','arterial-view.js','benchmark.js','pts-sample.js','pts-view.js','inference.js']
    optional = ''
    if not article:
        scripts.extend(['two-signals.js','coordination.js','line-search.js','search-view.js'])
        optional = ',corridor,coordination,offsetSearch'
        samples['offsets'] = {str(k): [[corridor(k/100,j,ind) for j in range(9)] for ind in (False,True)]
                              for k in range(10,101,5)}
    payload = json.dumps(samples,separators=(',',':'))
    modules = '\n'.join((HERE/name).read_text() for name in scripts)
    js = (HERE/'experiments.js').read_text().replace('/*GALLERY*/',optional).replace('/*ARTERIAL*/',modules)
    return (HERE/'experiments.css').read_text(), js.replace('/*EXPERIMENT_DATA*/null',payload)


if __name__=='__main__':
    css,js=assets()
    root=HERE.parent/'outputs'
    root.mkdir(exist_ok=True)
    labs=''.join(f'<div id="{name}" class="experiment" data-experiment="{name}"></div>'
                 for name in ('clockView','newell','six','pts','filter','likelihood','uq','realtime','corridor','fullCycle','arterial','offsetSearch','coordination','carry','residual'))
    out=root/'gallery.html'
    out.write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
                   '<meta name="viewport" content="width=device-width,initial-scale=1">'
                   '<title>PTSKit · 交互实验</title><style>body{max-width:830px;padding:12px;'
                   'margin:auto;color:#173b50;font-family:system-ui}'+css+'</style>'
                   '<h1>PTSKit · 信号交叉口的概率建模</h1><p>教学算例 · 全部使用合成数据</p>'
                   '<nav><a href="#pts">单路口 PTS</a>　<a href="#carry">跨周期排队</a>　<a href="#likelihood">状态估计</a>　'
                   '<a href="#uq">不确定性量化</a>　<a href="#corridor">双路口</a>　'
                   '<a href="#arterial">六路口双向干线</a>　<a href="#offsetSearch">相位差曲线</a></nav>'
                   +labs+'<script>'+js+'</script></html>')
    print(out)
    # Each file opens directly on one deterministic synthetic case, without a dashboard.
    css,js=assets(article=True)
    lessons={
      'clockView':('信号周期估计','同向停车车辆的起步时刻扣除启动波传播时间，得到开绿时刻。观察相邻记录的间隔如何聚集在周期的整数倍附近。'),
      'newell':('停车位置与投影时刻','单车道上，第三辆车在第 8.5 秒停在停止线上游 22.5 米处。用自由流速度 15 米/秒把停车点投影到停止线。'),
      'six':('同一个周期的三种读法','红灯结束时，第二格有车等待和队里恰好有两辆车，这两个事件的概率相同吗？在第 3 步对照图和表。'),
      'pts':('一个信号周期的概率时空图','观察第 5 步。第一辆车启动以后，第二格有车等待时，队中至少还有几辆车？'),
      'filter':('一次停车怎样改变队长估计','单车道上只有少数车辆上报。第 1、3 步可能来车，但都没有报告。第 5 步收到的记录能否告诉我们，路口还有几辆车在排队？'),
      'likelihood':('停车位置与参数识别','每个周期有四次来车机会。每次来车的概率与每辆车上报的概率之积等于报告概率。先只看报告数，再加入停车位置。'),
      'uq':('观测信息与参数不确定性','控制来车与上报的概率，观察车辆如何变成报告，再看相同的一批报告能否分别识别这两个参数。两个参数均采用等权网格先验。'),
      'realtime':('从车端轨迹到实时排队长度','把时钟从第 4 步移到第 5 步，观察开绿后收到的轨迹怎样改变对排队长度的判断。'),
      'arterial':('干线协调示意','六个路口共享 90 秒周期，每次放行 40 秒。北向从 A 到 F，南向反之。把 C 推迟 8 秒，两个方向的等待时间怎样变化？'),
      'carry':('跨周期等待与二次停车','第一周期到达六辆车，只放行四辆。沿着余下两辆车的轨迹，看它们在下一周期停在哪里。'),
      'residual':('跨周期排队与内部转移','从空队开始，每周期先红四步、再绿四步。新车先进入上游队列，通过内部转移进入下游队列，最后过线。队列上标表示形成周期。'),
      'fullCycle':('单个进口道的完整周期','从一条六路口干线中选择一个进口道。每两秒允许至多一辆车通过，观察红灯时队列形成、绿灯时逐渐消散。')
    }
    for key,(title,lead) in lessons.items():
        notes={
          'arterial':'沿 A 至 F 各段的行程时间为 20、16、24、18、22 秒。上游逐步放行概率平移后作为下游独立到达概率。选择两种最大等宽绿波带方案，观察相同带宽下的不同延误。',
          'realtime':'每辆车停车占 7.5 米，自由行驶速度为 15 米/秒。由 80 周期估计来车概率 42.4%、每车上报概率约 23.58%。未上报车辆只用于事后核对。',
          'filter':'以 80 个合成周期估计来车概率 42.4% 和上报比例约 23.58%。由此推得，开绿前排队 0、1、2 辆的概率分别为 40.96%、46.08%、12.96%。'
        }
        (root/(key+'.html')).write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>'+title+' · ptskit</title><style>body{margin:0 auto;max-width:796px;padding:24px 18px;'
            'font:16px/1.7 system-ui;color:#163c53}h1{font:600 27px/1.45 serif;margin:6px 0}'
            'p{margin:7px auto}small{color:#487178}'+css+'</style><body data-solo>'
            '<small>ptskit　/　合成算例</small><h1>'+title+'</h1><p>'+lead+'</p>'
            '<div class="experiment" data-experiment="'+key+'"></div><p>'+notes.get(key,'')+'</p>'
            '<script>'+js+'</script></body></html>')
    print(len(lessons),'standalone cases')
