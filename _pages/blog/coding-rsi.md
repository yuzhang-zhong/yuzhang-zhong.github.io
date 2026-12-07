---
layout: "research-note"
title: "Coding RSI Harness: From Fixing Failures to Improving the Next Round"
permalink: "/blog/agent-harness-coding-rsi/"
blog_part: 5
original_created: "2026-10-13"
english_published: "2026-12-07"
blog_summary: "Task correction, cross-task improvement, and improving the mechanism that produces the next change."
---

* TOC
{:toc}

## 1. From fixing a task to improving how improvements are made

In [Coding](/blog/agent-harness-coding/), the inner loop completes an individual change. The outer harness loop uses traces from multiple tasks to adjust the tools, context, memory, and verification. Coding RSI takes that outer loop a step further: if a system can change how it works, can it also get better at making those changes?

It helps to separate three kinds of change before getting into the papers.

- **Within-task correction:** The patch failed its tests, so you fix it again. That may solve the current problem, but the next task still starts with the original harness.
- **Improvement across tasks:** Repeated failures leave behind reusable prompts, context strategies, or changes to the program. The next task runs with the updated harness.
- **Improving the improvement mechanism:** The new version is not just better at doing tasks. It is also better at proposing, screening, and validating the next round of changes.

There are plenty of observable examples of the first two. The third is harder to establish: a rising task success rate tells us that the current version is better, not directly whether it will produce better descendants.

{% include blog-figure.html file="coding-rsi-diagram-1.svg" caption="English rendering of the original diagram" %}

*Figure 1 | My synthesis of the three loops. Every step outward adds one more thing that needs to be validated separately. Not every self-modifying system allows every path in the figure to change.*

The focus here is on changes made on the system side while the model weights stay fixed. A harness can be written as a program, so its prompts, tools, context assembly, subtask allocation, and recovery logic can all become objects of search. The first thing that distinguishes the approaches below is which pieces they open up to change.

## 2. Start with context and workflows

### 2.1 Turn failure traces into instructions for the next round

