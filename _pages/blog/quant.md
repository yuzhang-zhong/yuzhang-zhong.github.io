---
layout: "research-note"
title: "Quantitative Finance Harness: Research Loops, Trading Workflows, and Evidence Boundaries"
permalink: "/blog/agent-harness-quantitative-finance/"
blog_part: 4
original_created: "2026-10-12"
english_published: "2026-12-07"
blog_summary: "What the evidence can support at each step, from point-in-time data to research artifacts and execution records."
---

* TOC
{:toc}

## 1. Basic framework

A quantitative finance harness has to carry an investment or research idea all the way to a result you can check. Start with data that really was available at the time. Then come hypotheses you can implement and experiments you can run. Only after that do you get to constrained portfolio actions and records you can replay. A model that can answer finance questions is only at step one. Before a strategy ever reaches an account with real money, it still has to clear the hurdles of execution, capacity, permissions, and audit.

**Lifecycle**

Research question and boundaries → point-in-time data ledger → alpha or trading hypothesis → experiments and backtests → portfolio construction and order drafts → risk approval and execution → record the postmortem and return to the question.

| Stage | Artifacts to retain | What makes it hard to evaluate |
| --- | --- | --- |
| Intent specification | Asset universe, frequency, objective, holding period, benchmark, constraints, and stopping conditions | Expert review is relatively cheap. When the objective itself isn't clear, a person still has to make the choice. |
| Data grounding | `event_time`, `public_time`, `as_of_time`, provenance, versions, mappings, and hashes | Checking for look-ahead and survivorship bias isn't cheap. Data revisions can change the answer. |
| Hypothesis generation | Economic mechanism, direction, fields, holding period, expected capacity, and risk exposures | Generating one hypothesis is cheap; weeding out false positives from data mining and multiple testing is expensive. |
| Experiments and backtests | Frozen code, order-matching rules, costs, random seeds, and out-of-sample reports | Historical data can be rerun. A trustworthy point-in-time reconstruction and an independent holdout cost more. |
| Portfolio and execution | Target weights, structured orders, limit checks, and rejection and fill states | Simulating a backtest is cheap; verifying real-time latency, market impact, partial fills, and capacity is expensive. |
| Postmortem and improvement | Full traces, failed hypotheses, risk events, and model and prompt versions | Logs are easy to store. Attributing outcomes to alpha, data, execution, or selection bias takes more evidence. |

Financial text classification and QA are easiest to score. Next come tool traces and whether code actually runs. Historical portfolio results are harder to verify, real-time paper or shadow runs take more work, and real-money fills and audited P&L are the costliest evidence of all. The closer you get to market outcomes, the less a single benchmark score can tell you.

{% include blog-figure.html file="quant-finance-harness-lifecycle.png" caption="Original diagram: the quantitative harness lifecycle" %}

**Figure 1 | The full loop from research intent through risk gates, execution, and a replayable postmortem**

*The question, data, experiment, risk decision, and execution outcome form a replayable chain of evidence. A failure or rejection sends the process back for revision or to a safe stop. It does not bypass risk controls. Original redraw synthesizing mechanisms from Alpha-GPT, R&D-Agent(Q), TradingAgents, FinCon, QuantEval, and KTD-Fin.*

{% include blog-figure.html file="quant-finance-harness-dual-track.png" caption="Original diagram: the research and execution tracks" %}

**Figure 2 | Separate tracks for quantitative research agents and trading decision agents**

*The research track ends at reproducible research evidence. The trading track ends at portfolio actions and order states that have passed independent risk and permission controls. The two share data lineage and traces, but a research result does not automatically authorize an order. Original redraw based on Alpha-GPT, R&D-Agent(Q), QRAFTI, FinMem, TradingAgents, and FinCon.*

## 2. Implementation approaches

### Approach 1: Financial language models and data adaptation

Around 2023, the research started with a basic question: can a model understand financial texts and generate content appropriate to financial contexts? **BloombergGPT** (Wu et al., 2023) has 50.6B parameters. FinPile contains 363B financial and 345B general-purpose tokens; the actual training run used 569B tokens. Its simple average across five public financial tasks was 62.51. Those are different tasks, though. The arithmetic mean is just an aggregate of offline results, not a unified measure of capability, and certainly not a strategy return. The paper also demonstrates generation of BQL query strings, but doesn't verify query execution, portfolio management, or real orders.

