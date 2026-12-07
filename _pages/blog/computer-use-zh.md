---
layout: "research-note"
title: "Computer-Use Harness：从截图点击到多通道执行与状态核验"
permalink: "/blog/agent-harness-computer-use/zh/"
blog_part: 6
blog_lang: "zh-CN"
english_url: "/blog/agent-harness-computer-use/"
original_created: "2026-12-07"
english_published: "2026-12-07"
---

* 目录
{:toc}

## 1. Computer-Use Harness 的基本框架

Computer-Use Agent（CUA，也叫 GUI Agent）要解决的，是让模型像人一样操作一台真实的电脑：打开应用、点按钮、填表格、跨应用搬运数据，最后让系统停在用户想要的状态。输入通常包含三部分：用户的自然语言任务、当前桌面的观察（截图、可访问性树 AX / DOM、文件与进程状态），以及到目前为止的交互历史；输出不是一段回答，而是一串会真正改变环境的动作。通用链路可以概括为：

<b>观察组装 → 定位（Grounding）→ 规划与通道选择 → 执行 → 状态核验与恢复 → 终止判定</b>

和 [Coding]({{ "/blog/agent-harness-coding/zh/" | relative_url }}) 放在一起看，差别会比较清楚。Coding 的环境主要是文本：读文件、改文件、跑测试，反馈大多能自动验证。CUA 面对的是一个异步渲染的图形环境，<b><span class="notion-highlight notion-highlight--orange_bg">动作发出去以后，下一帧截图未必反映这个动作的结果</span></b>：窗口可能还在加载，弹窗可能挡住了控件，也可能点到的是上一个状态里的按钮。和 [人格bot Harness]({{ "/blog/agent-harness-persona-bot/zh/" | relative_url }}) 相比，CUA 几乎不关心语气，但每一步都可能留下真实副作用，删文件、发消息、改设置都不一定能撤回。

所以 CUA 的 Harness 背着两类要求：一是让模型「看得准、点得准」，二是让系统知道「这一步到底改变了什么」。前者是感知和定位问题，后者是状态核验问题。早期工作大多在前者上用力，2025–2026 年的新工作明显转向后者，以及「是不是一定要用鼠标」这个更基础的问题。

