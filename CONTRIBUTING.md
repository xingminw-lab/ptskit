# 学生如何改进读本

默认在自己的 GitHub fork 中工作。已有 Write 权限的成员也可以在本仓库新建分支。由维护者审阅 PR、合并和发布。无需 Lab Platform、课题组服务器账号或上游写入权限。代码和内容仅限学术与非商业用途，商业使用须事先获得书面许可。向公开仓库提交前，请确认你有权分享改动。

## 1　准备自己的副本

**已有 Write 权限**的成员可以直接使用下列命令。每次改稿从最新的 main 新建分支。向该分支推送，再发起合并到 main 的 PR。普通写入者需要一人批准，追加提交后需要重新审核。正式站点只从 main 的 docs 目录发布。

```sh
git clone https://github.com/xingminw-lab/ptskit.git
cd ptskit
git switch -c improve-signal-clock origin/main --no-track
```

**使用个人 Fork** 时，在 [ptskit](https://github.com/xingminw-lab/ptskit) 选择 Fork，确认目标是自己的账号。用你的 GitHub 用户名替换 USERNAME。首次执行

```sh
git clone https://github.com/USERNAME/ptskit.git
cd ptskit
git remote add upstream https://github.com/xingminw-lab/ptskit.git
git fetch upstream
git switch -c improve-signal-clock upstream/main --no-track
```

以后每次先提交或妥善保留本地改动，再用 git fetch 更新相应的远端引用。直接编辑中文正文 `book/zh.md`、英文正文 `book/en.html`、绘图程序 `book/layout/graphs.py` 或 `interactive/` 中相应模块。举例来说，第一章的估计程序在 `interactive/cycle.js`，核对用例在 `tests/cycle.cjs`。修改模型时同时检查两个语言版本。

## 2　独立预览

使用 Python 3.10+、Node.js 20+ 和 make。运行 `make test` 和 `make preview`。浏览器打开 [中文](http://127.0.0.1:18675/) 或 [English](http://127.0.0.1:18675/en.html)。修改后另开终端运行 `make book` 并刷新。若端口已占用，可用 `make preview PORT=19080` 换到 19080。按 Ctrl+C 关闭。也可直接打开 docs 中两份 HTML，不需要网络。请用 390 像素宽和电脑窗口各检查一次。

## 3　把可复查的版本交给老师

```sh
git status --short
git add -p
git add docs/index.html docs/en.html
git diff --cached --stat
git commit -m "Explain cycle estimation and test sparse observations"
git push -u origin HEAD
```

新文件须单独 git add。不要提交真实轨迹、报告原件、账号、未发表数据或服务器配置。从工作分支发起 Pull request，目标选择 xingminw-lab/ptskit 的 main。写明研究问题、改了什么、如何复现、预期与实测数值，以及修改的章节锚点。附前后截图或短录屏。

本机 localhost 链接只在本机可用。如需对外分享自己的预览，确认仅有可公开素材后，在自己 fork 的 Settings → Pages 中选择 Deploy from a branch，选择刚推送的分支和 /docs。等构建完成，把 GitHub 显示的网址及对应提交号附在 PR。其他人也能访问公开预览。未公开研究应留在获准的私有空间。

## English

Contributors with Write access can push a topic branch to this repository. The protected main branch requires one approval for ordinary writers and resets approval on new commits. Others can fork the repository, create a topic branch from upstream/main, and edit the sources. Run `make test`, then `make preview`. The local server binds to loopback. Rebuild with `make book` after editing. Include both rendered editions in your PR, along with expected values, screenshots and reproduction steps. Optional public previews can be served from your own fork and topic branch using GitHub Pages with /docs as the source. Share the preview URL and commit hash. Submit synthetic data only. The maintainers review and release the official site. Contributions must be yours to share under the [project license](LICENSE).