**FinGPT** (Yang et al., 2023) emphasizes an open data pipeline and LoRA adaptation. The official v3 task table lists FPB at 0.882, FiQA-SA at 0.874, TFNS at 0.903, and NWGI at 0.643. Each number is a classification metric for its own task. The official v3.3 table is ambiguous about column alignment, and weak labels and class imbalance also affect interpretation. A sentiment classification score does not directly translate into alpha.

### Approach 2: Quantitative research and development harnesses

From 2023 to 2026, quantitative research systems increasingly connected natural-language ideas to factors, code, and repeatable experiments. **Alpha-GPT** (Wang et al., 2023; EMNLP System Demonstrations, 2025) links an Idea Polisher, field retrieval, formulas or ASTs, genetic programming, backtest feedback, and researcher revisions into one research workflow. In v1, mean top-20 out-of-sample IC across the six named idea categories rose from roughly 0.00951–0.01151 to 0.02160–0.02763. That IC comes from a specific stock universe and sample; it isn't the same thing as cost-adjusted portfolio returns. A bigger search space also comes with a bigger multiple-testing problem.

**Original paper screenshot | Alpha-GPT: Human-AI Interactive Alpha Mining for Quantitative Investment, Figure 2, PDF page 3.**

{% include blog-figure.html file="alpha-gpt-figure-2.png" caption="Wang et al., Alpha-GPT, Figure 2" source="https://arxiv.org/html/2308.00016v1" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*The researcher's idea goes through knowledge compilation, the LLM, and Alpha Search before evaluation feeds back into the system. The point is the loop between candidates and validation, not one-shot formula generation.*

**R&D-Agent(Q)** (Li et al., 2025) breaks research into Specification, Synthesis, Implementation, Validation, and Analysis so the same process can run repeatedly. In a historical CSI 300 backtest, the o3-mini configuration reported IC of 0.0532, an annualized compound return (ARR) of 14.21%, IR of 1.7382, and maximum drawdown of −7.42%. The experiment explicitly accounts for fees and price limits, but it remains a historical simulation.

**Original paper screenshot | R&D-Agent-Quant: A Multi-Agent Framework for Data-Centric Factors and Model Joint Optimization, Figure 3, PDF page 3.**

{% include blog-figure.html file="rd-agent-q-figure-3.png" caption="Li et al., R&D-Agent-Quant, Figure 3" source="https://arxiv.org/html/2505.15155v2" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

*The five modules make research a stateful, iterative loop. Validation and Analysis should inform the specification or the next candidate rather than leave behind only a final return figure.*

**QRAFTI** (Lim et al., 2026) implements the research workflow using CRSP and Compustat panels, MCP factor operators, structured schemas, a code fallback, and a traceable computation graph. Multi-step Sim@1 rises from 0.7435 without reflection planning to 0.9858 with it. This measures success on specific simulated tasks, not out-of-sample alpha or future returns. It shows how research artifacts can be replayed.

### Approach 3: Memory- and role-driven trading decisions

**FinMem** (Yu et al., 2023) organizes memories of news, 10-Qs, and 10-Ks into 14-, 90-, and 365-day layers. Its historical TSLA backtest reports a cumulative return of 61.7758%, Sharpe of 2.6789, and maximum drawdown of 10.7996%. The paper does not provide enough evidence on cost, slippage, liquidity, or capacity to establish production trading performance.

**TradingAgents** (Xiao et al., 2024) connects the Analyst, Bull/Bear researchers, Trader, Risk Team, Portfolio Manager, and a simulated exchange in one stateful workflow. In the historical backtest from January 1 to March 29, 2024, v7 reports a cumulative return of 26.62% and a Sharpe ratio of 8.21 for AAPL. The authors also note there were relatively few drawdowns in that window. A single prediction takes about 11 LLM calls and more than 20 tool calls, and the cost of those calls limits the scope of the experiments.

**Original paper screenshot | TradingAgents: Multi-Agents LLM Financial Trading Framework, Figure 1, PDF page 3.**

{% include blog-figure.html file="tradingagents-figure-1.png" caption="Xiao et al., TradingAgents, Figure 1" source="https://arxiv.org/html/2412.20138v7" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*Analysis, Bull/Bear research, a Trader, the risk team, and manager approval make up the trading workflow. Execution in the figure is still simulated. A complete workflow isn't evidence of actual fills.*

**FinCon** (Yu et al., 2024) connects analysis to action using seven analytical roles, a portfolio manager, CVaR-based risk controls, and conceptual belief memory across episodes. The belief-on backtest for Portfolio 1 reports a cumulative return of 113.836%, SR of 3.269, and MDD of 16.163%. This is still a historical simulation. Access to the full code and the reliance on commercial data also limit independent reproduction.

Together, the three systems show how state, memory, and approvals can enter an action workflow. Their backtest windows, assets, costs, and baselines differ, so cumulative returns can't be used to rank them directly.

### Approach 4: Platform orchestration and market environments

**FinRobot** (Yang et al., 2024) brings multiple models, financial algorithms, a data layer, task routing, and reflection together on one application platform. The original paper doesn't provide a unified, independently reproducible trading benchmark. Features added to the repository later cannot be counted as capabilities validated by the 2024 white paper.

**AI-Trader** (Fan et al., 2025) runs agents in a cross-market environment. The paper's October–November 2025 figures include a cumulative return of 9.56% for MiniMax at hourly frequency in the US market versus 1.87% for QQQ in the same period; a daily-frequency A-share return of 1.31%, below the SSE 50's 1.65%; and a daily-frequency crypto return of −12.18% for DeepSeek, above CD5's −14.30%. The markets, frequencies, and windows differ; these numbers do not form one leaderboard. The official README specifies paper trading and simulated execution with $100,000 in simulated capital, so this should not be described as live trading with real money.

## 3. A look inside the runtime

> To judge whether a quantitative finance harness is reliable, ask when the data became visible, how the experiment was run, who approved the action, and whether a failure can be replayed.

| Layer | Role | Examples and boundaries |
| --- | --- | --- |
| Intent compilation and task graph | Translate natural language into a universe, frequency, objective, constraints, output schema, and stopping conditions | Alpha-GPT's Idea Polisher, R&D-Agent(Q)'s Specification, and FinRobot's Director and Scheduler |
| Data and point-in-time ledger | Lock down event time, public release time, availability time, security mappings, versions, revisions, and hashes | FinMem's tiered news and filings, QRAFTI's panel alignment, and KTD-Fin's masking. A missing timestamp can let a historical simulation peek into the future. |
| Tools and compute interfaces | Expose retrieval, factor operators, code execution, and market data through schemas, permissions, and dependency graphs | FinToolBench's tool manifests, FinMCP-Bench's MCP dependency traces, and QRAFTI's Panel API |
| Experiment runner | Compute factors and metrics deterministically, run a frozen backtest protocol, and retain inputs, code, and outputs | Qlib, QuantEval's CTA environment, and R&D-Agent(Q)'s Validation. Successful execution still doesn't prove a strategy works. |
| Memory and research state | Store and retrieve events, hypotheses, failures, trade traces, and feedback from earlier rounds, respecting time boundaries | FinMem's three-tier temporal memory, FinCon's CVRF, and R&D-Agent(Q)'s hypothesis, code, and feedback artifacts |
| Portfolio and order interfaces | Turn signals into weights or order drafts and validate security identifiers, quantities, prices, idempotency, timeliness, and permissions | FinCon's external portfolio optimizer, TradingAgents' simulated exchange, and KTD-Fin's JSON actions. None of them substitutes for a broker fill report. |
| Risk and approval gates | Use deterministic rules for position, leverage, CVaR, and liquidity limits, T+1, order rejections, and kill switches | FinCon's CVaR, KTD-Fin's `risk_check` and T+1 rules, and QuantEval's failure on a risk breach. A language model should not be able to override a hard gate. |
| Tracing and audit | Retain models, prompts, data snapshots, tool calls, code, seeds, order states, rejection reasons, and human approvals | QRAFTI's OpenTelemetry, FinToolBench's traces, and KTD-Fin's masking and execution logs. Missing versions prevent a causal postmortem. |

Getting the code to run is only the inner loop of research. The outer loop still has to ask whether the data was right, whether the backtest is reproducible, and whether the conclusion goes further than the evidence. Without that layer, a mistake that runs successfully can pass for a discovery.

## 4. How evaluation has changed

Evaluation has moved from financial text to tool calling, strategy code, and trading outcomes. Each generation of benchmarks separates out some failures that weren't visible before, so their scores can't simply be plotted as one rising curve.

| Period | Representative benchmarks and what they measure | Core mechanisms and boundaries |
| --- | --- | --- |
| 2023 and earlier | BloombergGPT, FinGPT, and financial NLP tasks | F1, accuracy, and exact match are relatively cheap to score offline. They don't measure tool chains, returns after costs, or order placement. |
| 2024 | FinBen's broad financial tasks and FinTrade | The NeurIPS final paper includes 42 datasets, 24 tasks, eight aspects, and 21 models. The trading subset is still a historical simulation. |
| 2025 | Quantitative research loops and multi-role trading simulations | R&D-Agent(Q) links hypothesis, implementation, validation, and analysis. TradingAgents shows risk approval and simulated execution explicitly but provides no real-money fill evidence. |
| 2026 | Tool dependencies, strategy code execution, memory controls, and return attribution | FinToolBench, FinMCP-Bench, QuantEval, and KTD-Fin respectively measure trace compliance; multi-turn dependencies; execution rate and metric error; and memory leakage and alpha attribution. |

{% include blog-figure.html file="quant-finance-harness-evolution-v2.png" caption="Original diagram: the evolution of quantitative finance harnesses" %}

**Figure 3 | How methods in quantitative finance agents and harnesses changed from 2023 to 2026**

*The timeline shows how public research topics shifted. It doesn't rank returns or publication status. FinMCP-Bench's technical report, arXiv version, and formal ICASSP listing have different dates. The Alpha-GPT preprint and system demo should be cited separately, too.*

**FinToolBench** (Lu et al., 2026) breaks tool traces down by intent, timeliness, parameters, and call outcomes. Qwen3-8B records TIR of 0.8712, TESR of 0.2949, and CER of 0.3385. Identifying the intent correctly and finishing the task are still different things.

**FinMCP-Bench** (Zhu et al., 2026) places dependencies across multiple tools and context across multiple turns in a single trace. The final benchmark table contains 613 samples, 10 scenarios, 33 sub-scenarios, and 65 financial MCP tools. The highest full-benchmark EMR is about 25.92%. For multi-tool questions, the median is eight calls and five dependency steps; for multi-turn questions, the median is six turns. The 10,000 production interaction logs mentioned in the paper are a data source, not the benchmark's question count.

**QuantEval** (Kang et al., 2026) measures separately whether strategy code runs and how far its outcomes are from expert reference metrics. Its 1,575 samples include 660 QA questions, 855 math questions, and 60 strategy coding tasks. GPT-5's strategy execution rate is 51.7%, versus 100% for the human baseline. Return MAE of 7.72 percentage points and Sharpe MAE of 0.18 are errors against the reference strategies, not returns. The backtest uses 15 assets and daily data from 2010 to 2025, with 2 bps commission per side, 1 bp slippage, a leverage cap of 2, and a per-asset weight cap of 0.20.

**Original paper screenshot | QuantEval: A Benchmark for Financial Quantitative Tasks in Large Language Models, Table 2, PDF page 6.**

[View the original figure](https://arxiv.org/html/2601.08689v2) · Kang et al., QuantEval, Table 2

*QA, reasoning accuracy, strategy execution rate, and error on backtest metrics are different measurements. GPT-5's 51.7% execution rate should be read alongside the human rate of 100%, not hidden inside one aggregate score.*

**KTD-Fin** (Zhu et al., 2026) uses four levels of masking, ten adversarial probes, and a Barra-style decomposition into Common, Style, and Selection Alpha to examine whether model memory leaks into the evaluation and where returns come from. In the paper's historical CSI 300 simulation, nine out of ten models have negative Selection Alpha. That result is specific to the masking, time window, and linear attribution definition used in the paper.

**Original paper screenshot | From Knowing to Doing: A Memory-Controlled Benchmark for LLM Trading Agents on Stock Markets, Figure 1, PDF page 2.**

[View the original figure](https://arxiv.org/html/2605.28359v1) · Zhu et al., KTD-Fin, Figure 1

*The evaluation connects input masking, a research-and-submission loop, a Qlib execution engine, and evaluation reports. The point is to control how much answer information the model might already remember.*

**Original paper screenshot | From Knowing to Doing: A Memory-Controlled Benchmark for LLM Trading Agents on Stock Markets, Figure 2, PDF page 6.**

[View the original figure](https://arxiv.org/html/2605.28359v1) · Zhu et al., KTD-Fin, Figure 2

*The curves show simulated account equity from January 1, 2024 to April 10, 2026. They have to be read alongside the Common, Style, and Selection Alpha attribution, not as evidence of live performance or independent stock-picking ability.*

{% include blog-figure.html file="quant-finance-harness-evidence-ladder.png" caption="Original diagram: the evidence ladder" %}

**The evidence ladder: from text and tool traces to strategy execution, attribution, and actual fills**

*Answering correctly, calling a tool, executing a strategy, attributing risk and return, and avoiding reliance on memorized answers are separate layers you can diagnose. A real money order sits on the other side of a verification wall from offline evaluation, historical backtests, and paper or shadow trading. A public result doesn't cross that wall without actual broker or exchange fill reports and ongoing audited P&L. Sources include FinBen, FinToolBench, FinMCP-Bench, QuantEval, KTD-Fin, and AI-Trader. Original redraw.*

## 5. Academic research and industry systems

Academic work usually makes variables and ablations easier to see. Industry systems more often have to deal with data, permissions, and failures. Even a demo or paper-trading run in public materials is not enough to establish auditable, real-money P&L.

| Dimension | Academic research | Industry systems |
| --- | --- | --- |
| Main objective | Isolate variables, test new mechanisms, and report benchmark metrics | Stable services, permission governance, observability, and failure recovery |
| Data and baselines | Fixed samples, asset universes, and comparison methods; reproducible experiment protocols | Vendor data, account state, production mappings, and authorization scopes |
| Execution evidence | Offline experiments, historical backtests, or simulated exchanges | Real-time data and paper or shadow runs are more common. Real fills still require separate evidence. |
| Main strengths | Interpretable metrics, ablations, and error analysis | Limits, human approvals, monitoring, rollbacks, and operating procedures |
| Common gaps | Costs, market impact, capacity, nonstationarity, and selective reporting | Few public baselines, difficulty reproducing results, and little public return-attribution or ongoing audit evidence |

## 6. The real bottlenecks

**First, point-in-time data and leakage controls determine whether the result is credible.** Tickers, release dates, revisions to financial statements, index constituents, and even tool response times can introduce future information into a historical decision. KTD-Fin (Zhu et al., 2026) masks tickers and dates, then uses adversarial probes to see whether models remember future information; the results are in Section 4. But that only covers the probe set and market data defined in the paper, and doesn't show that other kinds of leakage are ruled out. In a real implementation, alias mappings, tool arguments, and the values returned by tools all need time-consistency checks.

**Second, a successful tool call is still some distance from a completed financial action.** FinToolBench and QuantEval both show why intent recognition, task completion, and strategy code execution need separate measures. Section 4 has the numbers. Even when the code runs, spreads, market impact, stock borrowing, latency, partial fills, and capacity are unresolved. Commissions are only one element. Rather than keep adding roles, put these constraints in a deterministic execution engine.

**Third, the larger the search space, the easier it is to select a result that looks good.** Alpha-GPT's genetic programming and R&D-Agent(Q)'s iterative feedback can both increase the number of candidates quickly. If failed experiments, data versions, and the number of trials aren't recorded, the candidate that wins can appear more generalizable than it is. TradingAgents' historical AAPL Sharpe of 8.21 comes from a roughly three-month window. FinMem's 61.78% cumulative TSLA return doesn't establish production fills, either. Don't read a short-window backtest as evidence of scalable alpha.

## 7. Trends and implementation

What quantitative finance harnesses measure has changed from year to year. Before 2023, the focus was financial language tasks. In 2023 and 2024, systems began organizing research intent, memory, and roles. After 2025, execution engines, tool traces, and risk states entered evaluation as well. By 2026, multi-turn dependencies, strategy executability, memory leakage, and return attribution had all become explicit questions. The areas to watch next are point-in-time data contracts, memory of failed experiments, cost and capacity stress tests, and verifiable gates between paper, shadow, and live operation.

**An implementation checklist you can use**

1. Set permission boundaries first. Deploy research, backtest, paper, shadow, and live separately. Deny write actions by default. Live orders require an independent risk service and human approval.
2. Make the data ledger explicit. For every field, retain `event_time`, `public_time`, `as_of_time`, retrieval time, source, version, revisions, hashes, and asset-universe snapshots.
3. Freeze the experiment protocol. Specify next-bar or close conventions, fees, slippage, spreads, impact, financing, borrowing, price limits, order rejection, and partial-fill rules.
4. Audit the search. Record every candidate, failed experiment, code version, prompt, model, seed, out-of-sample window, and researcher selection; use walk-forward, cross-regime, and holdout evaluation.
5. Separate signals, weights, and orders. Validate order schema, limits, concentration, liquidity, idempotency, freshness, and permissions. On any failure, fall back to holding or to human review.
6. Use paper or shadow operation to check real-time data latency, order rejections, partial fills, order lifecycles, alerts, and kill switches. Do not promote permissions unless the checks pass.
7. In production, report broker or exchange fills, net costs, capacity, ongoing P&L, and audit traces. Do not substitute backtest or simulated results for evidence of live performance.

## 8. What carries over from other domains

The core loop in [Coding](/blog/agent-harness-coding/) is fixing a task from within and improving the harness in an outer loop. Tests, compilation, and rollbacks provide relatively cheap grading signals for many engineering tasks.

[Auto-Research Harness](/blog/agent-harness-auto-research/) deals with hypotheses, experimental design, and novel findings. Ground truth is more expensive. Budget, baseline selection, and whether a worthwhile idea can actually be evaluated become the main constraints.

[Exploratory Data Analysis Harness](/blog/agent-harness-data-analysis/) combines code execution and the synthesis of insights. You can check the first against the outputs and data. The second often has no single right answer, so evaluation has to consider facts, process, and redundancy across insights.

Quantitative finance brings together all three problems. Code and order schemas can be checked automatically. Robust alpha requires evidence across windows. Whether a trade can actually be executed requires fill, market-impact, capacity, and audit evidence. Historical backtests make economic outcomes a bit easier to measure, but data revisions and execution biases remain.

| Domain | What can be graded | Main bottleneck | What to follow in the harness's outer loop |
| --- | --- | --- | --- |
| Coding | Many tasks can be checked through tests, compilation, and behavioral assertions | Ambiguous requirements, locating relevant context, environment differences, and regression risk | Attribute failures and improve tools, skills, verifiers, and rollback |
| Auto-Research | Discovery value and experimental design often lack cheap, objective ground truth | Baselines, budget, idea quality, and freedom to explore over multiple rounds | Compare the evidence gained, experiment cost, and reproducibility across candidates |
| Quantitative finance | Code execution can be checked; economic returns require progression through out-of-sample, paper, shadow, and fill evidence | Point-in-time leaks, alpha after costs, capacity, execution, and who is accountable for permissions | Put data, experiments, risk, order states, and audit traces at the promotion gate |

## Appendix | Complete sources, publication status, versions, and discrepancies

1. **BloombergGPT**, Wu et al., 2023. The article uses arXiv v3, with 50.6B parameters, 569B tokens actually used in training, and an average of 62.51 across five public financial tasks. The source verified in these notes is an arXiv research paper; formal conference or journal publication was not verified. FinPile isn't public, and there may be overlap between the internal test sets and training data. Sources: [arXiv v3](https://arxiv.org/html/2303.17564v3) and [Bloomberg's official release](https://www.bloomberg.com/company/press/bloomberggpt-50-billion-parameter-llm-tuned-finance/).
2. **FinGPT**, Yang et al., 2023. The cited arXiv:2306.06031 v1 first appeared in 2023 and v2 was revised in 2025. The arXiv note states it was accepted at the IJCAI 2023 FinLLM Symposium. *Democratizing Internet-scale Data*, *Instruct-FinGPT*, and *Instruction Tuning Benchmark* are related but separate papers. Column alignment in the official v3.3 benchmark table is ambiguous. Sources: [paper](https://arxiv.org/abs/2306.06031), [official repository](https://github.com/ai4finance-foundation/fingpt), and [FinNLP documentation](https://ai4finance-foundation.github.io/FinNLP/).
3. **Alpha-GPT**, Wang et al., first released in 2023, formally published in EMNLP System Demonstrations in 2025. The figure and v1 numbers are from arXiv v1. v2 updates the model and experiments. Alpha-GPT 2.0 is a separate 2024 draft, not a version of that formal publication. Sources: [arXiv v1](https://arxiv.org/html/2308.00016v1), [official EMNLP listing](https://aclanthology.org/2025.emnlp-demos.14/), and [Alpha-GPT 2.0](https://arxiv.org/abs/2402.09746).
4. **FinMem**, Yu et al., 2023. The experimental mechanism follows arXiv v2. There is a formal AAAI Symposium Series entry; the ICLR 2024 presentation was a poster at the LLM Agents workshop, not an ICLR main-conference paper. Historical backtests don't supply complete evidence on costs, impact, capacity, or live performance. Sources: [arXiv v2](https://arxiv.org/html/2311.13743v2), [AAAI Symposium Series](https://ojs.aaai.org/index.php/AAAI-SS/article/view/31290), and [official code](https://github.com/pipiku915/finmem-llm-stocktrading).
5. **FinRobot**, Yang et al., 2024. The original platform paper is an arXiv v2 white paper; formal journal or conference publication was not verified. The November 2024 equity research paper is separate. Later additions in repository releases V1–V3 cannot be attributed to the original white paper. Sources: [original paper](https://arxiv.org/html/2405.14767v2), [official code](https://github.com/ai4finance-foundation/finrobot), and [follow-up research](https://arxiv.org/html/2411.08804v1).
6. **TradingAgents**, Xiao et al., first released in 2024, cited here as arXiv v7. The paper's window is January 1 to March 29, 2024. The project page describes another time period inconsistently, so this article uses the v7 paper's window only. This was verified as an arXiv preprint; formal proceedings publication was not verified. Sources: [arXiv v7](https://arxiv.org/html/2412.20138v7), [official repository](https://github.com/TauricResearch/TradingAgents), [changelog](https://github.com/TauricResearch/TradingAgents/blob/main/CHANGELOG.md), and [project page](https://tradingagents-ai.github.io/).
7. **FinCon**, Yu et al., 2024. A NeurIPS 2024 main-conference paper, cross-checked against arXiv v3. The data end dates in appendices A.5 and A.8 conflict. The full system isn't open source, and the backtests don't prove real fills. Sources: [official NeurIPS entry](https://papers.nips.cc/paper_files/paper/2024/hash/f7ae4fe91d96f50abc2211f09b6a7e49-Abstract-Conference.html), [arXiv v3](https://arxiv.org/html/2407.06567v3), and [official repository](https://github.com/The-FinAI/FinCon).
8. **FinBen**, Xie et al., 2024. Formally published at the NeurIPS 2024 Datasets and Benchmarks track. The final version has 42 datasets, 24 tasks, eight aspects, and 21 models; arXiv v2 has 36, 24, seven, and 15, respectively. The two sets of numbers are from different versions. Sources: [official NeurIPS entry](https://proceedings.neurips.cc/paper_files/paper/2024/hash/adb1d9fa8be4576d28703b396b82ba1b-Abstract-Datasets_and_Benchmarks_Track.html), [arXiv v2](https://arxiv.org/html/2402.12659v2), and [official code](https://github.com/The-FinAI/FinBen).
9. **R&D-Agent(Q)**, Li et al., 2025. Accepted at NeurIPS 2025 and listed as an official poster; the sources reviewed did not provide a proceedings DOI. The poster's author list omits Minrui Xu, whereas arXiv and Microsoft Research list all seven authors. The timing of execution is described differently in the paper's backtest and the official documentation. This article follows the paper's results table and describes it as historical simulation only. Sources: [arXiv v2](https://arxiv.org/html/2505.15155v2), [NeurIPS poster](https://neurips.cc/virtual/2025/poster/121804), [Microsoft Research](https://www.microsoft.com/en-us/research/publication/rd-agent-quant-a-multi-agent-framework-for-data-centric-factors-and-model-joint-optimization/), and [official repository](https://github.com/microsoft/RD-Agent).
10. **AI-Trader**, Fan et al., first released in 2025, arXiv v1. The paper says “live markets,” but the official README specifies paper trading and simulated execution with $100,000 in simulated capital. No real money, brokerage orders, or audited P&L were verified. Sources: [arXiv v1](https://arxiv.org/html/2512.10971v1) and [official repository](https://github.com/HKUDS/AI-Trader).
11. **FinToolBench**, Lu et al., 2026, cited as arXiv v2. Verified as a preprint; formal acceptance wasn't verified. TIR, TESR, and CER are measures of tool intent, execution success, and task completion, respectively, and none should be interpreted as a return. Sources: [arXiv v2](https://arxiv.org/html/2603.08262v2) and [official repository](https://github.com/Double-wk/FinToolBench).
12. **FinMCP-Bench**, Zhu et al., 2026. An IEEE Xplore DOI and the official ICASSP 2026 schedule confirm publication. The technical report is dated October 11, 2025, arXiv v1 is dated March 26, 2026, and IEEE Xplore lists it on April 21, 2026. The final benchmark table has 613 samples. The 10,000 records in the paper are production interaction logs, and the public dataset snapshot's row count is not the paper's benchmark sample count either. Sources: [IEEE DOI](https://doi.org/10.1109/ICASSP55912.2026.11460653), [ICASSP schedule](https://www.cmsworkshops.com/ICASSP2026/view_paper.php?PaperNum=17786&bare=1), [arXiv](https://arxiv.org/abs/2603.24943), [dataset card](https://huggingface.co/datasets/DianJin/FinMCP-Bench), and [Qieman MCP tools](https://qieman.com/tools).
13. **QuantEval**, Kang et al., 2026, cited as arXiv v2. Verified as a preprint; formal acceptance wasn't verified. The strategy subset contains only 60 samples. Return MAE of 7.72 percentage points and Sharpe MAE of 0.18 are errors relative to the expert references, not returns. Sources: [arXiv v2](https://arxiv.org/html/2601.08689v2) and [PDF](https://arxiv.org/pdf/2601.08689).
14. **KTD-Fin**, Zhu et al., 2026, cited as arXiv v1. Verified as a preprint; formal acceptance wasn't verified. Whether Selection Alpha is positive or negative depends on the Barra factors, the evaluation window, and the linear attribution method. The trades are part of a historical CSI 300 simulation. Sources: [arXiv v1](https://arxiv.org/html/2605.28359v1) and [PDF](https://arxiv.org/pdf/2605.28359).
15. **QRAFTI**, Lim et al., 2026, cited as an arXiv v1 preprint; formal publication wasn't verified. Sim@k is a cosine similarity to a historical reference panel or a metric on a simulated task, not a return. Access to CRSP and Compustat data has institutional requirements. Sources: [arXiv v1](https://arxiv.org/html/2604.18500v1) and [official repository](https://github.com/terence-lim/quant-agents).

**A rule that applies throughout:** Without real broker or exchange fill reports and ongoing audited P&L, call the result an NLP or tool benchmark, historical simulation, backtest, paper trading, or shadow testing, not profitable real-money trading. A preprint, technical report, conference acceptance, formal proceedings entry, and IEEE Xplore listing aren't interchangeable either.
