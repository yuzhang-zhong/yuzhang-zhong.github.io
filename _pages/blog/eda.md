---
layout: research-note
title: "Data Analysis: Running the Code Is the Easy Part"
permalink: /blog/agent-harness-data-analysis/
blog_part: 2
original_created: "2026-09-18"
english_published: "2026-12-07"
blog_summary: "An agent can calculate the right number and still tell you nothing useful. What should an exploratory data analysis harness actually check?"
---

* TOC
{:toc}

## EDA sits between coding and research

An exploratory data analysis (EDA) agent usually gets a table and a loose question. It is expected to return something a person can use. I think of the workflow as **understand the question → ground it in the data → plan → compute → connect the findings → report**.

The middle is a coding problem: does this run, and did it calculate what it says it did? The end is closer to research: is this worth putting in front of someone? Imagine a report saying revenue rose after a campaign. The sum can be correct even if a newly added store accounts for the whole change. A harness that only checks whether the notebook runs won't catch that.

[DiscoveryBench](https://arxiv.org/abs/2407.01725) is an attempt to make that chain inspectable. A task gives the agent a goal, data, and metadata; the result is broken down into context, variables, and their relationship. An answer can get the variable right and still get the relationship wrong.

{% include blog-figure.html file="discoverybench-workflow.png" alt="DiscoveryBench shows a goal and dataset, an analysis workflow, and evaluation at three levels" caption="Majumder et al., DiscoveryBench: the task is on the left, the workflow in the middle, and the criteria for the resulting claim on the right." source="https://arxiv.org/abs/2407.01725" %}

## Four ways to divide the work

### 1. Code first, with state that survives the turn

[TaskWeaver](https://arxiv.org/abs/2311.17541) lets a planner break the request into pieces and a code interpreter write Python with plugins. The code runs in a stateful environment. A DataFrame can stay a DataFrame between calls instead of getting flattened into text and reconstructed on the next turn. On the more constrained end, a system can assemble prebuilt interfaces for data retrieval, table operations, or visualization. You give up some possibilities, but you have fewer ways to get an unreviewable result.

### 2. A graph rather than one long script

The middle of an analysis is data, not prose. When the join key turns out to be wrong, downstream tables, plots, and conclusions all change. [Data Interpreter](https://arxiv.org/abs/2402.18679) separates dependencies among tasks from the actions that execute them. That makes a local repair possible: change a node and rerun what depends on it. The harness should know which results are stale instead of trusting the model to remember them.

{% include blog-figure.html file="data-interpreter-graph.png" alt="Data Interpreter architecture with separate task and action graphs" caption="Hong et al., Data Interpreter: dependencies live in the workflow instead of only in a prompt." source="https://arxiv.org/abs/2402.18679" %}

[DS-Agent](https://proceedings.mlr.press/v235/guo24b.html) borrows from case-based reasoning instead: retrieve examples, adapt them, and keep what worked. I read it as a useful contrast. One approach makes a current analysis easier to repair; the other makes the next one easier to start.

### 3. Let the model choose the move, not invent the calculation

[InsightPilot](https://aclanthology.org/2023.emnlp-demo.31/) uses a set of analysis actions and an underlying insight engine. Think of a move as “given this finding, what follow-up comparison is useful?” The language model can pick it; the engine computes it. This avoids handing the model an entire table and asking it to do arithmetic in prose. But the library of available actions then determines which paths exist.

[InsightBench](https://arxiv.org/abs/2407.06423) asks for a chain of business insights rather than one correct cell. Its AgentPoirot baseline alternates between deciding what to ask and extracting insights from the results. A reasonable final recommendation is more convincing if the questions that led to it are visible.

{% include blog-figure.html file="insightbench-agentpoirot.png" alt="InsightBench and AgentPoirot architecture and evaluation workflow" caption="Sahu et al., InsightBench: a baseline iterates between questions and answers before reporting insights." source="https://arxiv.org/abs/2407.06423" %}

### 4. Make finding the question part of the job

[AutoDiscovery](https://arxiv.org/abs/2507.00310) looks at open-ended exploration. It uses a shift between prior and posterior beliefs as a search signal instead of directly asking a model to rate “interestingness.” It addresses a real problem: the unusual column is not necessarily the useful one. Surprise is a signal for where to look; it is not evidence that the result matters.

[Discovery Agents for Real-Time Analytics](https://arxiv.org/abs/2605.27571) pushes the same problem into streaming data. A hypothesis, a validation report, and a deployed monitor are different artifacts. If their boundaries are explicit, a person can see what changed when the data drifts.

{% include blog-figure.html file="realtime-discovery-agents.png" alt="Streaming discovery agents produce explicit artifacts between hypothesis, analysis, validation and deployment" caption="Rossiello and Subramanian: each stage leaves a different artifact when discovery is a continuous process." source="https://arxiv.org/abs/2605.27571" %}

## Four things to keep outside the prose

| Layer | What I want the harness to keep |
| --- | --- |
| Data grounding | Schema, missing values, units, key columns, and the population each table actually describes. |
| Planning | The current question and dependencies; if a step changes, the system should know what to recompute. |
| Execution | Reproducible code, the data snapshot it ran against, and actual outputs or errors. |
| Insight | The claim, the comparison backing it, and what would make me revise it. |

A research prototype can afford to explore with arbitrary sandboxed Python. An enterprise system often has to favor auditable SQL and a governed semantic layer. I wouldn't rank those designs on a single axis. One is mostly asking how far the agent can explore; the other is asking what it can be trusted to do on data people depend on.

And I wouldn't score EDA only on recall. Five paraphrases of one good observation are still one observation. I would score factual support, distinctness, and whether the analysis can be reproduced on another run. If those disagree, I want to know which one broke.
