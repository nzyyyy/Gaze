# Gaze

Gaze 是一个精简、跨平台的桌面代码阅读与就地编辑工具。它专注于同时处理多个项目、快速定位文件和符号，不尝试成为完整 IDE。

![Gaze icon](src-tauri/icons/128x128.png)

## 已实现功能

- 多项目工作区：原生目录选择器导入、项目切换和折叠、通过项目行的更多菜单移除项目、SQLite 恢复上次工作区。
- 会话恢复：重新启动后恢复打开标签、活动标签、光标/滚动位置和文件树展开状态。
- 崩溃恢复：未落盘缓冲区在应用数据目录独立记录；重新打开文件时可人工选择恢复或放弃，不会自动覆盖磁盘文件。
- 懒加载文件树：只加载用户展开的目录，长列表虚拟化，目录优先排序，按类型显示图标。粘贴和删除后保留可见列表，原位刷新受影响的目录。支持同一项目内多选、批量移动和移到废纸篓；父目录与子项合并处理，先保存全部受影响编辑器，部分失败逐项报告且重试仅处理失败项。
- 代码阅读与编辑：CodeMirror 6、行号、括号匹配、代码折叠、多选、撤销/重做、文件内搜索、标签页。右侧缩略图支持点击和拖动滚动，鼠标定位时焦点留在编辑器；也可用 Tab 聚焦缩略图后通过键盘滚动。
- 缩进参考线：普通文本编辑区默认显示代码块的缩进竖线，光标落在参考线所在列时加深该线。双击参考线可选中对应代码块，双击其他行首缩进处只放置光标。可在「设置 → 编辑器」关闭参考线。
- 代码标题吸顶：滚动到代码块内部时在当前编辑区顶部保留最多三个外层标题，沿用编辑器的语法高亮，点击可跳回。默认开启，可在「设置 → 编辑器」关闭。支持按语法逐级扩大和缩小选区。
- 双编辑区：最多两个并排编辑区，标签可移动到另一侧；同一文件始终只有一个编辑器实例，右侧最后一页关闭后自动合并。
- 自动保存：编辑停顿约 800ms 后自动写盘，同一文件写入间隔至少约 1.5s；切换标签、窗口失焦、关闭前会立即刷盘。`Cmd+S` 可随时手动保存。
- 保存安全：原子写入、保留原编码（UTF-8/BOM/UTF-16 LE/BE）与主要换行风格、保留文件权限、保存前检测磁盘冲突、外部修改时暂停自动保存。
- 语法高亮：按文件名/扩展名异步加载 CodeMirror 语言包；未知类型和异常文件回退为纯文本。
- Markdown 预览：可切换源码、编辑与预览、仅预览。分栏支持左右或上下排列，隐藏源码缩略图，编辑时实时渲染，滚动源码时预览跟随。支持 GFM、标题锚点和项目内链接。本地图片通过项目范围资源协议加载，远程图片默认阻止并可按项目进行会话内信任，单次预览最多挂载 50 张图片。
- 图片查看：png/jpg/jpeg/gif/webp/ico/bmp 直接打开为图片查看器，经项目范围资源协议读取（含项目外临时文件），超过 20 MiB 拒绝加载。支持 `Cmd/Ctrl+滚轮`以光标为锚缩放、滚轮或拖拽平移、步进缩放（跨过 100% 时吸附）、适应窗口/实际大小、透明棋盘格和尺寸/大小信息栏，外部修改后自动重新加载；4 倍及以上放大使用像素化渲染。SVG 仍按文本源码编辑，其他二进制文件保持提示页。
- 快速打开：`Cmd+Shift+O` 搜索所有项目的文件，支持 `路径:行` 和 `路径:行:列`，行列从 1 开始。空查询优先显示最近访问的项目文件，选中时回到上次光标位置，文件记录可跨重启保留。同一窗口还可切换到当前项目的符号、可用操作和会话内最近位置。操作结果显示当前快捷键，最近位置可筛选并预览附近代码。
- 工作区搜索：真实 `rg --json` 流式结果，支持全部/当前项目、包含/排除 glob、大小写、正则、隐藏文件和忽略文件；输入防抖、旧请求取消、分页继续加载和结果虚拟化。
- 安全全局替换：先保存并锁定受影响的打开编辑器，再用同一搜索规则生成最终预览；所有候选文件可查看、勾选，确认或取消后解锁。执行时重新读取并校验文件指纹，复用原子写入、编码与换行保留和磁盘冲突拒绝；不支持/二进制/超限文件逐项报告，不静默跳过。最近一次替换可按原始字节一键撤销，后续发生修改的文件不会被覆盖，部分失败可重试。
- 文件符号：universal-ctags JSON 索引、当前文件大纲、项目符号搜索和多个定义候选。
- 代码补全：输入时自动弹出候选，支持语言包内置补全、当前文件单词和 LSP 语义补全；使用未保存缓冲区，拒绝过期响应及无效编辑。只在可编辑的普通大小文本中启用。
- 实时诊断：当前活动编辑器防抖同步未保存的代码，接收语言服务器推送的错误和警告，并在编辑器显示波浪线、行标记和说明。
- 问题导航：点击编辑区右上角的诊断图标查看当前文件的问题和行列位置，点击一条即可跳转。支持用快捷键跳到上一处或下一处诊断。
- 快速文档：按 `F1` 或通过 macOS「编辑」菜单查看光标处符号或当前补全候选的说明。悬停文档默认关闭，可在「设置 → 编辑器」开启。补全候选文档按需展开，符号文档支持 Markdown 和纯文本，文档内不加载图片或打开链接。
- 代码操作：通过编辑器快捷键或 macOS「编辑」菜单触发快速修复、整理导入、参数提示和格式化。输入调用的 `(` 或接受补全进入实参区后，参数提示约 1 秒显示，补全列表出现时暂隐。可在编辑器设置关闭自动显示，或按 `Cmd+P` 手动查看。修复和格式化处理当前未保存缓冲区，只应用当前文件的文本编辑，一次撤销即可恢复。格式化按选区或整文件执行，Python 整文件格式化和整理导入可使用本机 Ruff。具体能力取决于语言服务器。
- 精确导航：通用 stdio LSP 客户端，内置常用语言配置，支持定义、引用、实现和文档符号；LSP 不可用时定义跳转回退到 ctags，引用不会用文本搜索结果伪造。导航候选框贴近编辑器中可见的触发位置。引用浮层可点「在侧栏查看」，按文件分组保留结果，方向键选择并预览代码，回车或点击跳转，跳转后仍可继续浏览。项目外候选可选择跳转并以临时文件打开。所有跳转支持会话内后退/前进。
- 文件变更：notify 监听、防抖合并、增量路径索引、符号缓存失效、已打开文件重新载入。
- 集成终端：底部可拖拽面板、按项目隔离的多标签、真实 PTY + xterm.js，可运行交互式程序与 TUI。
- Git 工作区：左侧 Git 入口或 `Cmd+9` 将文件树切换为 Git 管理列表，主区显示差异和详情，保留文件标签与终端；复用 GitDock 的状态、差异、文件/代码块暂存、提交、Fetch/Pull/Push、分支、历史图、Stash、文件历史/Blame 与三阶段文本冲突处理。
- 文件树 Git 颜色：所有已导入项目无需打开 Git 工作区，即可通过名称颜色识别变更；折叠项目和父目录也汇总内部变更与冲突，切换项目时保留状态。修改为琥珀色、新增为绿色、删除与冲突为红色、重命名为紫色；悬停和辅助技术可查看具体状态及已暂存/部分暂存说明，并跟随 Git 状态刷新。
- 编码与安全：UTF-8/UTF-8 BOM/UTF-16 LE/BE、二进制检测、权限/不存在错误、路径穿越和目录符号链接循环防护。
- 深浅色主题：跟随系统，可切换浅色/深色。
- 滚动条在空闲时自动隐藏，出现时以低对比度显示，鼠标悬停或拖动滑块时高亮。
- 应用内下拉菜单和右键菜单用背景色高亮当前项。用鼠标打开文件树或编辑器的右键菜单后，悬停或按方向键才会高亮菜单项。用方向键导航时会从上次悬停的菜单项继续。菜单、文件树和结果列表中重复的文字提示仅在文字被截断时显示，路径、状态和快捷键等补充信息仍可悬停查看。
- 字体设置：右上角齿轮或 `Cmd+,` 打开设置，分别选择界面、编辑器和终端字体，预览后保存，重启后恢复。

