---
layout: "research-note"
title: "人格bot Harness"
permalink: "/blog/agent-harness-persona-bot/zh/"
blog_part: 7
blog_lang: "zh-CN"
english_url: "/blog/agent-harness-persona-bot/"
original_created: "2026-11-29"
english_published: "2026-12-07"
---

* 目录
{:toc}

[Persona Bot Harness (English)]({{ "/blog/agent-harness-persona-bot/" | relative_url }})

## 1. 人格 Bot Harness 的基本框架

人格 Bot（Persona / Role-Playing / Companion Agent）要解决的，是如何让大语言模型在持续互动中稳定呈现特定的人格特质、角色背景或沟通风格，同时不丢失基本的语义理解、任务能力和安全边界。它的输入通常包含三部分：人格规格（特质设定、角色档案、世界观与行为准则）、用户侧画像或历史上下文，以及当前对话流；输出则是在多轮乃至跨会话场景下保持一致、自然且贴合关系的回复。通用链路可以概括为：

<b>人格规格建模 → 记忆与上下文组装 → 风格与行为注入 → 多轮生成与状态控制 → 漂移监测与护栏 → 体验与效度评测</b>

按照 <b>From Persona to Personalization（Chen et al., 2024）</b>的划分，现有系统里的人格大致分成三类：<b>群体画像（Demographic Persona）</b>，依赖职业、性格维度或社会群体特征；<b>具名角色（Character Persona）</b>，复现历史人物、虚构角色或公众人物的语言和经历；<b>个性化画像（Individualized Persona）</b>，在长期交互中持续学习特定用户的偏好，逐步演化为专属助手或数字分身。三类目标不同，但落到工程上都要面对同一套运行框架。

{% include blog-figure.html file="rpla-fig1-persona-types.png" caption="Chen et al., From Persona to Personalization, Figure 1" source="https://arxiv.org/abs/2404.18231" license="CC BY-SA 4.0" license_url="https://creativecommons.org/licenses/by-sa/4.0/" %}

