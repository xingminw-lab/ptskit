"""Build a portable interactive gallery or embed the same labs in a reader."""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'src'))
from ptskit import simulate, infer, corridor


def assets():
    data = list(simulate())
    grids = {f"{n}-{int(r)}": infer(data[:n], r) for n in (20,80,320) for r in (False,True)}
    offsets = {str(k): [[corridor(k/100,j,ind) for j in range(9)] for ind in (False,True)]
               for k in range(10,101,5)}
    payload = json.dumps(dict(grids=grids,offsets=offsets),separators=(',',':'))
    arterial = '\n'.join((HERE/name).read_text() for name in
                         ('point-queue.js','arterial.js','arterial-view.js','line-search.js','search-view.js'))
    js = (HERE/'experiments.js').read_text().replace('/*ARTERIAL*/', arterial)
    return (HERE/'experiments.css').read_text(), js.replace('/*EXPERIMENT_DATA*/null',payload)


if __name__=='__main__':
    css,js=assets()
    root=HERE.parent/'outputs'
    root.mkdir(exist_ok=True)
    labs=''.join(f'<div id="{name}" class="experiment" data-experiment="{name}"></div>'
                 for name in ('newell','pts','carry','moment','filter','realtime','uq','corridor','arterial','offsetSearch'))
    out=root/'gallery.html'
    out.write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
                   '<meta name="viewport" content="width=device-width,initial-scale=1">'
                   '<title>PTSKit · 交互实验</title><style>body{max-width:830px;padding:12px;'
                   'margin:auto;color:#173b50;font-family:system-ui}'+css+'</style>'
                   '<h1>PTSKit · 信号交叉口的概率建模</h1><p>教学算例 · 全部使用合成数据</p>'
                   '<nav><a href="#pts">单路口 PTS</a>　<a href="#moment">矩估计</a>　'
                   '<a href="#uq">不确定性量化</a>　<a href="#corridor">双路口</a>　'
                   '<a href="#arterial">六路口双向干线</a>　<a href="#offsetSearch">相位差曲线</a></nav>'
                   +labs+'<script>'+js+'</script></html>')
    print(out)