## 技术栈

- 桌面：Tauri 2
- 后端：Rust + Tokio + rusqlite（bundled SQLite）
- 前端：React 19、TypeScript、Vite
- 编辑器：CodeMirror 6，可编辑并默认自动保存
- 搜索/索引：ripgrep、ignore、nucleo、universal-ctags、notify
- 语义导航：通用 LSP stdio 客户端
- 终端：portable-pty、xterm.js
- 长列表：`@tanstack/react-virtual`
- Git：本机 Git CLI（2.30+）、react-diff-view、refractor；代码来源及 MIT 许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

前端和 cargo 依赖均已锁定在 `pnpm-lock.yaml` 与 `src-tauri/Cargo.lock` 中。

## 环境要求

已验证环境：

- macOS 15.7 arm64
- Rust 1.96.0
- Node.js 24.19.0、pnpm 11.22.0
- Xcode 26.3
- ripgrep 15.2.0
- Universal Ctags 6.2.1
- typescript-language-server 6.0.2、TypeScript 5.9.3

最低版本按工具链要求：

- Rust stable（`rust-version = 1.85`）
- Node.js `>=20.19.0`（Vite 8 要求），推荐最新 LTS
- pnpm 11.x
- 对应平台的 Tauri 系统依赖（macOS Xcode CLT、Windows WebView2/VS Build Tools、Linux WebKitGTK 等，见 [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)）

### ripgrep

Gaze 通过 `rg --json` 实现内容搜索。macOS Homebrew：

```bash
brew install ripgrep
```

### Git

Git 管理需要本机 Git 2.30 或更高版本，按 PATH 查找；macOS 也检查 Homebrew 与系统路径。缺少 Git 不影响原有代码阅读、编辑和搜索。自定义路径可在下方配置中的 `tools.git` 设置，重启后生效。

鼠标悬停在编辑器行号旁的 Git 标记时，整段改动会一起高亮。点击标记，或从编辑器上下文菜单选择「查看此处代码变更」，可查看相对 HEAD 的增删行和行内变化，包含未保存内容。浮层默认自动换行，关闭换行后可横向滚动。「打开完整对比」会以打开时的编辑器内容创建只读标签页，并定位到所选改动。宽栏支持左右对照，窄栏使用上下对比，也可跳到上一处或下一处改动。