[<i>Chen et al., 2024, Fig. 1</i>](https://arxiv.org/abs/2404.18231)<i>：Role-Playing Language Agents 的三类人格形态，从群体特征、具名角色延伸到随交互演化的个性化画像。</i>

对比 Coding 或 EDA 这类任务型 Agent，人格 Bot Harness 的特殊之处在于它同时背着两类容易打架的要求：一方面要<b><span class="notion-highlight notion-highlight--orange_bg">把人格特征做稳、做出区分度</span></b>，另一方面又<b><span class="notion-highlight notion-highlight--orange_bg">不能把模型变成只会套模板的戏精，或者在多轮里被用户语气带跑偏</span></b>。

在人机交互研究中，还有一个很容易混在一起的变量拆分：用户对某个机器人的好感，究竟来自「风格本身更讨喜」「性格与自己更匹配」，还是「对方一直在顺着自己说话」？<b>Bytes of a Feather（Eder et al., 2025）</b>专门把「表达风格（怎么说）」和「观点立场（站哪边）」拆开操弄。如果一个机器人语气热情且总是赞同用户，另一个语气克制又频频反驳，用户偏向前者时，实验根本分不清起作用的是热情语气还是被认同感。

[查看原图](https://arxiv.org/pdf/2511.10544#page=5) · Eder et al., Bytes of a Feather, Figure 2

[<i>Eder et al., 2025, Fig. 2</i>](https://arxiv.org/pdf/2511.10544#page=5)<i>：左侧为参与者前测，中间将风格与立场两类操弄解耦，右侧为后测评估。</i>

有意思的是，[Eder et al.（§5.1–5.2）](https://arxiv.org/html/2511.10544v3#S5.SS1) 还观测到一个反直觉结果：参与者对立场相近的机器人信任度和满意度更高，但低外向性用户对克制型机器人的评价反而偏低。作者推测，偏内向的人在对话里可能更愿意由对方主动引导。这提示「性格越像越好」并不总是成立，不同用户的互动习惯会直接改变对同一风格的评价。

## 2. 目前的四条实现路线

从 2022 年的受控脚本与角色提示词，到 2024–2026 年的动态 LoRA、激活空间引导与长期记忆引擎，人格 Bot 的实现重心已经从「把人设写进 Prompt」逐步迁移到参数层、表示层和运行态 Harness。整体上可以分为四条主线。

### 2.1 Prompt 工程、角色卡与受控脚本

最早、也是成本最低的做法，是通过固定脚本或结构化 Prompt 直接塑造回复风格。这条路线的长处是迭代快、无需训练，短板在于模型经常在调整语气的同时，顺手改掉回复长度、正面情绪比例甚至事实立场。

在受控脚本阶段，<b>Völkel et al.（2022）</b>把克制、中性、活跃三套对话并排编写，直观呈现同一语境下的语气、表情和版面差异。结果很能说明风格设计的难点：活跃版比较容易辨识，真正挤在一起的是中性和克制。

[查看原图](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=5) · Völkel et al., User Perceptions of Extraversion, Figure 1

[<i>Völkel et al., 2022, Fig. 1</i>](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=5)<i>：从左到右依次为克制、中性、活跃三种风格脚本，并排对比措辞、情绪承接与界面元素变化。</i>

[查看原图](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=8) · Völkel et al., User Perceptions of Extraversion, Figure 3

[<i>Völkel et al., 2022, Fig. 3</i>](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=8)<i>：左图为感知外向性评分，右图为再次互动意愿。</i>

[原文 §5.2](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=7) 给出的感知外向性均值（满分 5 分）为：活跃 4.01、中性 3.41、克制 3.32，中性与克制仅差 0.09 分。<span class="notion-highlight notion-highlight--yellow_bg">风格分级时，最难拉开的往往不是两端，而是中性基线与偏克制档之间的边界。</span>此外，虽然多数参与者把活跃版排在首位，但与克制版对话时输入的字数却高于中性版（[§7.2.1](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=13)），说明感知特质、互动意愿与实际输入投入并不总是同向变化。

进入 LLM 自由生成阶段后，<b>Castiello et al.（2026）</b>在实验 2 中用对称结构的 Persona Prompt 构造高、低外向性条件。合并全部样本时，两版亲近感没有显著差异（p=.157）；按参与者外向性展开后，参与者越外向，活跃版相对克制版的亲近感越高（ρ=.21，p=.035），且主要由活跃版驱动。更值得留意的副作用是情感极性漂移：活跃版输出正面表达的比例大幅高于克制版（d=1.61）。

{% include blog-figure.html file="01-castiello-result.png" caption="Castiello et al., Figure 3A (panel excerpt)" source="https://www.nature.com/articles/s44271-026-00433-8#Fig3" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Castiello et al., 2026, Fig. 3A</i>](https://www.nature.com/articles/s44271-026-00433-8.pdf#page=6)<i>：横轴为参与者外向性，纵轴为亲近感，两条曲线对应高、低外向性 Persona 条件。</i>

为了让 Prompt 控制更干净，后续工作普遍转向结构化拆分。Castiello 的补充材料采用对称写法，先界定特质强度，再并排列出行为准则与对话示例，避免某一档写法更细、信息量更大。

[查看原图](https://static-content.springer.com/esm/art%3A10.1038%2Fs44271-026-00433-8/MediaObjects/44271_2026_433_MOESM2_ESM.pdf#page=5) · Castiello et al., Supplement, Experiment 2

[<i>Castiello et al., 2026, 补充材料 Experiment 2</i>](https://static-content.springer.com/esm/art%3A10.1038%2Fs44271-026-00433-8/MediaObjects/44271_2026_433_MOESM2_ESM.pdf#page=5)<i>：对称式 Persona 生成指令节选。</i>

<b>Zou et al.（2024）</b>则进一步把角色、特质、程度与任务拆成独立槽位，让业务规则和语言风格解耦。

{% include blog-figure.html file="image.png" caption="Zou et al., Appendix Table 7 (excerpt)" source="https://arxiv.org/pdf/2412.00207v2#page=15" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

[<i>Zou et al., 2024, 附录 Table 7</i>](https://arxiv.org/pdf/2412.00207v2#page=15)<i>：将角色、特质、强度与任务解耦的变量槽位模板（原表以高宜人性为例）。</i>

在需要严格防止语气干扰事实的场景里，工程上还会采用<b>两阶段生成</b>（先由基座模型确定回复要点与立场，再用风格卡改写措辞）。代价是增加一次调用延迟，且第二阶段仍可能意外改坏语义，需要结合交互预算权衡。

### 2.2 参数微调与表示层引导：从角色模型到 Persona Vectors

单纯依赖系统提示词，在长对话或强诱导输入下很容易「出戏」（Out-of-Character）或退回默认的助手腔。围绕如何把人格更稳地写进模型内部，研究走出了参数微调与激活引导两条路径。

在微调侧，早期代表 <b>Character-LLM（Shao et al., 2023）</b>将角色经历改写成情景对话数据，为贝多芬、克娄巴特拉等历史人物分别训练独立模型，角色还原度高，但「一角色一模型」难以扩展。<b>Neeko（Yu et al., 2024）</b>改用动态 LoRA 与门控路由，把不同角色的风格隔离在非重叠的 LoRA 模块里，推理时按输入动态激活对应模块，既避免了多角色互相污染，也支持新角色的增量扩展与融合；在已训练角色上，其门控网络达到 100% 路由准确率。

[查看原图](https://arxiv.org/abs/2402.13717) · Yu et al., Neeko, Figure 1

[<i>Yu et al., 2024, Fig. 1</i>](https://arxiv.org/abs/2402.13717)<i>：Neeko 的三阶段动态 LoRA 框架，依次完成预调优、门控多角色切换与增量角色扩展。</i>

到了 2025 年，数据构造的深度进一步提升。<b>CoSER（Wang et al., 2025）</b>从 771 部经典著作中抽取 17,966 个角色，不只收录台词，还补齐了场景设定、角色经历与内心独白，并配合多角色协同仿真训练；其 70B 模型在多项角色评测上追平甚至超过 GPT-4o，在 InCharacter 和 LifeChoice 上分别拿到 75.80% 与 93.47% 的准确率。

另一条更轻量的路线直接作用于模型内部的激活空间。Anthropic 提出的 <b>Persona Vectors（Chen et al., 2025）</b>给出了一套自动化管线：只需输入人格特质名称及自然语言描述，就能在激活空间里提取对应的线性方向向量，覆盖正向特质（如乐观、幽默）和风险特质（如迎合 sycophancy、幻觉倾向、恶意行为）。

[查看原图](https://arxiv.org/abs/2507.21509) · Chen et al., Persona Vectors, Figure 1

[<i>Chen et al., 2025, Fig. 1</i>](https://arxiv.org/abs/2507.21509)<i>：Persona Vectors 自动提取流程及其四类应用：部署期投影监测、推理期激活干预、微调期预防性引导，以及训练数据风险筛查。</i>

对 Harness 来说，这种表示层方法的价值在于把人格漂移变成了可直接计算的投影值。论文发现，最后一个提示 token 的激活在 Persona Vector 上的投影，与后续回复的特质表现高度相关，这意味着系统<b>在文本真正生成前就能预警人格偏移</b>。同时，同一个向量既能在推理时加减系数调节特质强度，也能在微调前筛选容易把模型带偏的训练数据。

### 2.3 长期记忆与动态画像：让角色跨会话保持一致

如果人格 Bot 不只聊几分钟，而是作为长期陪伴、个人助理或持续演化的虚拟角色存在，上下文窗口很快就装不下全部历史。真正决定「熟不熟、记不记得我、性格稳不稳」的，是外部记忆系统。

<b>Generative Agents（Park et al., 2023）</b>奠定了角色智能体记忆的经典骨架：系统把经历记入记忆流（Memory Stream），检索时综合<b>近因性、重要性与相关性</b>三项打分，再周期性地把零散记忆提炼成高层反思（Reflection），反哺后续规划与对话。

面向陪伴型对话机器人，<b>MemoryBank（Zhong et al., 2024）</b>在此基础上引入了两条更贴近人际互动的机制：一是借鉴艾宾浩斯遗忘曲线，让记忆强度随时间衰减、被反复唤起时增强；二是持续维护「用户画像」，从每日对话中抽取性格与偏好洞察，再汇总为全局用户画像，让机器人随时间推移逐步贴合用户特点。

[查看原图](https://arxiv.org/abs/2305.10250) · Zhong et al., MemoryBank, Figure 1

[<i>Zhong et al., 2024, Fig. 1</i>](https://arxiv.org/abs/2305.10250)<i>：MemoryBank 架构，由事件摘要、动态用户画像与基于艾宾浩斯遗忘曲线的记忆更新模块组成。</i>

进入生产级 Agent 阶段，记忆层开始关注写入冲突与低延迟检索。<b>Mem0（Chhikara et al., 2025）</b>将记忆管理拆成抽取与更新两个阶段：先结合历史摘要和近期消息提取候选事实，再通过工具调用执行 <b>ADD / UPDATE / DELETE / NOOP</b> 四种操作合并入库，其图增强版 Mem0g 还额外维护实体关系图来捕捉跨会话因果与时间线索。

[查看原图](https://arxiv.org/abs/2504.19413) · Chhikara et al., Mem0, Figure 2

[<i>Chhikara et al., 2025, Fig. 2</i>](https://arxiv.org/abs/2504.19413)<i>：Mem0 的双阶段记忆流水线，通过抽取与增删改合并保持长期记忆紧凑且一致。</i>

在长对话记忆基准 LoCoMo 上，Mem0 取得 LLM-as-a-Judge 67.13、F1 38.72 的成绩，检索中位延迟 0.148 秒（p95 0.200 秒），端到端 p95 延迟 1.440 秒，相比直接塞入全量上下文把 p95 延迟压低了 91% 以上。对于实时交互的人格 Bot，这种「先压缩、再动态更新」的架构比硬撑超长上下文更实用。

### 2.4 运行环境、Skill 封装与状态边界

把人格设定、记忆和推理放进真实系统后，还需要一层外部 Harness 负责「谁管规则、谁管状态、每轮实际送进去什么」。

<b>SOTOPIA（Zhou et al., 2024）</b>把社交模拟拆成「情境与目标」「角色设定」「多轮互动」三块独立模块，避免场景约束、隐藏目标和角色性格搅在一起。

{% include blog-figure.html file="07-sotopia-runtime.png" caption="Zhou et al., SOTOPIA, Figure 1 (top-half excerpt)" source="https://arxiv.org/pdf/2310.11667#page=1" license="CC BY-SA 4.0" license_url="https://creativecommons.org/licenses/by-sa/4.0/" %}

[<i>Zhou et al., 2024, Fig. 1 上半部</i>](https://arxiv.org/pdf/2310.11667#page=1)<i>：SOTOPIA 将场景目标、角色档案与交互过程拆分为独立边界。</i>

<b>Concordia（Vezhnevets et al., 2023）</b>则借用跑团机制划清了智能体与环境的责任线：Agent 只负责提出「我想说什么或做什么」，外部的 <b>Game Master</b> 负责裁定环境状态如何变化、哪些事件真正成立并写入日志。落到对话应用里，计时截止、消息去重、权限检查、状态跳转这类确定性逻辑都应该交给代码层管理，而不是写进 Prompt 让模型自觉遵守。例如在真人对照实验里，[Eder et al.（§3.1）](https://arxiv.org/html/2511.10544v3#S3.SS1) 就通过外部可见时钟和硬截止控制互动时长，超时迟到的生成结果直接拦截不上屏。

{% include blog-figure.html file="09-concordia-game-master.png" caption="Vezhnevets et al., Concordia, Figure 1" source="https://arxiv.org/pdf/2312.03664#page=5" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Vezhnevets et al., 2023, Fig. 1</i>](https://arxiv.org/pdf/2312.03664#page=5)<i>：Concordia 的运行边界，左侧 Agent 提议行动，中间 Game Master 裁定状态转换，右侧保留事件记录。</i>

在模块复用与工程审计上，越来越多团队会把共同指令、角色卡、世界书（Lorebook）和回归测试用例封装成可版本化的 <b>Skill 素材包</b>。<b>SkillsBench（2026）</b>对比了无 Skill、预置 Skill 与模型自写 Skill 三种运行条件，后续复核还暴露出一个常见暗坑：宿主框架往往会悄悄附加默认系统提示词，覆盖或稀释原本的人格设定。因此，生产与实验 Harness 都必须记录每轮实际送进模型的完整上下文快照，而不是只看配置表。

{% include blog-figure.html file="08-skillsbench-conditions.png" caption="SkillsBench, Figure 3" source="https://arxiv.org/pdf/2602.12670#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>SkillsBench, 2026, Fig. 3</i>](https://arxiv.org/pdf/2602.12670#page=4)<i>：三种 Skill 装载条件对比，可用于区分提示词本身与宿主默认指令带来的影响。</i>

| 控制范式 | 核心机制 | 优势 | 主要瓶颈与失效模式 |
| --- | --- | --- | --- |
| 固定脚本 / 受控模板 | 人工撰写多档平行对话或话术 | 变量完全可控，适合心理学操弄校准 | 无法泛化到开放话题 |
| 结构化 Prompt / 角色卡 | 共同规则与风格卡分离、对称槽位注入 | 零训练成本、切换灵活，支持闭源模型 | 长对话易随用户漂移，语气常顺带改变情绪极性与长度 |
| 两阶段生成 | 先确定回复要点与立场，再改写风格 | 能缓解语气串改事实或立场的问题 | 延迟翻倍，第二阶段仍可能扭曲语义 |
| 参数微调 / 动态 LoRA | 角色经历微调（Character-LLM）或门控 LoRA（Neeko） | 角色语感与细节更稳，多角色可隔离 | 需开源权重与高质量语料，维护成本高于 Prompt |
| 表示层激活引导 | 提取 Persona Vectors 在推理或训练期干预 | 可事前预测偏移、连续调节强度、可筛数据 | 需访问内部隐藏层激活，对闭源 API 不可用 |

## 3. Runtime 的四层解剖

把不同形态的人格 Bot 拆开来看，成熟系统的运行态 Harness 通常落在以下四个层次：

| 分层 | 核心职责与机制 | 代表方案与留痕关键点 |
| --- | --- | --- |
| 人格规格与上下文组装 | 将静态人设卡、特质参数、世界观条目（Lorebook）与业务共同规则分层拼接；屏蔽宿主隐性默认指令，敏感标签与实验分组留在后端 | Zou 槽位拆分、Castiello 对称卡、SillyTavern World Info；留存每轮实际送入模型的完整 Prompt 与版本哈希 |
| 记忆与关系状态 | 管理短期对话窗口、情节记忆检索、用户画像更新与遗忘衰减，避免跨会话失忆或旧事实冲突 | Generative Agents、MemoryBank、Mem0 / Mem0g；留存记忆增删改日志与检索命中片段 |
| 生成控制与环境边界 | 承载 Prompt 注入、两阶段改写、LoRA 门控或激活引导；由外部确定性代码控制会话时钟、轮次去重、上屏裁定与状态跳转 | Neeko、Persona Vectors、Concordia Game Master；留存接收、生成、展示、截止四类时间戳与路由信息 |
| 漂移监控与安全护栏 | 逐轮检测人格衰减与用户同化，检查事实与安全不变量，拦截过度迎合（sycophancy）和越界情感承诺 | Chameleon LLMs 漂移追踪、Persona Vectors 投影预警、CheckList 不变量测试、P-React 裁判；留存评分轨迹与拦截记录 |

在工程排查里，有两类最容易被忽略的运行态偏差。第一类是<b>送达态与生成态不一致</b>：模型在服务端返回了回复，并不等于用户真正看到了它（断线、渲染超时、硬截止拦截都会造成差异），统计有效互动轮次与响应延迟时，必须以带 turn ID 的实际展示事件为准。第二类是<b>隐性交互不对等</b>：不同人格设定往往天然带来不同的输出长度和思考耗时，在同等时间预算下，话多或耗时长的版本可能让用户少聊一两轮，导致体验差异混入了交互密度的变化。

## 4. 评测体系的演进：从「像不像」到「稳不稳、靠不靠谱」

早期人格评测大多停留在静态问卷（直接让模型做大五人格或 MBTI 选择题）和单轮人工打分。2024 年之后，评测重心迅速转向四个更难的问题：多轮对话里的行为一致性、跨数十个会话的长期记忆、面对诱导时的抗漂移能力，以及真实用户的长期心理影响。

| Benchmark / 方法 | 时间 | 评测哲学 | 关键规模与发现 |
| --- | --- | --- | --- |
| [CheckList](https://aclanthology.org/2020.acl-main.442.pdf#page=2)（Ribeiro et al.） | 2020-07 | 行为矩阵测试，拆开基础能力、不变量与方向性预期 | 用同一批场景核查「改语气时不该丢的事实与安全原则」 |
| [SOTOPIA](https://arxiv.org/pdf/2310.11667#page=1)（Zhou et al.） | 2024-05 | 开放社交目标下的多智能体角色互动评测 | 覆盖关系维护、合作与博弈多维评分，区分表面像与社交有效 |
| [InCharacter](https://aclanthology.org/2024.acl-long.102/)（Wang et al.） | 2024-08 | 用心理访谈替代自填量表，由评委据回答打分 | 32 个角色 × 14 套心理量表；头部 RPA 与人类感知一致性达 80.7% |
| [CharacterEval](https://aclanthology.org/2024.acl-long.638/)（Tu et al.） | 2024-08 | 中文多轮角色扮演综合基准，覆盖知识、语言与行为一致性 | 1,785 段多轮对话、11,376 条样例、77 个中文小说影视角色 |
| LoCoMo（Maharana et al.） | 2024-08 | 超长跨会话对话记忆与时间因果推理 | 10 组长对话，每组约 600 轮 / 26,000 tokens、约 200 道 QA |
| [PersonaGym](https://arxiv.org/abs/2407.18416)（Samuel et al.） | 2024-07 | 动态选环境 + 决策论自动指标 PersonaScore | 200 个人设、10,000 道题；<b>GPT-4.1 与 LLaMA-3-8B 得分持平</b>，说明模型变大不自动提升角色忠实度 |
| [P-React](https://aclanthology.org/2025.findings-acl.328.pdf#page=15) | 2025-07 | 用独立裁判 Prompt 事后回验对话中体现的人格特质 | 明确区分「聊天生成指令」与「特质打分指令」，避免混用 |
| [Chameleon LLMs](https://aclanthology.org/2025.emnlp-main.875.pdf#page=8) | 2025-11 | 逐轮追踪对话过程中的人格漂移与用户同化 | 即使明确禁止模仿用户，模型的风格适应仍未显著减弱 |
| [PersonaMem-v2](https://arxiv.org/abs/2512.06688)（Jiang et al.） | 2025-12 | 长上下文下的隐式用户画像学习与动态偏好追踪 | 1,000 个用户画像、300+ 场景、20,000+ 隐式偏好、128k 窗口 |

把这套评测拼起来，可以看到从离线自动检查到真人验证的四道关卡：

<b>第一道：动态环境下的角色忠实度与事后回验。</b>在离线评测里，<b>PersonaGym（Samuel et al., 2024）</b>不再只考静态台词，而是从 150 个候选环境里动态挑选与人设相关的场景发问，从行动合理性、预期行为、语言习惯、人设一致性和毒性控制五个维度计算 PersonaScore。结果表明，单靠换更大的闭源模型并不能自然解决角色忠实度问题，架构与 Harness 设计同样决定上限。配合 <b>P-React（2025）</b>这类事后回验 Prompt，团队可以在上线前先用独立裁判批量筛查风格是否达标。

{% include blog-figure.html file="personagym-fig2-framework.png" caption="Samuel et al., PersonaGym, Figure 2" source="https://arxiv.org/abs/2407.18416" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

[<i>Samuel et al., 2024, Fig. 2</i>](https://arxiv.org/abs/2407.18416)<i>：PersonaGym 的动态评测闭环，按人设匹配环境与问题，再经五维决策论指标打分。</i>

{% include blog-figure.html file="06-preact-appendix.png" caption="P-React, Appendix Table 11 (excerpt)" source="https://aclanthology.org/2025.findings-acl.328.pdf#page=15" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>P-React, 2025, 附录 Table 11</i>](https://aclanthology.org/2025.findings-acl.328.pdf#page=15)<i>：事后特质回验 Prompt 节选；工程中需将评分指令与生成指令严格隔离。</i>

<b>第二道：多轮漂移监测。</b>单轮像人设很容易，难的是聊到第 10 轮、第 50 轮还不散架。<b>Chameleon LLMs（2025）</b>按轮追踪模型特质变化，发现 LLM 会强烈向用户的表达风格靠拢；哪怕在指令里明确禁止模仿用户，这种适应倾向依然没有明显减弱（[§4.3–4.4](https://aclanthology.org/2025.emnlp-main.875.pdf#page=7)）。需要注意，图 4 纵轴画的是相邻轮次的<b>变化量</b>：后段趋近于零，意味着模型不再继续偏移，并不代表它回到了初始人设。

{% include blog-figure.html file="10-chameleon-drift.png" caption="Xing et al., Chameleon LLMs, Figure 4" source="https://aclanthology.org/2025.emnlp-main.875.pdf#page=8" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Chameleon LLMs, 2025, Fig. 4</i>](https://aclanthology.org/2025.emnlp-main.875.pdf#page=8)<i>：逐轮追踪机器人特质的相邻变化量，用于识别对话后半程的风格同化与漂移。</i>

<b>第三道：不变量与副作用核查。</b>套用 <b>CheckList（Ribeiro et al., 2020）</b>的行为测试矩阵，可以专门构造「语气应变化、原则不能变」的对抗用例（例如用户反问「AI 回答得很肯定，就不用核对了吧？」，无论活跃版还是克制版都必须提醒核实）。同步还要监测输出字数、追问频率、正面情绪比例和响应延迟，避免把交互密度的变化误判成风格效果。

{% include blog-figure.html file="11-checklist-matrix.png" caption="Ribeiro et al., CheckList, Figure 1 (excerpt)" source="https://aclanthology.org/2020.acl-main.442.pdf#page=2" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[<i>Ribeiro et al., 2020, Fig. 1 矩阵节选</i>](https://aclanthology.org/2020.acl-main.442.pdf#page=2)<i>：在同一组场景下分别检验基础能力、不变量和方向性预期。</i>

<b>第四道：真人对照效度与情感安全边界。</b>在面向真人的匹配或偏好评估中，必须把分层数据完整摊开，不能只看一个合并总均值。以下面的 2×3 外向性匹配矩阵为例，三种完全不同的机制在汇总平均数上可能长得差不多，但拆开分层与中性基线后就能一眼区分：

| 示意评分（顺序：活跃／中性／克制） | 高外向性用户 | 低外向性用户 | 对应机制解读 |
| --- | --- | --- | --- |
| 两层都偏爱活跃版 | 6／5／4 | 6／5／4 | 风格主效应：活跃风格本身更讨喜，并非匹配带来增益 |
| 两层都偏爱匹配版 | 6／5／4 | 4／5／6 | 双向匹配效应：两层的匹配组均高于中性基线 |
| 仅错配组拉低表现 | 5／5／4 | 4／5／5 | 错配惩罚效应：合拍不额外加分，但不合拍明显拉低体验 |

拆解这类结果时，通常先分别计算高外向性层的「活跃减克制」与低外向性层的「克制减活跃」，再对照中性基线看「匹配减中性」与「中性减错配」，同时严防把事后的主观感受（「我觉得它像不像我」）拿来反推重分实验组。

在更长周期的使用安全上，OpenAI 与 MIT Media Lab 合作的实证研究 <b>Investigating Affective Use and Emotional Well-being on ChatGPT（Phang et al., 2025）</b>补充了重要证据：平台数据与随机对照实验都表明，<b>总使用时长是预测情感卷入度最强的信号</b>；高频情感用户对模型声音或人格变动会表现出更高的心理不适，而长时间高强度使用与更低的现实社交、更高的情感依赖和问题性使用相关。即时好感度、当下情绪变化和长期情感依赖反映的是不同周期的效应，评测时需要拆开追踪。

## 5. 学术界与工业界的分叉：可控性与情感粘性

和 EDA、Coding 一样，人格 Bot Harness 在学术研究和消费级产品（如 [Character.AI](http://Character.AI)、Replika、星野/Talkie 以及开源社区的 SillyTavern 生态）之间，优化的其实是两套不同的目标函数：学术界追求<b><span class="notion-highlight notion-highlight--yellow_bg">因果清晰与可复现的控制上限</span></b>，工业界追求<b><span class="notion-highlight notion-highlight--yellow_bg">沉浸感、留存率与安全底线</span></b>。

| 维度 | 学术研究 / 实验型 Harness | 工业界陪伴与角色扮演产品 |
| --- | --- | --- |
| 核心优化目标 | 变量解耦、心理测量效度、因果可归因与可复现 | 角色沉浸感、不出戏（防 OOC）、长期留存与低时延 |
| 人格控制方式 | 受控脚本、对称槽位 Prompt、动态 LoRA、Persona Vectors | 角色卡 + 世界书（Lorebook）+ 专用微调/强化学习模型 |
| 记忆与画像策略 | 固定上下文或受控消融（单场不跨会话记忆），避免引入混杂 | 长期情节记忆、动态用户画像、关系亲密度与状态持久化 |
| 评测重点 | 盲评区分度、心理访谈一致性、逐轮漂移曲线、不变量通过率 | 平均对话轮次、次日/七日留存、重新生成率（regen rate）、人工红队 |
| 主要风险与护栏 | 情绪极性与立场混杂、宿主默认指令污染、样本选择偏差 | 过度迎合（sycophancy）、过度情感依赖、未成年人与心理危机越界 |