先看评测环境本身。<b>OSWorld（Xie et al., 2024）</b> 把任务做成「配置文件 + 真实虚拟机 + 执行式评估脚本」的形式：每个任务都有初始状态设置，结束后由脚本去检查文件、应用状态或网页，而不是让模型自己报告完成。论文发布时，人类可完成 72.36% 的任务，最好的模型只有 12.24%，主要卡在 GUI 定位和操作知识上。[论文 v2](https://arxiv.org/abs/2404.07972v2)

{% include blog-figure.html file="cua-osworld-fig2.png" caption="Xie et al., OSWorld, Figure 2" source="https://arxiv.org/pdf/2404.07972v2#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Xie et al., 2024, Fig. 2</i>](https://arxiv.org/pdf/2404.07972v2#page=4)<i>：OSWorld 的环境基础设施。左侧是任务配置（红色为初始化，橙色为结束后处理，黄色为取回文件，绿色为评估函数），中间的 Coordinator 负责把观察和动作在 Agent 与虚拟机之间转发，底部的 Reward 来自执行评估脚本。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

这张图里值得留意的是「评估」被放在 Harness 之外，由环境侧的脚本完成。后面讨论 Harness 自演化时，这个边界会变得很重要：评估器一旦能被改动，分数就不再可信。

## 2. 目前的四条实现路线

从 2024 年的「大模型 + 截图 + 手工流程」，到 2026 年的多通道执行和 Harness 自动演化，CUA 的重心大致经历了四次移动。先把它们分开，会比较容易读后面的论文。

### 2.1 组合式框架：把规划和定位交给不同的模型

<b>Agent S2（Agashe et al., 2025）</b> 是这一路线的代表。它把认知职责拆给不同模型：Manager 负责高层子目标，Worker 负责逐步执行，具体「点哪里」交给 Mixture-of-Grounding，按需调用视觉定位、文本定位和结构定位等专家。规划上采用 Proactive Hierarchical Planning，每完成一个子目标就根据新观察重新评估计划，而不是等失败了再改。[论文 v1](https://arxiv.org/abs/2504.00906v1)

{% include blog-figure.html file="cua-agents2-fig2.png" caption="Agashe et al., Agent S2, Figure 2" source="https://arxiv.org/pdf/2504.00906v1#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Agashe et al., 2025, Fig. 2</i>](https://arxiv.org/pdf/2504.00906v1#page=4)<i>：Agent S2 框架。上层 Manager 每隔几步产出子目标 g，中层 Worker 逐步执行，下层 Mixture of Grounding 在每一步把意图路由到不同的定位专家（G₁–G₃），最后得到动作 a。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

论文报告 OSWorld 15 步与 50 步评测下分别为 27.0% 和 34.5%，WindowsAgentArena 29.8%，AndroidWorld 54.3%。括号里的相对提升（如 ↑18.9%）是相对当时最强基线的相对涨幅，不是百分点。

对 Harness 来说，Agent S2 说明了一件事：在通用模型定位能力不足时，把「想做什么」和「点哪里」拆开，比让一个模型同时承担两件事更稳。代价是系统里出现了多个模型和多次调用，失败时要先判断是规划错了还是定位错了。

### 2.2 原生 GUI 模型：把 Harness 压进权重

另一条路是让模型自己学会看截图、出动作。<b>UI-TARS（Qin et al., 2025）</b> 只用截图作为输入，输出统一的键鼠动作，把感知、定位、推理和记忆都放进一个端到端模型里训练，并用在线 bootstrapping 持续收集轨迹。论文报告 OSWorld 50 步 24.6、15 步 22.7，AndroidWorld 46.6。[论文 v1](https://arxiv.org/abs/2501.12326v1)

这里容易混淆一个层次：原生模型并不意味着没有 Harness。动作空间怎么定义、保留几张历史截图、多少步强制终止、评估脚本怎么写，仍然是 Harness 的一部分；只是原本写在 prompt 和流程里的「怎么操作 GUI」，被转移到了训练数据里。这类工作改的是策略本身，而接下来几条路线改的是策略周围的程序。

### 2.3 多通道执行：鼠标之外，还有代码和可访问性树

2025 年下半年开始，一个越来越清晰的判断是：人用鼠标操作电脑，是因为人只能这样操作；模型不必受这个限制。很多 GUI 任务里，一串点击可以被一行 Python 代替。

<b>CoAct-1（Song et al., 2025）</b> 用一个 Orchestrator 把子任务动态分派给两个执行者：GUI Operator 负责视觉操作，Programmer 负责写并执行 Python 或 Bash 脚本。文件管理、数据处理这类任务直接走代码，必须看界面的部分再走 GUI。[论文 v3](https://arxiv.org/abs/2508.03923v3)

{% include blog-figure.html file="cua-coact1-fig2.png" caption="Song et al., CoAct-1, Figure 2" source="https://arxiv.org/pdf/2508.03923v3#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Song et al., 2025, Fig. 2</i>](https://arxiv.org/pdf/2508.03923v3#page=4)<i>：CoAct-1 的工作流。用户要求解压插件并在 Chrome 中加载；Orchestrator 第一轮把解压交给左侧 Programmer（一段 shell 脚本即可），第二轮把「在扩展页加载」交给右侧 GUI Operator，中间只传递摘要与截图。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

论文在 OSWorld 上报告 60.76% 的成功率（150 步上限），平均 10.15 步完成任务；WindowsAgentArena 为 52.50%。提升主要集中在 Calc、VS Code 和多应用任务，这正好是代码最有优势的地方。需要注意，150 步上限和前面 Agent S2 的 15 / 50 步不是同一个预算口径，不能直接横比。

<b>UFO2（Zhang et al., 2025）</b> 从操作系统侧走得更深：HostAgent 负责分解和协调，每个应用由一个 AppAgent 负责，AppAgent 可以调用该应用的原生 API；控件检测把 Windows UI Automation 和视觉解析融合起来；还提供一个画中画虚拟桌面，让 Agent 运行时不抢占用户的屏幕。[论文 v2](https://arxiv.org/abs/2504.14603v2)

2026 年的 <b>Hybrid Computer Use（HCU；Wang et al., 2026）</b> 把这条线整理成了一个统一接口。它把三条通道同时交给一个通用 Agent：程序通道（代码、命令行、文件）、语义通道（可访问性树 AX）、视觉通道（截图与键鼠），并让模型自己选择和组合。[论文 v1](https://arxiv.org/abs/2610.41432v1)

{% include blog-figure.html file="cua-hcu-fig2.png" caption="Wang et al., Hybrid Computer Use, Figure 2" source="https://arxiv.org/pdf/2610.41432v1#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Wang et al., 2026, Fig. 2</i>](https://arxiv.org/pdf/2610.41432v1#page=4)<i>：HCU 总览。上半部分是三条通道共享同一台电脑的状态，中间的 Action guards 在执行前用实时 AX 目标和屏幕布局重新核对；下半部分是 AX 通道的设计：模型只看到裁剪后的紧凑视图（r12、r13 是引用编号），一次调用可以批量执行多个动作并等待，返回的是动作效果和 AX diff。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

HCU 最值得看的是两个 Harness 细节。第一，<b>跨通道的过期状态保护</b>：三条通道作用于同一个桌面，代码通道改了文件，GUI 那边持有的截图就可能已经过期；所以每次输入前，action guard 都会拿实时状态重新核对目标。第二，<b>动作后直接返回 diff</b>：模型不需要再截一张图去猜刚才发生了什么，Harness 直接告诉它哪个控件消失了、哪个出现了。这两点都是在回答第 1 节提到的「这一步到底改变了什么」。

论文在 OSWorld 2.0 上报告：搭配 GPT-6 Astra 时 Partial 分数为 72.37%，比开源接口 CUA Driver 高 3.55 个点；搭配 Claude Opus 5 时，相对该模型官方榜单结果 Partial 提高 3.75 点、Binary 提高 3.76 点，Binary 达到 35.19%，成本低 20%。另一个容易被忽略的数字是：配套的 HCU skill 把 AX 和 GUI 调用中因参数格式错误被拒的比例从 17.37% 降到 1.36%。<span class="notion-highlight notion-highlight--yellow_bg">接口设计得再好，模型不会用也等于没有；说明书本身也是 Harness 的一部分。</span>

读这组结果时要保留两个区别。一是 Partial 和 Binary 是两个指标，前者给部分完成计分，数值高很多，不能和别的论文的成功率混在一起。二是 HCU 的比较对象是「同一模型在不同接口下」，回答的是接口的贡献，而不是模型的贡献。

还有一条相关的训练路线：<b>ToolCUA（Hu et al., 2026）</b> 不在 Harness 里写规则决定何时用工具，而是把「GUI 还是 Tool」的路径选择学进模型，用合成的交错轨迹、单轮 RL 和带路径效率奖励的在线 RL 训练。在 OSWorld-MCP 上报告 46.85%，比 GUI-only 设置高 3.9%。[论文 v2](https://arxiv.org/abs/2605.12481v2) 它和 HCU 正好构成一组对照：一个把通道选择交给推理时的接口与 skill，一个交给训练。

### 2.4 Harness 自演化，以及用演化后的 Harness 造数据

[Coding RSI Harness 从失败修复到下一轮更会改进]({{ "/blog/agent-harness-coding-rsi/zh/" | relative_url }}) 里讨论过 Self-Harness、Meta-Harness 这类自动改进 Harness 的方法。2026 年，这条线进入了 GUI 领域，而 GUI 的特殊性让它多出了几个难点。

<b>GUI-HARVEST（Yang et al., 2026）</b> 在冻结模型权重的前提下自动优化 GUI Harness。论文把 GUI 相对于非 GUI 场景的难点归为三点：模型声称成功，但屏幕显示的状态可能并非如此（点了「保存」，对话框却还开着）；同一任务重复执行结果不稳定；单个任务上的发现未必能变成通用修改。[论文 v1](https://arxiv.org/abs/2610.00948v1)

对应的设计是：Evidence Analyst 把模型输出和实际执行的动作，与动作前后的截图对齐；同一任务的多次执行作为一个联合证据单元，对比成功和失败的分叉点；Cross-task Clusterer 把多任务的发现聚成反复出现的失败模式；Harness Engineer 把模式映射成有边界的源码修改，并在评估前写下预期的行为效果；Validator 同时检查分数和这些行为预测是否兑现。

{% include blog-figure.html file="computer-use-diagram-1-zh.svg" caption="原文流程图" %}

<i>图｜本文根据 GUI-HARVEST 方法描述整理的示意图，不是论文原图。论文原图未采用 CC 许可，这里改用自绘流程。</i>[<i>来源</i>](https://arxiv.org/abs/2610.00948v1)

实验口径要读仔细。OSWorld-Verified 排除 8 个 Google Drive 任务后剩 361 题，按领域分层随机切成 Search 80、Validation 80、sealed Test 201；只有 Search 轨迹提供优化证据，Validation 只暴露汇总分数，Test 在优化结束后才评估。统一 15 步、K=3 的设置下，六个冻结模型的 Test 分数都有提升，Qwen3-VL-32B-Instruct 的 Test 达到 53.18%（+10.16 点），Full 达到 50.94%（+12.33 点）。Full 包含了 Search 题目，所以真正干净的是 Test 那个数。不经再优化直接迁移到 WindowsAgentArena，GPT-5 在 50 步下提高 13.87 点。

另一个很有说服力的数字是执行方差：基线运行中，11.8–20.4% 的任务在三次执行里同时出现零分和正分。这说明在 GUI 里，<b>单条失败轨迹不能代表 Agent 在这个任务上的行为</b>，诊断必须基于重复执行。

<b>Mage-VL-Cowork（Zhang et al., 2026）</b> 把演化后的 Harness 用在另一个地方：造训练数据。它不直接蒸馏默认的 teacher，而是先演化 teacher 的 Harness，再用它收集高质量的混合轨迹，训练一个 4B 的学生模型。论文把 teacher 写成 A\_T = (M\_T, H)，其中 H = (F, T, P, E)，分别对应执行循环与上下文处理、工具接口、系统提示和终端里预装的工具库。[论文 v1](https://arxiv.org/abs/2610.40747v1)

{% include blog-figure.html file="cua-mage-fig3.png" caption="Zhang et al., Mage-VL-Cowork, Figure 3" source="https://arxiv.org/pdf/2610.40747v1#page=7" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Zhang et al., 2026, Fig. 3</i>](https://arxiv.org/pdf/2610.40747v1#page=7)<i>：teacher Harness 的演化过程。左上为任务成功率，左下为平均执行长度，实线是被选中的配置，虚线是被放弃的备选；右侧表格说明每一代改了什么：α→β 加入终端通道，β→γ 修改执行循环和上下文处理，γ→δ 换 teacher 模型，δ→ε 改提示词。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

这张图最直观的一点是，加入终端通道（α→β）一步就把成功率从 75.6% 拉到 92.0%，执行长度从 32.19 降到 25.00，而后面的几次修改都只是小幅调整。还要注意 γ₂ 这个被放弃的分支：成功率掉到 89.0%，执行长度涨到 55.05，说明并不是每次「改 scaffold」都是改进。这里的成功率是在论文自建的开发集上、由 LLM 按 rubric 判定的，不是 OSWorld 分数。

学生模型的结果：OSWorld-Verified 50 步设置下，GUI SFT 后 45.56%，Hybrid SFT 后 55.84%，RL 后 66.0%，平均模型调用次数从 25.36 降到 18.77。论文还提到一个反直觉的对比：GUI + 代码的 teacher 比额外加了 AX 的版本成功率更高、步数更少，蒸馏到 4B 学生后差距扩大到 12.5 个百分点。这和 HCU「三通道都给」的结论并不冲突：<b>对 frontier 模型有用的通道，未必适合作为小模型的监督信号</b>，多一种选择也就多一种需要学会的路由。

| 路线 | 核心机制 | 优势 | 主要瓶颈与失效模式 |
| --- | --- | --- | --- |
| 组合式框架（Agent S2） | 规划与定位分离，多个专家模型 | 定位精度高，模块可替换 | 调用多、延迟高；失败归因需要区分是规划还是定位出错 |
| 原生 GUI 模型（UI-TARS） | 截图到动作端到端训练 | 推理链路短，部署简单 | 需要大量轨迹数据；Harness 的作用转移到数据和动作空间设计 |
| 多通道执行（CoAct-1 / UFO2 / HCU / ToolCUA） | 代码、AX、GUI 并存，由编排器、接口或模型选择通道 | 步数少、成本低，结构化操作更可靠 | 跨通道状态容易过期；模型可能选错通道；代码通道带来权限风险 |
| Harness 自演化（GUI-HARVEST / Mage） | 基于重复执行和视觉证据修改 Harness，或用演化后的 Harness 造数据 | 不改权重也能提升，可迁移到新基准 | 执行方差大、评估成本高；选择集被反复使用后不再是干净的 held-out |

## 3. Runtime 的四层解剖

把这些系统拆开看，CUA 的运行态 Harness 大致落在四层：

| 分层 | 核心职责与机制 | 代表方案与留痕关键点 |
| --- | --- | --- |
| 观察组装与上下文 | 决定每步送进模型的是截图、AX 树还是两者；保留几张历史截图、旧截图是否压成文字；维护显式任务状态 | OSWorld 观察设置、GMA 的上下文保留与状态追踪消融、HCU 紧凑 AX 视图；留存每步实际送入模型的完整观察 |
| 定位与动作空间 | 把意图映射成坐标、控件引用或 API 调用；统一跨平台动作空间 | Agent S2 Mixture-of-Grounding、UI-TARS 统一动作空间、HCU 引用式 AX 动作；留存动作原文与解析结果 |
| 通道编排与执行 | 在代码、AX、GUI 之间路由；批量执行与等待；防止过期状态动作 | CoAct-1 Orchestrator、UFO2 AppAgent 与原生 API、HCU action guards；留存每次调用的通道、目标与返回 diff |
| 核验、恢复与终止 | 用动作前后状态核对效果；失败后的重试和回退；判断何时停止 | GUI-HARVEST 前后截图对齐、Desktop-Delta Bench 的状态转移诊断、OSWorld 执行式评估；留存前后截图与终止理由 |

其中第一层最容易被低估。<b>GMA（Zhu et al., 2026）</b> 是一个移动端基准，但它专门在同一环境、同一模型下做了 Harness 消融，正好可以拿来看「上下文怎么组装」到底影响多大。[论文 v1](https://arxiv.org/abs/2608.27477v1)

{% include blog-figure.html file="cua-gma-fig4.png" caption="Zhu et al., G-MA, Figure 4" source="https://arxiv.org/pdf/2608.27477v1#page=12" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Zhu et al., 2026, Fig. 4</i>](https://arxiv.org/pdf/2608.27477v1#page=12)<i>：保留不同数量历史截图（横轴 1–16）时，有无显式状态追踪的表现。蓝线为开启状态追踪，橙线为关闭；实线为 Average 分数，虚线为 Success 率。原图未改动，</i>[<i>CC BY 4.0</i>](https://creativecommons.org/licenses/by/4.0/)<i>。</i>

以 Qwen3.7-Plus 为例：只保留 1 张截图时，开启显式状态追踪（维护任务要求、子目标进度和执行状态）让 Success 从 43.33 升到 53.67，Average 从 57.20 升到 67.85；保留 8 张截图时，Average 几乎不变（67.10 到 66.95）。也就是说，<b>状态追踪和多保留截图在一定程度上可以互相替代</b>。另外两个结果也值得记下：截图从 8 张加到 16 张，整体分数不再提升；在 2 张截图设置下，把被丢弃的旧截图换成文字 caption，realistic 任务的 Average 从 11.00 升到 34.60。论文还观察到同一套状态追踪设计在不同模型上的效果不一样，说明 Harness 机制不一定能在模型之间平移。

<details markdown="1">
<summary>工程补充：执行方差与评估成本</summary>

GUI 环境的方差来源比 Coding 多：渲染时序、网络加载、窗口焦点、弹窗时机都会让同一任务的两次运行走向不同分支。GUI-HARVEST 用 K=3 次重复执行来估计一个任务上的表现，这直接把评估成本乘以 3。

比较两个 Harness 时，建议固定虚拟机快照、步数上限、截图分辨率和模型解码设置，并记录每次运行的完整动作日志与前后截图。只比较最终成功率，很难知道提升来自定位、通道选择还是终止判定。

代码通道需要单独的权限边界：可写目录、可执行命令、网络访问都应由外部执行层控制。Mage 论文也特别注明，实际部署终端执行需要明确授权和沙箱隔离。

</details>

## 4. 评测体系：从「最终成功」到「每一步看懂了没有」

| Benchmark / 方法 | 时间 | 评测哲学 | 关键规模与发现 |
| --- | --- | --- | --- |
| [OSWorld](https://arxiv.org/abs/2404.07972v2)（Xie et al.） | 2024-04 | 真实虚拟机 + 执行式评估脚本，评估放在 Harness 之外 | 369 个任务；发布时人类 72.36%、最佳模型 12.24% |
| OSWorld-Verified | 2025– | OSWorld 的修订版，被 2026 年多数工作采用 | GUI-HARVEST 排除 Google Drive 任务后用 361 题 |
| [OSWorld-MCP](https://arxiv.org/abs/2605.12481v2) | 2026 | 在 GUI 任务里加入 MCP 工具，考察 GUI 与工具的路径选择 | ToolCUA 报告 46.85% |
| [GMA](https://arxiv.org/abs/2608.27477v1)（Zhu et al.） | 2026-08 | 自建 7 个开源应用、4 个难度档，并在统一环境下做 Harness 消融 | 300 个任务；难度越高，各模型下降越明显 |
| [Desktop-Delta Bench](https://arxiv.org/abs/2607.26041v2)（Pillai et al.） | 2026-07 | 离线、步级诊断：模型能否看懂一个动作造成的状态转移 | 2,013 个人工核验实例；三帧排序最佳精确匹配仅约 65%；点击识别 F1 0.96，拖拽 0.76 |

这一组基准能连起来读。OSWorld 回答「最后做成了没有」；Desktop-Delta Bench 补的是最终成功和单帧定位之间缺失的那一层：模型能不能判断「刚才这个动作到底造成了什么变化」。它把下一帧可能延迟、被遮挡或无关的情况都纳入了测试，而这正是 HCU 用 AX diff、GUI-HARVEST 用前后截图对齐想要在 Harness 层面解决的问题。论文还发现，给出任务上下文后，模型识别干扰帧的能力提高 6.9 个点，但正常样本的精确匹配反而下降 2.2 个点，且模型有照抄给定 A-B-C 顺序的倾向。

## 5. 几个尚未解决的问题

### 状态核验应该由模型做，还是由 Harness 做

HCU 的 AX diff 让 Harness 直接告诉模型发生了什么；GUI-HARVEST 用前后截图让优化器离线判断；Desktop-Delta Bench 则在测模型自己能不能看懂。三者其实对应三种分工。AX 信息并不总是完整（HCU 附录里就有 AX 树没反映 GIMP 中更新值、需要靠截图确认的例子），所以短期内大概率是两者并用，但哪一方说了算，需要在 Harness 里写清楚。

### 多通道带来效率，也带来权限

代码通道让很多任务从几十步缩到几步，但一行 shell 命令能做到的破坏，也远大于一次误点击。<b>Securing Computer-Use Agents（Chen et al., 2026）</b> 从架构和生命周期两个视角梳理了这个问题，强调失败在哪里被看到，和导致失败的条件在哪里被引入，往往不是同一个地方。[论文 v1](https://arxiv.org/abs/2605.07110v1) 通道越多，越需要把「谁能做什么」放在模型之外管理。

### 执行方差让「改进」更难被证明

同一任务三次运行就有一到两成会出现零分和正分并存，单次评估得到的几个百分点提升，很可能落在噪声里。重复执行、固定快照和分开报告 Search / Validation / Test，是让 Harness 改进可信的最低要求，但也让一次实验的成本成倍增加。

### 选择集会慢慢失去 held-out 的身份

GUI-HARVEST 的 Validation 集虽然不向优化器暴露轨迹，但汇总分数每轮都参与晋级判断。这和 Coding RSI 里讨论 Self-Harness 时的问题一样：反复查询的集合，长期看已经参与了优化。论文另外保留 sealed Test 是正确的做法，读结果时应以 Test 为准。

## 6. 和其他 Harness 放在一起看

| 维度 | Coding | 人格 Bot | Computer-Use |
| --- | --- | --- | --- |
| 环境 | 文本文件与终端 | 对话本身 | 异步渲染的图形界面 + 文件系统 |
| 主要反馈 | 编译、测试，快且可自动化 | 用户反应与评委打分，慢且主观 | 执行式评估脚本，但每步状态难以确认 |
| 最常见的失效 | 改错位置、测试被投机 | 出戏、被用户语气带偏 | 点错或点到过期状态、误判动作已生效、过早终止 |
| Harness 的重心 | 上下文、工具与验证 | 人格规格、记忆与漂移监控 | 观察组装、通道选择、状态核验 |

沿着这张表看，CUA 处在一个有意思的位置：它的最终评估和 Coding 一样可以自动化，但过程中的每一步都不像测试那样会明确告诉你对错。这也是为什么 2026 年的工作几乎都在补「每步状态」这一层：AX diff、前后截图对齐、显式状态追踪、状态转移基准。它们在做同一件事，就是让 Harness 而不只是模型，知道这一步到底发生了什么。

<details markdown="1">
<summary>参考文献与口径备注</summary>

- Xie et al.，<b>OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments</b>，2024。采用 v2；72.36% / 12.24% 为论文发布时的人类与最佳模型结果，后续 OSWorld-Verified 的分数不能与之直接比较。[论文](https://arxiv.org/abs/2404.07972v2)
- Agashe et al.，<b>Agent S2: A Compositional Generalist-Specialist Framework for Computer Use Agents</b>，2025。采用 v1；括号中的 ↑ 为相对提升，不是百分点。[论文](https://arxiv.org/abs/2504.00906v1)
- Qin et al.，<b>UI-TARS: Pioneering Automated GUI Interaction with Native Agents</b>，2025。采用 v1；OSWorld 分数分 15 步与 50 步两个设置。[论文](https://arxiv.org/abs/2501.12326v1)
- Song et al.，<b>CoAct-1: Computer-using Multi-Agent System with Coding Actions</b>，2025。采用 v3；60.76% 为 150 步上限下的结果。[论文](https://arxiv.org/abs/2508.03923v3)
- Zhang et al.，<b>UFO2: The Desktop AgentOS</b>，2025。采用 v2；面向 Windows，评测覆盖 20 余个真实应用。[论文](https://arxiv.org/abs/2504.14603v2)
- Wang et al.，<b>Hybrid Computer Use: A Unified Programmatic, Semantic, and Visual Interface for General Agents</b>，2026。采用 v1；Partial 与 Binary 是两个不同指标，比较对象为同一模型在不同接口下的表现。[论文](https://arxiv.org/abs/2610.41432v1)
- Hu et al.，<b>ToolCUA: Towards Optimal GUI-Tool Path Orchestration for Computer Use Agents</b>，2026。采用 v2；评测基准为 OSWorld-MCP，不是 OSWorld-Verified。[论文](https://arxiv.org/abs/2605.12481v2)
- Yang et al.，<b>GUI-HARVEST: Self-Improving GUI Agents through Evidence-Driven Harness Evolution</b>，2026。采用 v1；Search 80 / Validation 80 / sealed Test 201，Full 包含 Search 题目；Validation 分数参与晋级。原图未采用 CC 许可，本文改用自绘流程图。[论文](https://arxiv.org/abs/2610.00948v1)
- Zhang et al.，<b>Mage-VL-Cowork: A Full Training Recipe to Learn Hybrid Computer Use From Evolved Harnesses</b>，2026。采用 v1；teacher 成功率为自建开发集上 LLM rubric 判定，学生 66.0% 为 OSWorld-Verified 50 步结果。[论文](https://arxiv.org/abs/2610.40747v1)
- Zhu et al.，<b>Benchmarking General Mobile Assistants in Challenging Real-World Scenarios (GMA)</b>，2026。采用 v1；文中消融数字均为 Qwen3.7-Plus 单模型结果。[论文](https://arxiv.org/abs/2608.27477v1)
- Pillai et al.，<b>Desktop-Delta Bench: Do Computer-Use Models Understand Desktop GUI Transitions?</b>，2026。采用 v2；离线步级诊断，不测端到端成功率。[论文](https://arxiv.org/abs/2607.26041v2)
- Chen et al.，<b>Securing Computer-Use Agents: A Unified Architecture-Lifecycle Framework for Deployment-Grounded Reliability</b>，2026。采用 v1；综述性框架，不报告新实验。[论文](https://arxiv.org/abs/2605.07110v1)

</details>