打开左侧 Git 入口，侧栏替换为已导入项目列表，显示项目名、分支及变更状态；有变更的项目以琥珀色边线高亮，新增行数显示绿色 `+`，删除行数显示红色 `−`，冲突使用红色边线。Git 页面隐藏文件标签栏，也不创建 Git 标签；主区直接提供“更改 / 历史 / 分支 / Stash”导航，列表与差异并列显示。点击项目文件入口会恢复原来的文件标签、文件树和编辑位置，各入口互斥高亮。

当前会话中，各项目独立保留 Git 浏览状态及提交草稿，切回时复用仓库状态，并继续查看原来的差异或历史。收到仓库变化后，只更新受影响的仓库。移除项目或更改其根目录后清除对应视图。

项目卡片的行数按整个仓库相对 HEAD 的整体变更汇总，包含未跟踪文本文件；部分暂存的文件只统计一次，二进制等无法统计的文件用 `*` 标示，悬停可查看说明。项目位于仓库子目录时，Git 工作区明确显示整个仓库的根目录和当前项目的相对位置；提交、分支和同步作用于整个仓库。同一 worktree 的多个项目共用仓库身份与行数统计，linked worktree 分别保存快照并共用 Git 引用写锁。

暂存前保存相关文件；提交只提交已暂存内容，不自动添加未暂存修改或推送。切换分支、拉取、合并、rebase、Stash 应用等操作会等待受影响编辑器保存并暂停自动保存；丢弃仅在确认后重载目标缓冲区。保存失败、快照过期或其他写操作占用仓库时会阻止执行。

Pull 默认只允许 fast-forward；Push 会为新的远程分支设置 upstream。同步计数来自本地远程跟踪引用，不自动 Fetch。停止 Git 进程不代表回滚，合并/rebase 状态继续显示恢复操作。Git 输出仅保留当前会话最近 500 行，不写入应用持久化日志；认证使用系统 Git 的 credential helper/SSH agent，不提供应用内密码输入。

内部冲突编辑器只支持普通三阶段 UTF-8 文本冲突；二进制、特殊冲突和超限差异使用已配置的外部合并/差异工具。裸仓库仅提供只读历史。克隆和初始化暂通过现有终端完成，再导入项目或重新检测。

移植评估及采用方案见 [docs/git/migration-assessment.md](docs/git/migration-assessment.md)，可交互布局草稿保存在 [docs/git/interaction-draft.html](docs/git/interaction-draft.html)。

也可使用发行版包管理器。Gaze 会先读取配置中的 `tools.rg`，再查找 `PATH` 和 `/opt/homebrew/bin/rg`。启动后侧栏搜索会明确显示工具是否可用。

### universal-ctags

Gaze 只接受 Universal Ctags（不是 BSD/Exuberant ctags 的旧行为）。macOS：

```bash
brew install universal-ctags
```

Gaze 会检查 `ctags --version` 是否包含 `Universal Ctags`。没有 ctags 时阅读、快速打开和全局搜索仍然可用，只禁用 ctags 大纲/符号搜索；LSP 仍可独立使用。

### TypeScript 语言服务器

在「设置 → 插件 → 语言支持」可以独立启停「JavaScript / TypeScript 语义支持」，默认开启。停用后会关闭对应的语言服务器会话，编辑器仍提供语法高亮和文件内补全。