**GEPA (Agrawal et al., 2025)** lets an optimizer read execution traces, reflect on them in natural language, and propose prompt changes, then tests those changes against task feedback. It keeps complementary candidates on the Pareto frontier rather than pressing all the lessons into one “best on average” prompt too early. [Paper](https://arxiv.org/abs/2507.19457)

For coding, the trace tells you more than “pass” or “fail.” Two failures may both show up as timeouts. In one case, the agent may have read irrelevant files over and over; in the other, the test command may never have exited. The first calls for a change to search or context strategy. The second calls for a change to how the tool is used. Whether the optimizer can tell them apart determines how well the next prompt targets the actual problem.

GEPA searches over prompts. The optimizer's own code does not automatically become a search target. That makes it one method for the outer harness loop, but better prompts alone do not make it full RSI.

### 2.2 You don't have to rewrite the lessons as a summary every time

**ACE (Zhang et al., 2025)** is concerned with how context evolves over time. A Generator produces traces, a Reflector distills lessons from them, and a Curator merges incremental updates into a structured playbook. The point is to avoid repeatedly rewriting the entire context and compressing away the details until only a few generic suggestions remain. [Paper, v3](https://arxiv.org/html/2510.04618v3)

{% include blog-figure.html file="coding-rsi-ace-figure-4.png" caption="Qizheng Zhang et al., Agentic Context Engineering, Figure 4" source="https://arxiv.org/html/2510.04618v3" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*Figure 2 | ACE uses a Generator, Reflector, and Curator to write lessons from traces back into context incrementally. Source: Qizheng Zhang et al.,* Agentic Context Engineering, *Figure 4, reproduced unmodified.* [Original paper](https://arxiv.org/html/2510.04618v3) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

This is the same kind of problem as maintaining memory and skills in the coding outer loop. A lesson needs to be specific enough to help before a similar failure recurs, but it also needs to be revisable in light of new evidence. Keeping more logs is not the same as building a better library of lessons. You still need retrieval, deduplication, and a way to retire stale entries.

### 2.3 Make the order of collaboration searchable too

**AFlow (Zhang et al., 2024)** represents agent workflows as code and searches over them with a variant of MCTS. An expansion can change the combination of operations, their connections, and their prompts. Execution feedback goes back into the search. [Paper, v4](https://arxiv.org/html/2410.10762v4)

One level is easy to mix up here: **a node in the search tree is an entire workflow**, not an action within one. The search can compare workflows that review before editing, generate and combine several answers, or add tests. The paper's searcher still runs according to a fixed mechanism. It answers “How do we find a better workflow?” without also showing that the MCTS algorithm itself improves.

These three approaches gradually expand what can change: instructions, context that accumulates over time, and executable workflows. The next step is to open up the whole agent program.

## 3. Self-modification of an executable harness

### 3.1 DGM: Keep the branches, including versions that aren't strong yet

**Darwin Gödel Machine (DGM; Zhang et al., 2025)** lets a coding agent modify its own program and checks the result on coding benchmarks. The base model stays fixed; the executable harness around it changes. [Paper, v3](https://arxiv.org/html/2505.22954v3)

Instead of maintaining a single active version and endlessly patching it, DGM maintains an agent archive. It selects a parent from the archive, lets it modify itself, then adds new runnable versions back to the archive. A version that only scores moderately well now may still contain a structure that turns out to be useful later. The search can therefore move through intermediate steps that offer no short-term advantage.

{% include blog-figure.html file="coding-rsi-dgm-figure-1.png" caption="Jenny Zhang et al., Darwin Gödel Machine, Figure 1" source="https://arxiv.org/html/2505.22954v3" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*Figure 3 | DGM picks a parent from the archive, lets it modify itself, and evaluates the new versions on tasks before adding them to the archive. Source: Jenny Zhang et al.,* Darwin Gödel Machine, *Figure 1, reproduced unmodified.* [Original paper](https://arxiv.org/html/2505.22954v3) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

On a **200-problem subset** of SWE-bench Verified, the paper reports that the pass rate rose from 20.0% to 50.0% after 80 rounds of search. A separate full Polyglot pass@1 evaluation went from 14.2% to 30.7%. Those are different tasks with different evaluation setups. They should not be rolled into one overall improvement.

The more interesting bit for RSI is the ablation: the authors compared using an evolved self-modifying agent with keeping the initial modifier frozen throughout. This provides experimental support for the idea that the improved agent can also do a better job of improving itself. Calling all of DGM a fixed optimizer that finds better programs would miss that result.

The boundary is specific too: archive maintenance and parent selection remain outside the editable agent. DGM demonstrates self-modification and self-improvement within a controlled search framework. It does not hand the entire selection, evaluation, and search process over to evolution.

### 3.2 Self-Harness: Change one weakness at a time, with evidence

**Self-Harness (Zhang et al., 2026)** tightens the loop: Weakness Mining → Harness Proposal → Proposal Validation. The evaluation system groups traces by failure patterns supported by the verifier and puts together a packet of evidence. The same fixed model proposes a bounded change, and regression checks and a promotion gate determine whether to keep it. [Paper, v3](https://arxiv.org/html/2606.09498v3)

This is close to the outer coding loop. A candidate change should point back to a specific failure mechanism: for example, context compression dropped the caller's identity, or a tool's return value wasn't used correctly. The narrower the change, the easier it is to tell why the new version worked and to roll it back if it didn't.

The paper's use of “held-out” is worth reading closely. The proposer cannot see held-out traces, but held-out scores are used repeatedly in the promotion gate. This makes the held-out split part of version selection. It cannot also serve as a fully untouched set for final confirmation. The paper's SWE-bench Verified experiments use only a fixed 100 problems, with 67 held-in and 33 held-out.

### 3.3 RRSI: Control complexity and gaming as the search grows

**RRSI (Xia et al., 2026)** builds constraints into evolution. At proposal time, it favors sparse changes, attributes them to evidence, and structures exploration. At selection time, it adds leakage checks, noise-aware acceptance thresholds, and controls on resource use and complexity. [Paper, v3](https://arxiv.org/html/2609.24972v3)

It is a practical problem. Once you have enough candidate patches, rising scores can mean that the system remembered the benchmark, spent more compute, or accumulated rules that are hard to maintain. Selecting purely on the current score rewards any of those changes. RRSI tries to account for both where the gains come from and what they cost. The paper also studies tasks outside coding; it shouldn't be reduced to a single coding leaderboard.

All these projects make the harness editable, but they differ in what they open up and how they select changes. When I read “self-improvement,” I want to know: Who proposes the change? Who picks the parent? Who decides it worked? Which of those pieces are still fixed?

## 4. How do you put the improver itself in the experiment?

### 4.1 HGM: A strong candidate today and a lineage with potential are two different things

**Huxley-Gödel Machine (HGM; Wang et al., 2025)** introduces clade-level metaproductivity. It uses the results of descendants to estimate a lineage's potential to keep producing good versions, then allocates expansion opportunities using Thompson sampling. [Paper, v3](https://arxiv.org/html/2510.21614v3)

This changes the signal that parent selection cares about. A version may score high now but be hard to improve further. Another may score only moderately well itself but keep producing better descendants. Current scores alone would lump them together.

The system uses an estimate of descendant potential. The paper's discussion of an ideal optimal machine depends on extra assumptions; it does not prove that the search used in practice is optimal. And choosing for improvement productivity does not mean the selector has autonomously rewritten itself.

### 4.2 Hyperagents: Put the task agent and the meta-agent in the same program

**Hyperagents / DGM-H (Zhang et al., 2026)** puts the task agent, which does the work, and the meta-agent, which modifies the agent, in one editable program. A candidate change can therefore improve task execution or change how the next modification is produced. [Paper, v1](https://arxiv.org/html/2603.19461v1)

{% include blog-figure.html file="coding-rsi-diagram-2.svg" caption="English rendering of the original diagram" %}

*Figure 4 | An editable schematic based on the Hyperagents method. The main experiment retains human-designed external selection and evaluation mechanisms. The diagram does not show them as freely self-modifiable.* [Source](https://arxiv.org/html/2603.19461v1)

The paper directly tests part of the meta-improvement capability with **imp@k**: hold a meta-agent fixed, start from an initial task agent, generate at most *k* candidates, and measure the gain of the best descendant over the starting point. The “50” in imp@50 is a candidate generation budget. It is not a probability of success, and it does not guarantee that both sides use exactly the same tokens, time, or money.

The authors also transfer a meta-agent that evolved on other tasks to competition math grading and see whether it can improve a new task agent. That tells us more about whether the method of improvement transfers than the original benchmark score alone. It is not a coding-only imp@50 result, and it does not show that all the outer mechanisms have been updated autonomously.

## 5. Evaluation needs two scorecards

The first scorecard is for the task agent: success rate on unseen tasks, regressions, patch quality, and the cost of completing the task. The second is for the improver: given an improvement budget, how many viable candidates does it produce, how much better is the best descendant, and do the changes transfer?

A little notation makes the difference clearer. Let h be the task harness, I the improver, and E the external evaluator:

$$
Q(h)=\mathbb{E}_{x\sim D_{test}}[E(h,x)]
$$

Q measures how well the current version does the tasks. If I starts from h and generates candidates h₁ through hₖ, we can separately look at:

$$
G_k(I;h)=\mathbb{E}\left[\max_{0\leq j\leq k}Q(h_j)-Q(h)\right],\qquad h_0=h
$$

This is a simplified notation for explaining the distinction, not a field-wide standard. It separates “the current version is better at the task” from “the improver is better at finding the next version.” An actual experiment also needs to specify how candidates inherit from one another, how evaluation budget is allocated, and whether token use and runtime are comparable.

| Approach | What changes | Distinction to keep in mind when reading the results |
| --- | --- | --- |
| GEPA / ACE | Prompts, context, and accumulated lessons | Better task performance is not the same as an improved optimizer program |
| AFlow | Entire workflows | Workflow search is separate from evolution of the searcher |
| DGM / Self-Harness / RRSI | Executable agents or harnesses | Consider self-modification, task ability, and the fixed surrounding framework separately |
| HGM | Selection guided by a lineage's potential descendants | Estimating metaproductivity is separate from modifying the selector itself |
| Hyperagents | The task agent and meta-agent | A budget measured in candidate count is separate from the actual compute cost |

To compare two improvers, give them the same starting harness, task distribution, and budget. Let each produce its next generation independently, then compare them using the same external protocol. That keeps a better starting point from being mistaken for a better ability to improve. Multiple seeds, paired differences, and confidence intervals are suggestions for this design, not a common protocol that every paper above followed in full.

## 6. Runtime: Save a modification as a replayable experiment

What a paper calls “self-modification” is a real code change at runtime. At a minimum, the parent, patch, task version, model, evaluator, budget, and result need to be linked. Unsuccessful candidates contain information too; the eventual winner should not be the only one you keep.

{% include blog-figure.html file="coding-rsi-diagram-3.svg" caption="English rendering of the original diagram" %}

*Figure 5 | The minimum experimental loop retained here. Implementation suggestions are separate from the papers' results: worktrees, disposable containers, a read-only evaluator, and promotion policies are engineering controls you can adopt, not a deployment pattern used by every research prototype.*

In a self-modifying environment, the evaluator also needs to be independent of candidates. Otherwise, code that is “better at passing tests” may simply have changed the tests. The outer execution layer should manage which files are editable, resource limits, and versions that can be rolled back to. A candidate's explanation of why it is safe cannot take the place of that boundary.

<details markdown="1">
<summary>Engineering note: A minimal reproducible experiment</summary>

First, freeze the task split, model, environment, budget, seeds, and evaluator commit. Run the parent and save the full traces. Have each candidate address one main failure hypothesis. Record its parent ID, patch hash, changed files, original trial, and cost.

Run candidates in an isolated worktree and disposable container without production credentials. Keep the evaluator, test labels, and confirmation set outside the editable scope. Run static and regression checks before comparing quality, cost, and transfer. Archive unsuccessful candidates instead of letting them overwrite the current working version.

Decide on effect sizes and the acceptable margin of degradation before looking at the results. If the same selection set is repeatedly used for promotion, acknowledge that it has already taken part in optimization, and use new tasks for final confirmation. Returning only aggregate signals can reduce leakage, but it does not turn a repeatedly queried set back into an untouched one.

These steps support reproducibility and failure diagnosis. A team can also add canary deployments and rollback procedures, but those test release controls; they are not evidence of RSI capability.

</details>

## 7. A few open questions

### Evaluation feedback gradually turns into a training signal

Not exposing the test questions is not the same as withholding all information from the optimizer. Whether a candidate passes the promotion gate already gives the next round a little feedback. Repeatedly querying the same set can still lead to adapting to those questions over time. Self-Harness's use of its held-out split is one example worth spelling out.

### The best descendant's score and the ability to produce improvements reliably tell you different things

Best-of-k can show how far a search can go, but one unusually good descendant does not necessarily reflect a stable ability to improve. That's why candidate count, the proportion of viable candidates, distributions over seeds, and total cost all matter. Finding a better version by expanding the budget is not the same as becoming more efficient at a fixed budget. Report them separately.

### A larger editable space creates more opportunities and makes attribution harder

If you only edit a prompt, it is relatively easy to pinpoint what changed. Change the context, tools, workflow, and meta-agent at the same time and the gains may come from several interacting parts. Limiting each change, retaining lineages, and running ablations narrows what a single exploration can try, but helps explain which changes will transfer.

### The outer boundary can move gradually, but it cannot disappear from the account

DGM's fixed selection framework and the outer mechanisms held fixed in the main Hyperagents experiment are part of the experimental setup. Future work can optimize more components. But as each layer opens up, the questions come back: Who evaluates it? How do you prevent gaming? Is the added budget worth it? A broader scope for self-modification is progress. There is still an experimental gap between that and sustained acceleration over time.

## 8. How this compares with other harnesses

A lot of coding feedback arrives quickly: compilation, type checking, unit tests, and some behavioral checks can all run automatically. That gets the improvement loop started easily, but it also makes fixed tests easy to optimize against repeatedly.

In [Auto-Research Harness](/blog/agent-harness-auto-research/), experimental design and the value of a finding become the expensive parts. In [EDA Harness](/blog/agent-harness-data-analysis/), factual correctness and useful insight are not the same thing. Quantitative research also has to reckon with temporal leakage and changes in the market. Across these domains, whether an improver generalizes depends in large part on whether its feedback can be trusted in the first place.

Coding RSI gives us a clear research question: with comparable starting points and budgets, can the new system find the next worthwhile change more reliably? You can break that down into experiments without having to call the whole system “fully autonomous evolution” first.

<details markdown="1">
<summary>References and evaluation notes</summary>

- Agrawal et al., **GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning**, 2025. [Paper](https://arxiv.org/abs/2507.19457)
- Zhang et al., **Agentic Context Engineering: Evolving Contexts for Self-Improving Language Models**, 2025. The discussion and figure use v3. [Paper](https://arxiv.org/html/2510.04618v3)
- Zhang et al., **AFlow: Automating Agentic Workflow Generation**, 2024. Uses v4; a node in the workflow search tree is a complete workflow. [Paper](https://arxiv.org/html/2410.10762v4)
- Zhang et al., **Darwin Gödel Machine: Open-Ended Evolution of Self-Improving Agents**, 2025. Uses v3. The results for the 200-problem SWE-bench subset and full Polyglot pass@1 are separate. The Polyglot search phase also uses a separate 50-problem subset; do not conflate it with the full evaluation. [Paper](https://arxiv.org/html/2505.22954v3)
- Wang et al., **Huxley-Gödel Machine: Human-Level Coding Agent Development by an Approximation of the Optimal Self-Improving Machine**, 2025. Uses v3. “Human-level” in the title refers to a comparison with human-designed agents on specific benchmarks and with specific models, not a judgment of general programming ability. [Paper](https://arxiv.org/html/2510.21614v3)
- Zhang et al., **Hyperagents**, 2026. Uses v1. The “50” in imp@50 is a budget of 50 candidate modification iterations. The transfer experiment in the main text includes a math grading task. [Paper](https://arxiv.org/html/2603.19461v1)
- Zhang et al., **Self-Harness: Harnesses That Improve Themselves**, 2026. Uses v3. Two attempts are averaged to estimate single-attempt success, not combined as pass@2. Held-out scores take part in version selection over multiple rounds. [Paper](https://arxiv.org/html/2606.09498v3)
- Xia et al., **RRSI: Regularized Recursive Self-Improvement of Agent Harnesses**, 2026. Uses v3. Sparsity and norm language is an analogy for controlling discrete edits. It should not be read as applying continuous gradient optimization directly to the program. [Paper](https://arxiv.org/html/2609.24972v3)

</details>
