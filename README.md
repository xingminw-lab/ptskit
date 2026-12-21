# ptskit

[中文读本](https://xingminw-lab.github.io/ptskit/) · [English edition](https://xingminw-lab.github.io/ptskit/en.html) · [参与修改 / Contributing](CONTRIBUTING.md) · [License](LICENSE)

A reproducible study of traffic signals with sparse connected vehicle observations. Follow the same mathematical model from projected trajectories to probabilistic queues, inference and two-way arterial timing. All experiments use synthetic data. The [English reader](docs/en.html) covers the four chapters with a compact set of interactive figures. The [Chinese reader](docs/index.html) includes extended derivations and appendices. Open either file locally after cloning or downloading the project. No platform account or web service is needed.

**Academic and noncommercial use is free. Commercial use requires prior written permission.** See [LICENSE](LICENSE). The included KaTeX files retain their own license.

## 网联汽车数据驱动的交通建模、状态估计与信号优化

本项目梳理王兴民在密歇根大学的博士研究和后续工作，采用合成数据复现方法。学术研究、教学与非商业复用免费，商业使用须事先获得书面许可。现场试验结论请引用论文。仓库不含实测轨迹和生产控制程序。

四章依次讨论观测与周期估计、概率时空图、状态估计和双向干线协调。读本可以离线打开。重建需要 Python 3.10+ 和 Node.js 20+。使用 `make book` 生成中英文页面，`make test` 运行测试，`make preview` 启动本机预览，`make gallery` 导出独立实验。源文和排版在 `book/`，模型与交互在 `src/ptskit/` 和 `interactive/`。不需要 Lab Platform。

**信号周期估计**　第一章按 [Part C 论文](https://doi.org/10.1016/j.trc.2025.105324)第 4 节构造单流向的固定周期实验。仅向估计器传入起步时刻、停车距离和记录总时长。从 40 至 150 秒每隔两秒取一个初值，按式 (3)–(4) 迭代，取 M = 6。候选评分为保留间隔的平方误差和加 1200 倍截断几何分布的 KL 散度。观测概率按合并后的记录数乘候选周期再除以总时长估计。这些是合成实验的参数选择。范围仅涵盖平均周期，不推断逐次相位切换。

## 运行

Python 3.10 及以上版本，使用标准库。仓库根目录下执行

```sh
PYTHONPATH=src python3 examples/reference.py
PYTHONPATH=src python3 examples/intervals.py
PYTHONPATH=src python3 -m unittest discover -s tests
python3 interactive/build.py
```

每个案例都能单独打开。`outputs/filter.html` 从第 22 周期的一次停车推断排队，`outputs/realtime.html` 按时钟逐步重放。两页可以各自选择周期。

在 `outputs/six.html` 中选择任一行驶段或等待段，核对八种到达历史。十步版本见 `outputs/pts.html`，可逐步编辑到达概率。两种版本都由同一递推与独立逐车计数器给出结果。

打开 `outputs/arterial.html` 可拖动六个路口相位差并比较两种最大等宽绿波带。第 4.3 节比较原方案同一批车辆在 A 的第 28 与 30 秒的联合放行和独立假设。第 3.6 节区间实验以 12000 至 12399 为种子，每组在同一批记录中取前 20、80 和 320 个周期。

浏览器打开 `outputs/gallery.html`，即可离线拖动、播放或切换实验。页面由同一组函数生成，无需服务器。输出目录不进版本库。

六路口的模型由浏览器和 Node.js 共用。Node.js 20 或更新版本可运行数值检验与相位差扫描。跨语言核对会调用 python3。

```sh
node --test tests/*.cjs
node examples/offset-scan.cjs
node examples/offset-scan.cjs --rows 2026
```

最后一条命令输出带逐方案结果的 JSON。换用 31415、52987 或 202610 等种子可检查抽样敏感性。同一组方案复用同一批入口车辆。

## 实验索引

| 文件 | 内容与核对方法 |
| --- | --- |
| `src/ptskit/__init__.py` | 坐标变换、概率递推、矩估计、停车位置更新、双参数后验、两路口联合与独立传播 |
| `interactive/pts-view.js`、`pts-sample.js` | 行驶与等待概率、排队分布、到达序列枚举和逐车抽样 |
| `interactive/inference.js` | 合成车队、上报事件与两种信息条件下的后验 |
| `src/ptskit/lesson.py` | 十步周期、逐车定位记录、停车排位、极大似然与参数后验 |
| `interactive/observations.js`、`interactive/lesson-view.js` | 按时间截断轨迹，提取停车或直通报告，更新排队分布 |
| `interactive/experiments.js`、`interactive/studies.js` | 单路口 PTS、估计过程、双路口对照和视图联动 |
| `interactive/residual.js` | 跨周期联合分布、二次停车和五类轨迹段 |
| `interactive/full-cycle.js`、`interactive/coordination.js` | 干线进口道 45 或 90 步视图，C 路口一次提前返绿的条件计算 |
| `interactive/arterial.js` | 概率边、方向边际传播、最大等宽绿波、基于开绿时刻的坐标下降 |
| `interactive/point-queue.js` | 逐车蒙特卡洛基准，独立核对 FIFO 放行和 Newell 逐格运动 |
| `interactive/line-search.js` | 相邻相对时差的一维搜索、周期核高斯过程与期望改进 |
| `interactive/arterial-view.js`、`interactive/search-view.js` | 六路口联动图与两向延误、停车响应曲线 |
| `tests/` | 质量守恒、边流量、误差与回归检验、搜索预算和最优点核对 |

## 计算口径

[方法推导与计算复核](book/methods.md) 保留逐车基准、观测似然、实验条件与符号表。干线第 4.3 节将同一方案的解析结果和 1,024 周期逐车统计并列。单次停车时长按符合阈值的事件归一化，全程次数按车辆归一化。

**单路口**每步 2 秒，先到达后放行。前四步红灯，后六步绿灯，第 1、3、5、10 步各有 50% 的来车概率，每辆车有 20% 的上报概率。固定种子 3635。将有无车辆与有无上报的 81 种记录分别枚举，核对条件似然、排队分布与理论车均延误 3.75 秒。

前 80 轮共有 32 份报告。由停车排位识别出 25 次未报告的来车机会中有 9 次确有车，得到极大似然估计 42.4% 和 23.58%。实时回放固定这一参数组合。第 22 周期和第 49 周期的真实车辆相同，只有前者上报。核对时将每半秒的位置先截断至当前物理时刻，再按投影时刻筛选事件。估计器不能使用真实排位、未上报车或未来位置。后验网格为 49 × 49，先验等权，采用 90% 等尾区间。

**跨周期排队。** 附录 A 展示一条固定车序。B.1 的周期内概率图取自同一车序，列出第 9、10、14 步的外部到达、两支队长、内部转移和过线放行。B.2 从空队开始，两个周期共 16 步都采用同一个独立到达概率 a。每周期 4 步红灯、4 步绿灯，饱和度为 2a。仅计算两周期，不外推为稳态。队长统一记为 $X_t$，上标表示形成该队列的周期。第二周期的五类轨迹段依次对应 $A_t$、$X_t^{(1)}$、$Y_t$、$X_t^{(2)}$、$B_t$。三类流量显示事件概率，两支队列显示按格累加等待概率所得的平均队长。

**相邻路口。** 先用四个到达机会生成完整车队，再构造逐时隙边际相同、彼此独立的离开序列。两种算法都枚举前后两轮，延误差异不含抽样误差。

**双向干线。** 两向各一条车道，共享 90 秒周期和 40 秒有效绿灯。六个信号之间的行程时间为 20、16、24、18、22 秒。每周期每个方向有 20 个入口机会，南北向到达概率分别为 0.45 和 0.60。每轮可全部放完。车辆不转向、不换道、无二次停车或物理回堵。最短路段长于最大停车队列。

- 坐标变换将上游第 n 格的物理时刻平移 n × 0.5 秒。停车间距 7.5 米，车速 15 米/秒，反应时滞 1.5 秒。饱和车头时距为 2 秒。
- PTS 将每个路口的出发概率按路段行程时间平移，在下游采用逐步独立的伯努利到达。周期平稳与步间独立是不同假设。
- 逐车基准保留身份、释放顺序和上下游依赖。固定种子 2026、2027，各生成 1,024 轮，南向 9,133 辆、北向 12,238 辆。用周期延拓补足起点之前的车辆，逐车核对两种过线时刻，按周期聚合边频率。与 PTS 的差距同时包含抽样误差和传播近似。
- 绿波带采用固定速度与周期，穷举两个方向带起点的相对位置，取可行的最大共同宽度。两套等宽方案只改变剩余绿灯时间的分配。
- 主图逐个改变一个路口的时钟，优化双向加权延误。南北向各计全程车均停车次数，双向按入口车数加权。每个路口从到达到放行的连续等待只算一次。PTS 按到达量减去直接通过量累加，逐车核对按实际等待时隙大于零计数。曲线实验移动分界一侧的所有时钟，保持其余相邻相对时差，评价全程延误加每次停车 10 秒。贝叶斯优化是此一维问题的扩展对照，初始点为 −30、0、30 秒，搜索只查询所选位置。穷举提供独立基准。

## 研究依据

[博士论文](https://deepblue.lib.umich.edu/handle/2027.42/177983) · [概率时空图与信号优化](https://doi.org/10.1038/s41467-024-45427-4) · [状态估计与不确定性量化](https://doi.org/10.1016/j.trc.2026.105961) · [Newell 跟驰模型](https://www.sciencedirect.com/science/article/pii/S0191261500000448) · [Morgan 与 Little 的等宽绿波问题](https://doi.org/10.1287/opre.12.6.896)