Gaze 从本机启动语言服务器。macOS 上可将它安装到用户目录，和 Pyright 一样在[配置文件](#工具和-lsp)中指定启动路径。下面的命令使用仓库集成测试的服务端版本：

```bash
mkdir -p "$HOME/.gaze/lsp/typescript"
npm install --prefix "$HOME/.gaze/lsp/typescript" \
  typescript@5.9.3 typescript-language-server@6.0.2
```

使用这个目录时，在 `lsp` 的 `typescript` 项中把 `command` 设为 Node.js 的绝对路径，把 `args` 设为 `typescript-language-server/lib/cli.mjs` 的绝对路径与 `--stdio`。`initializationOptions.tsserver.path` 指向同一安装目录下的 `typescript/lib/tsserver.js`。JSON 中各路径需写完整路径。Node.js 版本须满足所安装语言服务器的要求。

Gaze 内置的 TypeScript 配置为：

```text
typescript-language-server --stdio
```

扩展名：`ts`、`tsx`、`js`、`jsx`、`mjs`、`cjs`、`mts`、`cts`。

内置预设使用 TypeScript 的语义服务处理首次补全，避免项目加载时仅返回语法候选。

需要指定 TypeScript 版本时，可以在用户配置的 LSP 项中传入 `initializationOptions.tsserver.path`，指向本机 `typescript/lib/tsserver.js`。自定义预设也可以设置 `initializationOptions.tsserver.useSyntaxServer` 为 `"never"`。

### 多语言代码补全

下表是内置的服务器启动预设。只安装需要的服务器，并将命令加入 Gaze 启动时的 `PATH`，或通过下方 `config.json` 指定绝对路径；安装或修改配置后重启 Gaze。Gaze 不会自动下载服务器，也不将它们打进安装包。服务器在打开支持的代码文件时按项目启动，没有服务器时仍有文件内单词补全及语言包提供的补全。

| 语言                             | 默认命令                                       | 安装包／运行环境                                                |
| -------------------------------- | ---------------------------------------------- | --------------------------------------------------------------- |
| TypeScript、JavaScript、TSX、JSX | `typescript-language-server --stdio`           | `typescript`、`typescript-language-server`（npm）               |
| Python                           | `pyright-langserver --stdio`                   | `pyright`（npm）及 Python 环境                                  |
| Rust                             | `rust-analyzer`                                | rustup 的 `rust-analyzer` 组件                                  |
| Go                               | `gopls`                                        | `golang.org/x/tools/gopls`（go install）                        |
| C、C++、Objective-C              | `clangd`                                       | LLVM；项目应提供 `compile_commands.json`                        |
| Java                             | `jdtls`                                        | Eclipse JDT Language Server 及其要求的 JDK                      |
| C#                               | `csharp-ls`                                    | 同名 .NET tool 及 .NET SDK                                      |
| PHP                              | `intelephense --stdio`                         | `intelephense`（npm）                                           |
| Ruby                             | `solargraph stdio`                             | `solargraph`（gem）                                             |
| Lua                              | `lua-language-server`                          | Lua Language Server                                             |
| Shell（sh、bash）                | `bash-language-server start`                   | `bash-language-server`（npm）                                   |
| Swift                            | `sourcekit-lsp`                                | Swift 工具链                                                    |
| Kotlin                           | `kotlin-lsp --stdio`                           | JetBrains Kotlin LSP；支持的项目类型取决于版本                  |
| Dart                             | `dart language-server --protocol=lsp`          | Dart／Flutter SDK                                               |
| R                                | `R --vanilla --slave -e languageserver::run()` | R 及 `languageserver` 包                                        |
| SQL                              | `sqls`                                         | `github.com/sqls-server/sqls`（go install）；表名补全需配置连接 |
| HTML                             | `vscode-html-language-server --stdio`          | `vscode-langservers-extracted`（npm）                           |
| CSS、SCSS、Less                  | `vscode-css-language-server --stdio`           | `vscode-langservers-extracted`（npm）                           |
| JSON、JSONC                      | `vscode-json-language-server --stdio`          | `vscode-langservers-extracted`（npm）                           |
| YAML                             | `yaml-language-server --stdio`                 | `yaml-language-server`（npm）                                   |
| Vue                              | `vue-language-server --stdio`                  | `@vue/language-server`（npm），见下方限制                       |
| Svelte                           | `svelteserver --stdio`                         | `svelte-language-server`（npm）                                 |

服务器来源及配置参考：[clangd](https://clangd.llvm.org/installation)、[Kotlin LSP](https://github.com/Kotlin/kotlin-lsp)、[Dart](https://dart.dev/tools)、[R](https://github.com/REditorSupport/languageserver)、[sqls](https://github.com/sqls-server/sqls)、[HTML/CSS/JSON](https://github.com/hrsh7th/vscode-langservers-extracted)、[YAML](https://github.com/redhat-developer/yaml-language-server)、[Vue](https://github.com/vuejs/language-tools/tree/master/packages/language-server)、[Svelte](https://github.com/sveltejs/language-tools/tree/master/packages/language-server)。

输入标识符或常见触发符号（如 `.`）会自动请求候选；`Ctrl+Space` 手动唤起，方向键选择，`Enter`／`Tab` 接受，`Escape` 关闭。macOS 的 `Ctrl+Space` 可能被输入法快捷键占用。

LSP 补全保留服务器排序，支持候选详情解析、同文件自动导入和带编号的参数占位，补全和导入可一起撤销。自动导入取决于服务器返回的同文件编辑。补全目前处理编号和默认值占位，不执行 LSP 命令，也不展开 snippet 的变量、选择列表和转换。

**文件路径补全**默认开启，可在「设置 → 插件 → 编辑器」中关闭。Markdown 链接和图片目标支持 `./`、`../` 以及以 `/` 开头的项目根路径。JavaScript、TypeScript、Python、Rust、C/C++、Go、Java、JSON、YAML 和 TOML 的普通引号字符串支持相对路径，JavaScript / TypeScript 的 `import` 和 `export` 模块路径由语言服务处理。输入 `/` 后自动提示，尚未输入 `/` 时可用 `Ctrl+Space` 手动提示。选中目录后会继续提示下一级，选中文件后可单独撤销这次插入。候选来自当前项目的索引，可提示包含已索引文件的目录。

Vue 新版服务器的脚本类型能力依赖 `@vue/typescript-plugin` 与自定义 `tsserver/request` 桥接，目前未实现该桥接，Vue 保留本地／模板补全；需要完整脚本补全时可自定义使用支持独立模式的服务器及其初始化选项。不能把预设等同于各语言服务器均已实机验证。

包体只增加通用补全代码和少量配置；高亮包原本已按语言异步加载，新增语言预设不会打包对应工具链。外部服务器和 SDK 会单独占用本机磁盘，已启动的服务器也会占用内存。

### Python 解释器

打开工作区中的 Python 文件后，点击状态栏里的 **Python** 可以查看和切换该项目的解释器。自动模式优先使用项目根目录的 `.venv`，也会识别 `UV_PROJECT_ENVIRONMENT` 指向的已有环境以及项目中具有 `pyvenv.cfg` 的环境。没有明确匹配时，可以从 Conda、uv、pyenv、Poetry、Pipenv 等候选中选一个，或直接选择 `bin/python`（Windows 上通常为 `Scripts/python.exe` 或 `python.exe`）。

手动选择按工作区项目保存。切换后，Gaze 会重新启动该项目的 Python 语言服务器，并把解释器路径交给支持该设置的服务器。Pyright 仍会优先使用项目配置里明确指定的 `venv` 和 `venvPath`。自动发现只查询已有环境。

## 安装与运行

```bash
pnpm install --frozen-lockfile
pnpm tauri dev
```

前端开发服务器固定使用 `http://localhost:1420`。Tauri 2 CLI 是项目内开发依赖，不需要全局安装 `cargo-tauri`。

## 用户配置

### 插件

在「设置 → 插件 → 全部」可导入包含 `gaze-plugin.json` 的本地目录。Gaze 将清单和入口复制到应用数据目录，初次导入默认停用。启停和卸载即时生效。重新导入同一 ID 会替换安装内容并停用该版本，本机插件需重新授权。Mermaid、Markdown 快捷插入、KaTeX 数学公式、AI 行内补全、Python 语义支持、JavaScript / TypeScript 语义支持、文件路径补全和内容缩略图随 Gaze 发布，在「设置 → 插件」中启停，保存设置后生效。缩略图沿用已有的显示偏好。终端和 Git 由 Gaze 直接提供，原有入口和快捷键始终可用。

- [Text and CSV](examples/plugins/text-tools) 使用受限 JavaScript。启用后，选中文本，再从编辑器的「插件命令」选择 `Uppercase selection`。在 Markdown 预览中，可用 `csv` 围栏将第一行作为表头渲染成表格。
- [Native Text Tools](examples/plugins/native-command) 是适用于 macOS / Linux 的本机插件示例，需要 `python3` 可从系统默认 `PATH` 找到。授权并启用后，选中多行并运行 `Sort selected lines`。Windows 本机插件使用 `.exe` 入口。

#### AI 行内补全

默认停用。启用后在「设置 → 插件」打开 AI 配置，选择 OpenAI Responses、OpenAI Chat Completions 或 Anthropic Messages 协议，填写 HTTPS Base URL、模型 ID 和 API Key。开关打开但接口、模型 ID 或 API Key 未填全时，保存会提示补全并跳到 AI 配置页，不会静默关闭开关。`Cmd+Shift+Enter` 可立即请求；AI 灰字用 `Tab` 接受，列表候选仍用 `Enter` 接受，`Escape` 取消。

启用后，点击编辑器状态栏终端左侧的「AI 补全」，可查看当前模型、调用次数、累计 Token、平均每次 Token 和平均调用耗时。用量按模型保存在应用内存中，重启后清零。调用次数统计实际发起的补全调用，兼容重试归入同一次调用，设置中的测试连接不计入。Token 以服务商返回值为准，平均耗时基于已返回结果的网络调用。

补全仅发送光标前后最多 3000/1000 个 Unicode 字符、少量近期编辑及经路径安全检查的相关声明。忽略文件、常见凭据文件和越界符号链接不会发送；这不能替代对普通源码中敏感信息的人工审查。API Key 当前随偏好设置明文存储在本机 SQLite，不使用系统钥匙串。与输入匹配的建议和短期相关声明缓存在当前编辑器内存中，缓存不会写入 SQLite，切换文件或修改配置后清空。

模型质量评测是显式忽略的合成样本测试，需要开发者自行设置 `GAZE_AI_EVAL_PROTOCOL`、`GAZE_AI_EVAL_URL`、`GAZE_AI_EVAL_MODEL`、`GAZE_AI_EVAL_API_KEY` 后运行 `cargo test --manifest-path src-tauri/Cargo.toml model_accuracy_evaluation -- --ignored --nocapture`。该命令会把测试 fixture 发送到所配置的云端接口，常规测试不执行此步骤。

#### 编写外部插件

以示例清单为起点。`id` 使用 `publisher.name`，各部分以小写字母起始，后续可使用小写字母、数字或连字符。`gaze` 是保留的发布者。`name` 与 `version` 用于展示，`apiVersion` 填 `1`，`runtime` 填 `javaScript` 或 `native`。`entry` 是插件目录下的普通文件名。`contributes` 声明命令的 `id` 和 `title`，或 Markdown 渲染器的 `language`。内置渲染器的语言名保留，同一语言只能启用一个外部渲染器。

受限 JS 将同步函数赋给 `globalThis.gazePlugin`。脚本可以预先打包为一个 UTF-8 `.js` 文件。它只通过函数参数和返回值与 Gaze 交换数据，在独立的 QuickJS 进程中按次执行，文件、网络、模块加载和 Tauri IPC 均不可用。本机插件由 Gaze 直接启动，读取标准输入直到 EOF，将一个 JSON 结果写到标准输出后正常退出。本机插件只声明命令，以当前系统用户权限运行，适合可信代码。

| 贡献          | 请求                                                                         | 响应                                                                                       |
| ------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 编辑器命令    | `{"kind":"command","id":"uppercase","text":"hello","language":"Plain Text"}` | `{"kind":"unchanged"}` 或 `{"kind":"replace","text":"HELLO"}`                              |
| Markdown 渲染 | `{"kind":"markdown","language":"csv","code":"name\nGaze"}`                   | `{"kind":"text","text":"Gaze"}` 或 `{"kind":"table","headers":["name"],"rows":[["Gaze"]]}` |

请求正文最大 64 KiB，响应 JSON 最大 256 KiB，表格最多 32 列和 256 行。Markdown 在代码块可见时执行，失败时展示源码。编辑器命令的替换由 Gaze 校验并写入撤销历史。

#### 开发内置插件

内置插件在 `src/plugins/builtins.ts` 声明启用设置，在 `src/plugins/runtime.tsx` 注册贡献。Markdown 渲染器可直接提供 React 组件，编辑器的内置补全可提供现有的 `CompletionContribution`。编辑器和预览从运行时取已启用的贡献，同类插件只需实现并注册贡献。

### 字体

右上角的设置页支持系统默认、Maple Mono NF CN 和 Consolas。界面默认使用系统字体，编辑器与终端默认使用内置 Maple Mono NF CN；更改后点击“保存设置”立即生效，不会重建文件编辑器或终端会话。“恢复默认”会重置预览，保存后应用。

Maple 字体随应用离线打包，包含中文、Nerd Font 图标及常规/粗体/斜体/粗斜体四种样式，来源和 OFL 许可证见 `src/assets/fonts/`。Consolas 不随应用分发，需要本机合法安装；字体或字符缺失时回退到 Maple。字体偏好保存在应用 SQLite 数据库中。

### 工具和 LSP

配置文件位于 Tauri 的应用配置目录：

- macOS：`~/Library/Application Support/com.gaze.reader/config.json`
- Windows：`%APPDATA%\com.gaze.reader\config.json`
- Linux：`$XDG_CONFIG_HOME/com.gaze.reader/config.json`

配置文件不存在时使用内置默认值。配置在应用启动时读取，修改后请重启 Gaze。示例（路径均为占位符，不要提交本机路径）：

```json
{
  "tools": {
    "git": "/path/to/git",
    "rg": "/path/to/rg",
    "ctags": "/path/to/ctags"
  },
  "lsp": [
    {
      "id": "rust",
      "languages": ["rust"],
      "extensions": ["rs"],
      "command": "rust-analyzer",
      "args": []
    },
    {
      "id": "typescript",
      "languages": ["typescript", "typescriptreact", "javascript", "javascriptreact"],
      "extensions": ["ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts"],
      "command": "typescript-language-server",
      "args": ["--stdio"],
      "initializationOptions": {
        "tsserver": {
          "path": "/path/to/typescript/lib/tsserver.js"
        }
      }
    }
  ]
}
```

说明：

- 命令直接通过进程参数启动，不经过 shell，也不会自动执行项目脚本。
- `extensions` 决定某个语言服务器负责哪些文件。
- 自定义服务器的 `id` 也会作为未知扩展名的 LSP `languageId`。
- 自定义扩展名映射优先于所有内置语言预设；同名服务器配置会替换该内置预设。
- SQLite 数据库和应用日志写入应用自己的数据目录，不修改被导入项目。

## macOS 菜单栏

macOS 原生应用提供「Gaze、文件、编辑、视图、前往、窗口」菜单，支持打开文件、导入项目、保存、关闭标签页、搜索、代码导航和切换终端。应用内原有入口仍保留。

「文件 → 自动保存」和「视图」中的自动换行、行号、状态栏、主题选项直接保存并生效，勾选状态与设置页同步，重启后恢复。字体、字号、配色和保存延迟等详细选项仍在「Gaze → 设置…」中调整。设置对话框打开或操作繁忙时，相关菜单暂不可用。

关闭标签页和退出前会尝试保存修改；保存失败或冲突时保留文件，提供取消、重试及放弃修改选项。此菜单仅用于 macOS 原生应用，浏览器预览保留原有操作方式。

## 快捷键

默认键位参考 IntelliJ IDEA 的 macOS keymap，导入项目和终端使用 Gaze 的键位。在「设置 → 快捷键」点击命令即可录制，按 `Backspace` / `Delete` 清除，按 `Esc` 取消，保存后生效。字母、数字和标点键需搭配 `Cmd`、`Option` 或 `Control`。`Cmd+Backspace` 在编辑器删除整行，在文件树将选中项移到废纸篓。

| 快捷键                      | 功能                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------- |
| `Cmd+S`                     | 立即保存当前文件（自动保存之外的强制刷盘）                                                           |
| `Cmd+,`                     | 打开设置                                                                                             |
| `Cmd+O`                     | 打开文件                                                                                             |
| `Cmd+Shift+O`               | 快速打开（文件、符号、操作、最近位置）                                                               |
| `Cmd+Alt+O`                 | 导入项目目录                                                                                         |
| `Cmd+W`                     | 关闭当前标签页                                                                                       |
| `Cmd+Q`                     | 保存修改后退出                                                                                       |
| `Cmd+F`                     | 当前文件内搜索（CodeMirror 搜索面板）                                                                |
| `Cmd+R` / `Cmd+L`           | 当前文件内替换 / 跳到行列                                                                            |
| `Ctrl+G` / `Ctrl+Shift+G`   | 选中下一个匹配 / 撤回最后选中的匹配                                                                  |
| `Cmd+Ctrl+G`                | 选中当前文件中的全部匹配                                                                             |
| `Cmd+Shift+8`               | 切换当前标签页的列选择模式                                                                           |
| `Cmd+D`                     | 复制当前行或选区                                                                                     |
| `⇧⌥↑` / `⇧⌥↓`               | 上移 / 下移所在行或选中的行                                                                          |
| `⇧⌘↑` / `⇧⌘↓`               | 按语法上移 / 下移同一代码块内的语句，纯文本按行移动                                                  |
| `Cmd+Alt+Shift+C`           | 复制当前位置，格式为 `相对路径:行号`                                                                 |
| `Cmd+Shift+F`               | 工作区全局内容搜索                                                                                   |
| `Cmd+1` / `Cmd+3` / `Cmd+7` | 切换到文件 / 搜索 / 符号与大纲侧栏                                                                   |
| `Cmd+9`                     | 打开 Git 工作区                                                                                      |
| ``Ctrl+` ``                 | 打开或关闭底部终端（macOS 的 ⌘` 被系统窗口切换占用）                                                 |
| `Cmd+\`                     | 打开或关闭右侧编辑区                                                                                 |
| `Cmd+[` / `Cmd+]`           | 代码导航后退 / 前进（编辑区内替代默认的增减缩进，缩进用 `Tab` / `Shift+Tab`）                        |
| `Cmd+单击符号`              | 确认目标后高亮，单击跳转定义或完整文件路径                                                           |
| `Cmd+B`                     | 跳转到定义；LSP 不可用时显示 ctags 定义候选。光标在声明本身上时显示引用（Markdown 文件内保留为粗体） |
| `Alt+F7`                    | 查找引用；需要可用 LSP，绝不使用文本结果伪造引用                                                     |
| `Cmd+Alt+B`                 | 查找实现                                                                                             |
| `Shift+F6`                  | 重命名当前文件                                                                                       |
| `Cmd+C` / `Cmd+V`           | 复制 / 粘贴当前文件（没有选中文本且焦点不在输入框时）                                                |
| `Cmd+Backspace`             | 删除整行（编辑器）或移到废纸篓（文件树）                                                             |
| `Cmd+N` / `Cmd+Shift+N`     | 在当前文件所在目录新建文件 / 文件夹                                                                  |
| `F2` / `Shift+F2`           | 编辑区内跳到下一处 / 上一处问题                                                                      |
| `F1`                        | 查看光标处符号或当前补全候选的文档                                                                   |
| `Alt+↑` / `Alt+↓`           | 按语法扩大 / 缩小选区                                                                                |
| `Alt+Enter`                 | 显示当前位置的快速修复                                                                               |
| `Cmd+Alt+L`                 | 格式化选区或当前文件                                                                                 |
| `Cmd+Ctrl+Alt+O`            | 整理导入                                                                                             |
| `Cmd+P`                     | 显示参数提示                                                                                         |
| `Escape`                    | 关闭快速打开/导航候选浮层或清除搜索输入                                                              |

按住 `Option+Shift` 点击增删光标。连按两次 `Option`，第二次按住并按方向键，可向上或向下添加光标。按住 `Option` 拖动可做一次矩形选择。开启列选择模式后，直接拖动或按 `Shift+方向键` 可框选，短行的光标可以落在行尾之外。输入或粘贴时补齐空格，一次撤销同时恢复空格和文本。

在编辑器正文右击，或用 `Shift+F10`，可打开编辑器菜单。右击选区内会保留多段选区，右击选区外会把光标移到点击处。菜单按当前位置提供剪贴板、工作区选中文本搜索、列模式、代码导航和代码操作。只读文件仍可复制和导航。

在可编辑的 Markdown 源码中，在行首或空格后输入 `/` 打开快速插入菜单。可输入中文名称或英文命令筛选，例如 `/表格`、`/table`、`/h2`。用方向键和回车选择，也可以点击候选。按 `Esc` 关闭菜单并保留输入。标题、表格、代码块、Mermaid 和公式等块级选项在命令独占一行时出现，链接和图片地址也可在行内插入。

在 Markdown 源码编辑区，`Cmd+B` 插入粗体（优先于跳转到定义），`Cmd+I` 插入斜体，`Cmd+K` 插入链接。有选区时使用选中文字，没有选区时在光标处插入待填写的语法。

标签页获得焦点时，可用 `←/→` 循环切换、`Home/End` 跳转首尾，`Alt+Shift+←/→` 调整顺序。文件树获得焦点时，可用 `↑/↓` 移动选择、`←/→` 折叠/展开或返回父级/进入子项，`Enter` 打开当前项。 `Cmd+单击` 切换选中，`Shift+单击` 或 `Shift+↑/↓` 连续选择，空格切换当前项，`Cmd+A` 选择当前项目可见文件和目录；`Delete/Backspace` 打开所选项的废纸篓确认框。

符号侧栏提供“查找实现”按钮，对当前光标位置执行 LSP `textDocument/implementation`。

## 示例工作区

导入 [`fixtures/demo`](fixtures/demo) 即可试用。它是小型原创 TypeScript 项目，覆盖：

- 中文文件名 `src/中文示例.ts` 和中文标识符；
- emoji 前后的 UTF-16 位置；
- TypeScript 定义、引用、实现和文档符号；
- 两个同名 `inspect` 函数，用于 ctags 多候选；
- 被 `.gitignore` 排除的 `ignored/secret.ts`，用于验证搜索选项。

不需要在示例目录中安装依赖；如果要在开发版中验证 LSP，项目会从工作区父目录的 Gaze `node_modules` 找到 TypeScript，或按上文配置 `tsserver.path`。

## 验证命令

```bash
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
pnpm tauri build
```

macOS 的 `src-tauri/tauri.macos.conf.json` 将打包目标限制为 `app`，因此构建只生成 `.app`，不会生成或挂载 `.dmg`。

Rust 测试包含：

- 路径穿越、嵌套 `.gitignore`、增量路径索引与 SQLite 缓存；
- 编码/BOM/二进制/CRLF/Unicode 位置；
- 原子写入、UTF-8/BOM/UTF-16 回写、CRLF 恢复、冲突检测、强制覆盖与权限保留；
- 真实 `rg --json` 搜索、`.gitignore`、流式分页继续与取消；
- true Universal Ctags JSON 解析和 TSX 映射；
- 真实 `typescript-language-server` 的初始化、文档符号、定义、引用和实现（未安装服务器时该测试会跳过并打印说明）；
- LSP framing、Content-Length、URI/跨项目根和位置编码转换。
- GitDock 的真实临时仓库回归：状态/历史/拓扑、部分暂存、过期快照拒绝、冲突写入保护、分支/远程操作、带 lease 推送与进程组取消；以及 Gaze 的仓库身份隔离和编辑器/Git 写锁协调。

## 数据与性能策略

- 启动时不会同步扫描项目；先恢复工作区 UI，再后台处理活动项目，其他项目排队。
- 路径索引、ctags、文件读取和 SQLite 访问都在异步命令或阻塞线程中执行。
- 不把源码复制进 SQLite；只保存路径、文件指纹和符号元数据。
- 首版不建立全文索引，内容搜索直接使用 ripgrep。
- 搜索每页 200 条、每批最多 40 条发送到前端；到 5000 条硬上限后停止并明确提示。
- 快速打开最多返回 120 条；项目符号搜索最多 200 条；LSP 引用最多 1000 条。
- 文件读取上限 20 MiB；超过 2 MiB 或存在超过 20,000 个 UTF-16 单元的单行时切换纯文本模式，关闭高亮、折叠和自动换行，并保持只读。
- 读取文件上限之外不做静默截断；错误会显示在阅读区。
- 保存使用同目录临时文件和 `rename` 原子覆盖；保存前比较文件指纹，磁盘被外部修改时不会静默覆盖。
- 自动保存会先恢复原文件的主要换行风格；混合换行文件会统一为其中占多数的一种。
- 目录符号链接不递归展开；指向项目外的文件符号链接会被拒绝。

## 当前限制

- 文件树按整行选中和高亮，支持新建文件/文件夹、重命名、项目内移动和移到系统废纸篓；通过右键菜单或行内“…”操作，支持同一项目内多选后批量移动和移到废纸篓。操作前先保存受影响文件，保存失败时阻止操作。
- 不提供跨项目移动、文件树拖拽、另存为、自动格式化、调试、插件市场或 AI 聊天；移动和重命名不会自动修改代码中的 import 路径。
- 分栏最多两个并排编辑区，不支持任意嵌套或拖拽布局；同一文件在任一时刻只有一个编辑器实例。
- 崩溃恢复只恢复未落盘文本，不恢复撤销历史、终端会话或导航后退/前进历史；恢复前必须人工确认。
- 全局替换只处理可正常编辑的文本文件；预览超过 200 个文件或 5000 处匹配时禁止执行，外部修改导致指纹变化时必须重新预览。
- 二进制文件以及超过 20 MiB 的文件不能在编辑器中打开。
- 大文件/超长行、无效 UTF-8 文件保持只读；大文件/超长行不提供语法级功能。
- 自动保存不覆盖检测到的磁盘冲突：冲突后需要选择“覆盖磁盘文件”或“重新载入”。
- ctags 候选是文本符号，不是精确语义结果；多个候选必须由用户选择。
- LSP 提供常用语言的启动预设，用户仍需自行安装语言服务器和 SDK；不捆绑、自动下载或逐一保证服务器版本兼容。真实服务器集成测试当前覆盖 TypeScript。
- `Alt+F7` 在没有 LSP 或服务器不支持 references 时只显示明确原因，不回退为文本搜索。
- 未在 Windows/Linux 实机运行时验证；本仓库只在 macOS arm64 上执行了完整构建、真实 LSP/ctags/rg 集成和桌面进程验证。
- 目录符号链接为了防循环不展开；全局 git ignore 的增量匹配相比启动全量扫描有边界差异。
- 终端会话不持久化，应用重启后结束；shell 取 `$SHELL` / `%COMSPEC%`，暂不支持自定义 shell、启动参数或 shell integration。
- 应用内设置目前仅支持字体；工具和 LSP 通过上述 JSON 配置。

## 项目结构

```text
src/                 React UI、CodeMirror、搜索/符号/快速打开组件
src/lib/             IPC 类型封装、状态与语言识别
src-tauri/src/
  workspace 相关      lib.rs（Tauri 命令和生命周期）
  cache.rs           SQLite 工作区、路径、符号缓存
  files.rs           目录懒加载、编码/二进制/大文件策略、安全路径
  path_index.rs      ignore 遍历、nucleo 模糊匹配、增量路径更新
  search.rs          ripgrep JSON 流、背压分页、取消
  symbols.rs         universal-ctags 增量索引和候选
  lsp/               JSON-RPC stdio 客户端、会话管理、位置转换
  watcher.rs         notify 防抖和增量刷新
  terminal.rs        PTY 会话、读写/缩放、按项目清理
fixtures/demo/       小型原创示例工作区
```

## 许可证

本项目采用 [MIT 许可证](LICENSE)。第三方代码和图标的许可声明见
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，随附字体采用
[SIL Open Font License 1.1](src/assets/fonts/LICENSE.txt)。
