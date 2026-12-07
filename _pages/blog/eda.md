---
layout: "research-note"
title: "Exploratory Data Analysis Harness"
permalink: "/blog/agent-harness-data-analysis/"
blog_part: 3
original_created: "2026-09-18"
english_published: "2026-12-07"
blog_summary: "Data grounding, executable workflows, insight engines, and what it takes to evaluate a useful finding."
---

* TOC
{:toc}

## 1. The basic shape of an EDA harness

An exploratory data analysis (EDA) agent usually gets the same kind of input: a data table and a rough question about where to look. What we expect back is a set of **insights we can actually use**. The general workflow looks something like this:

**Understand the intent → ground it in the data → plan the exploration → run the calculations → synthesize the insights → write the report.**

Compared with the earlier auto-research and coding notes, EDA feels like **putting the capabilities of both together**. At the execution stage, whether the code runs and whether the numbers are correct are essentially coding questions. At the insight stage, there is **no objectively right or wrong answer about what counts as a valuable insight**, much like coming up with ideas in research.

[**DiscoveryBench**](https://arxiv.org/abs/2407.01725) (Majumder et al., 2024), for example, turns data-driven discovery into an evaluable task. Starting from a real paper, it works backward to define a task with a dataset, metadata, and a one-sentence goal in natural language. It then scores the answer by matching three levels: context, variable, and relationship. Here is a real task from the benchmark:

{% include blog-figure.html file="discoverybench-workflow.png" caption="Majumder et al., DiscoveryBench, Figure 1" source="https://arxiv.org/html/2407.01725#S1.F1" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*The goal and data are on the left, the statistical and semantic reasoning needed to solve the task is in the middle, and the scoring of the result at each level is on the right.*

## 2. Four ways to build one today

Before 2023, the approach was **statistical heuristics**. In **QuickInsight** (Ding et al., 2019) and **MetaInsight** (Ma et al., 2021), engineers defined an interestingness measure up front, essentially a hard-coded scoring rule. The system used it to enumerate point anomalies, trends, and unimodal distributions across multidimensional subspaces, then grouped recurring patterns into common cases and exceptions. The ceiling was pretty clear: **static rules don't capture business semantics**, and the data had to be organized as one clean, wide table before any of this could work.

**2023–2024: controlled collaboration with LLMs.** As LLMs improved, they became capable of acting as the “brain” of an EDA system. One approach was to let the LLM understand the intent and choose the action, but leave the calculations to a deterministic engine. [**InsightPilot**](https://aclanthology.org/2023.emnlp-demo.31/) (Ma et al., 2023) did exactly this, using QuickInsight and MetaInsight from the previous stage as its mining engines. The other approach was to let the LLM generate constrained code directly and run experiments in a sandbox. TaskWeaver and LIDA are examples.

**Today: compound agent systems.** This stage moves away from a single generation followed by a linear workflow. It uses dynamic graphs, tree search, and autonomous iteration in persistent sandboxes, shifting the focus of optimization to the harness itself. There are four main approaches.

### 2.1 Code first: turn the analysis into executable code

This is the mainstream approach. The LLM still doesn't touch the data directly. It writes code that does.

[**TaskWeaver**](https://arxiv.org/abs/2311.17541) (Qiao et al., 2023) is a representative framework in this category. The Planner breaks the user's request into subtasks. The Code Interpreter generates Python code with plugins, runs it in a stateful sandbox, and sends the results back to the Planner. Three features stand out: a DataFrame can be passed directly as a variable, domain knowledge comes in through examples and RAG plugins, and intermediate results survive from one round to the next.

[View the original figure](https://arxiv.org/abs/2311.17541) · Qiao et al., TaskWeaver, architecture

[**Data-Copilot**](https://arxiv.org/abs/2306.07209) (Zhang et al., 2023) adds an **interface layer** on top of the code. Offline, the agent designs and improves its own interfaces for fetching data, operating on tables, processing data, visualizing it, and so on. Once the system is live, the LLM just orchestrates those interfaces in response to incoming requests. The motivation is straightforward: an LLM can't read all the data (its context and attention are limited), and it isn't very good at arithmetic or complex logic, so have it work only with the interfaces it has defined. **The trade-off, to me, is that you give up some room for exploration because the LLM is less directly involved, but gain a more stable execution process.**

[View the original figure](https://arxiv.org/abs/2306.07209) · Zhang et al., Data-Copilot, interface workflow

### 2.2 Structured workflows: from a linear pipeline to a dynamic graph

The intermediate outputs of EDA are data, not text. Change one step upstream and everything downstream changes too. A linear pipeline can't handle that kind of dependency very well, which is where graphs come in.

[**Data Interpreter**](https://arxiv.org/abs/2402.18679) (Hong et al., 2024) uses a hierarchical graph. The Task Graph Generator **breaks the request into task nodes with dependencies**. The Action Graph Generator then expands each task into action nodes, and the Graph Executor runs them node by node. The important part is that the nodes can change: if one fails or the data changes, **edit that part of the graph and rerun it**.

{% include blog-figure.html file="data-interpreter-graph.png" caption="Hong et al., Data Interpreter, Figure 2" source="https://arxiv.org/abs/2402.18679" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

[**DS-Agent**](https://proceedings.mlr.press/v235/guo24b.html) (Guo et al., 2024) pulls a different lever: **change the memory, not the search**. It uses case-based reasoning (CBR) to collect technical reports from winning Kaggle entries and code from high-scoring solutions in a case library. During development it runs a Retrieve → ReviseRank → Reuse → Execute → Retain loop. At deployment that becomes a simpler Adapt step.

[View the original figure](https://proceedings.mlr.press/v235/guo24b.html) · Guo et al., DS-Agent, case-based reasoning loop

### 2.3 Insight engines: navigate a predefined space of insights

[**InsightPilot**](https://aclanthology.org/2023.emnlp-demo.31/) (Ma et al., 2023) formalizes an analysis action as **AA: Insight → Insight**: each action takes an existing insight and returns a set of new ones, with two special actions for initialization and backtracking. The LLM chooses the actions and the insights to work from; the insight engine underneath does the calculations. The final results are ranked using a second-order approximation that favors high-quality individual insights with little redundancy between them. The paper points to two big obstacles to automating EDA at the time: hallucinations and data that won't fit in context. A single table can easily have millions of cells. The point of the insight engine is to keep both problems out of the LLM's hands.

{% include blog-figure.html file="insightpilot-workflow.png" caption="Ma et al., InsightPilot, workflow" source="https://aclanthology.org/2023.emnlp-demo.31/" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*The InsightPilot workflow. The selected insight and action are highlighted in red.*

[**InsightBench**](https://arxiv.org/abs/2407.06423) (Sahu et al., 2024) gives this approach a benchmark. The authors put together 100 business datasets, each with human-reviewed, multi-step insights organized at four levels: descriptive, diagnostic, predictive, and prescriptive. The baseline agent, **AgentPoirot**, advances in a loop: suggest a question, then extract insights from the answer. The evaluator uses LLaMA-3 to score in both directions. The new thing here is that once the agent receives a goal, it works through the whole chain of insights on its own and delivers a recommendation for what to do.

{% include blog-figure.html file="insightbench-agentpoirot.png" caption="Sahu et al., InsightBench, Figure 1" source="https://arxiv.org/abs/2407.06423" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

### 2.4 Open-ended and real-time discovery: from answering questions to finding them

The first three approaches all assume that someone has already given the agent a question. After 2025, that assumption started to go away too.

[**AutoDiscovery**](https://arxiv.org/abs/2507.00310) (Agarwal et al., 2025) **explores without a prescribed goal: the agent generates its own hypotheses and chooses the next experiment** (a bit like autoresearch). This runs straight into the same problem as idea generation in a research harness: **interestingness is too subjective to use as a reward**. The workaround is Bayesian surprise. Take the LLM's prior belief about the hypothesis and compare it with its posterior belief after the experiment; the change in belief is the reward. Surprisal drives the Monte Carlo tree search (MCTS), and the LLM then uses hierarchical clustering to remove duplicates.

[**Discovery Agents for Real-Time Analytics**](https://arxiv.org/abs/2605.27571) (Rossiello & Subramanian, 2026) moves the discovery workflow to streaming data. The stream goes through metadata analysis first and becomes structured metadata. It then goes to five agents for hypothesis generation, data analysis, validation, visualization, and deployment. Each stage produces an artifact with an explicit contract: Hypothesis, AnalyticPlan, ValidationReport, VisualizationSpec, or DeployManifest. The result is a monitoring application that can be deployed. Instead of a one-off session, analysis becomes a system that keeps running: when the stream changes, the insights change with it.

{% include blog-figure.html file="realtime-discovery-agents.png" caption="Rossiello and Subramanian, Discovery Agents for Real-Time Analytics" source="https://arxiv.org/abs/2605.27571" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

## 3. The four layers of the runtime

If you take one of these systems apart, the harness in the compound-agent stage usually has these four layers:

| Layer | How it works | Examples |
| --- | --- | --- |
| Data ingestion | Compress millions of rows into a statistical profile before putting them in context. Keep means, quantiles, and missing-value rates for numerical columns; keep cardinality and the top *K* values for categorical columns. For nonstandard spreadsheets, use structural anchors; compression can reach 25×. | SpreadsheetLLM, BRTR |
| Planning | Once a single ReAct chain goes beyond five steps, errors start cascading. The alternatives are hierarchical graphs or MCTS, with backtracking when several steps yield no information gain. | QUIS, R&D-Agent, AFlow |
| Execution | Firecracker microVMs offer hardware-level isolation and cold starts on the order of 100 milliseconds. Keep the Jupyter kernel alive so DataFrames don't have to be loaded again from disk. When an error occurs, patch just the affected lines. | E2B, Modal |
| Insights | Represent an insight as a triple: subspace, pattern type, and interestingness score. Use Pareto filtering to remove marginal variations. Have a multimodal LLM review the charts and redraw any that have problems. | LIDA, MatPlotAgent |

## 4. How evaluation evolved

| Benchmark | Date | Evaluation philosophy | Key numbers |
| --- | --- | --- | --- |
| InfiAgent-DABench (Hu et al.) | 2024-01 | Single-turn CSV question answering. Format prompting turns open-ended questions into responses with a fixed format so a machine can score them. | 257 questions / 52 CSVs; GPT-4: 78.99%; AutoGen (GPT-4): 71.48%. |
| SpreadsheetBench (Ma et al.) | 2024-06 | Precise, multi-step edits to nonstandard workbooks with merged cells, nested headers, and formula dependencies. | 912 real workbooks from forums; the online judge runs multiple cases with dynamic assertions. |
| InsightBench (Sahu et al.) | 2024-07 | Multi-step business insights, with predefined insight chains and an open-source evaluator that scores in both directions. | 100 datasets; AgentPoirot outperformed a single-query Pandas Agent. |
| DiscoveryBench (Majumder et al.) | 2024-07 | Data-driven discovery, with hypothesis search and validation scored at three levels. | 264 tasks across six domains; the best system reached only 25%. |
| DSBench (Jing et al.) | 2024-09 | More realistic tasks with long contexts, multiple modalities, and multiple tables, drawn from ModelOff and Kaggle. | 466 analysis and 74 modeling tasks; the best agent solved only 34.12% of the analysis tasks. |
| DABstep (Egg et al.) | 2025-06 | Multi-step reasoning over real Adyen business tasks, with objectively scored factual questions. | 450+ tasks, 84% marked hard; the strongest agent reached only 14.55% on hard tasks. |
| DataClawBench (Zhang et al.) | 2026-05 | Little information up front: schema and cleaning rules are hidden, the original noise is preserved, and intermediate milestones show where an agent breaks down. | About 2.06 million records across domains and 492 multi-step tasks. |
| DataGovBench (Hasegawa et al.) | 2026-07 | Open government data and external policy knowledge, testing the depth of the resulting narrative. | Millions of records across tables; two tasks: Table QA and Table Insight. |
| InsightEval (Zhu et al.) | 2026 | Expert-curated data, with both Insight F1 and novelty. The evaluation method itself is also under scrutiny. | 1,000 insights across six types; F1 tracks human judgments better than Insight Recall. |

Put these nine benchmarks in chronological order and the difficulty keeps going up:

DABench showed that open-ended analysis could be machine-graded.

DiscoveryBench asks for full hypothesis validation.

DABstep adds multi-step reasoning across documents.

DataClawBench hides the background information and makes the agent piece together its own evidence from noisy data.

Scoring can be broken into three layers:

1. An LLM judge scores against a **checklist of facts**. **AgentGym2** (Xi et al., 2026) reported 98.9% agreement with human experts.
2. **Process.** **DataClawBench** (Zhang et al., 2026) uses **intermediate milestones** to identify the step where the agent failed: retrieval, cleaning, or synthesis.
3. **Stability.** **AgentGym2** measures both `Pass@k` and `Pass^k`. **Łabędzki et al. (2026)** make a related point in supply-chain simulations: beyond the average score, **repeatability** determines whether you can trust the agent.

Of the last two benchmarks, InsightEval looks at the evaluator itself. Insight Recall **rewards repeated insights, inflating the score**. Switching to Insight F1 makes for a noticeably more reasonable evaluation.

## 5. Academia and industry: testing the ceiling versus protecting the floor

The two sides want different things. Academia cares about **the upper bound of cognitive autonomy**. Industry cares about **the minimum bar for safety and compliance**.

- Academic systems default to white-box exploration. **Data Interpreter** (Hong et al., 2024) and AIDE let the agent write arbitrary Python and keep pushing through dozens of failed attempts. On the industry side, systems like Databricks Genie and Microsoft Fabric put governance first. An LLM can't have free rein to run scripts on enterprise data. Natural-language requests are first translated into validated SQL or a constrained DSL, subject to controls such as Unity Catalog permissions and row- and column-level masking.

| Dimension | Academia (Data Interpreter, AIDE) | Industry (Genie, Fabric ecosystem) |
| --- | --- | --- |
| Optimization goal | Depth of planning and the ceiling for exploration | Compliance, reproducibility, and low latency |
| Data environment | Local files and open datasets | Lakehouse, unified metadata and access control lists |
| Execution strategy | Freely generate general-purpose Python | Prefer SQL that can be audited |
| Anti-hallucination mechanism | Prompt-based self-reflection and iterative fixes using tracebacks | Strong typing in the semantic layer, AST validation, and blocking outbound access |
