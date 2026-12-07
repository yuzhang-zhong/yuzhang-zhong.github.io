---
layout: "research-note"
title: "Auto-Research Harness"
permalink: "/blog/agent-harness-auto-research/"
blog_part: 2
original_created: "2026-09-11"
english_published: "2026-12-07"
blog_summary: "From literature review and idea selection through experiments, evaluation, and the next research loop."
---

* TOC
{:toc}

## 1. The basic framework for Auto-Research

**[A Survey of AI Scientists](https://arxiv.org/abs/2510.23045) (Tie et al., 2025)** breaks end-to-end scientific research into six stages, then overlays four layers of abstraction to form a 4 × 6 matrix.

**Literature review → Idea generation → Experimental preparation → Experimental execution → Scientific writing → Paper generation**

{% include blog-figure.html file="01-survey-overview.png" caption="Tie et al., A Survey of AI Scientists, Figure 1" source="https://arxiv.org/abs/2510.23045" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

## 2. The six stages of development

### 2.1 Literature review: Judgment, not retrieval, is the bottleneck (deep research)

Early approaches combined retrieval-augmented generation (RAG) with multi-agent pipelines. **[Deep Research: A Survey of Autonomous Research Agents](https://arxiv.org/abs/2508.12752) (Zhang et al., 2025)** breaks deep research into four steps: planning, developing questions, exploring the web, and generating a report. It is a fairly general framework.

### 2.2 Idea generation: From generating more complete ideas to finding the ones most worth testing

From 2024 to 2025, the prevailing approach was to use multi-agent debate to screen ideas. A representative example is **[AI co-scientist](https://arxiv.org/abs/2502.18864) (Gottweis et al., 2025)**. Six types of agents divide the work: generation, reflection, ranking, proximity, evolution, and meta-review. Tournament-style self-play debate weeds out weaker candidates.

For example, in a drug repurposing task, the system proposed five candidate compounds; only three inhibited cancer cells at clinically relevant concentrations.

{% include blog-figure.html file="1b5978cf-f59e-472b-9915-0178b00ecbae.png" caption="Gottweis et al., Towards an AI Co-Scientist" source="https://arxiv.org/abs/2502.18864v1" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

Around the same time, **[The AI Scientist](https://arxiv.org/abs/2408.06292) (Lu et al., 2024)** took a different route. It connected ideas, experiments, figures, writing, and automated review in a fully automated loop, bringing the cost down to under $15 per paper.

In 2026, the focus shifted to how to screen ideas **under a limited budget**.

A sticking point for these approaches is **whether the ideas can be evaluated**. Structured debate works for open-ended ideas, but it is hard to assign an objective score. Brute-force search in a fixed space makes scoring easier, but it narrows what the system can see.

### 2.3 Experimental preparation: The least automated stage

This stage covers choosing baselines, selecting datasets, and designing protocols. It is still very lightly automated because it depends on **tacit domain knowledge**. Is the baseline reasonable? How extensive do the ablations need to be? Agents tend to run a lot of ablations, but there is no standard answer to these questions.

- **[Agent Laboratory](https://arxiv.org/abs/2501.04227) (Schmidgall et al., 2025)** divides the work among four roles: PhD student, postdoc, ML engineer, and professor. It connects them in a three-stage pipeline that supports both autonomous and human-assisted modes.
- **[MARS](https://arxiv.org/abs/2602.02660) (Chen et al., 2026)** introduces Resource-Aware Planning, using **Budget-Aware MCTS** to weigh performance against cost at the planning stage itself.

{% include blog-figure.html file="10-mars-arch.png" caption="Chen et al., MARS, framework diagram" source="https://arxiv.org/abs/2602.02660" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*Overview of the MARS framework.*

Given how much tacit knowledge is involved, this stage needs a person in the loop.

### 2.4 Experimental execution: Where progress is most concentrated, with four approaches

#### (a) Tree search: AI Scientist-v2

**[AI Scientist-v2](https://arxiv.org/abs/2504.08066) (Yamada et al., 2025)** uses **Agentic Tree Search** to organize experiments as a tree. The search proceeds through four stages: Preliminary Investigation, Hyperparameter Tuning, Agenda Execution, and Ablation. Bug-free nodes go down a refinement branch; nodes with bugs go down a debugging branch.

{% include blog-figure.html file="12-v2-treesearch.png" caption="Yamada et al., AI Scientist-v2, Figure 2" source="https://arxiv.org/abs/2504.08066" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*The four stages of agentic tree search in AI Scientist-v2.*

It submitted three papers to an ICLR 2025 workshop. One was accepted, with an average score of 6.33/10. The developers [described it as the first fully AI-generated paper to pass peer review](https://sakana.ai/ai-scientist-first-publication/). A subsequent check, however, found about 57% overlap between that paper's training and test sets. None of the three papers met the main-conference standard.

#### (b) The decision layer

**[AIRA](https://arxiv.org/abs/2507.02554) (Toledo et al., 2025)** formalizes the agent as a triple: **(Search Policy, Operator Set, Fitness Function)**. The nodes in the search graph are partial solutions. In each round, the agent mainly picks a node, picks an operator, and scores the result with the fitness function.

{% include blog-figure.html file="14-aira-overview.png" caption="Toledo et al., AI Research Agents for Machine Learning, Figure 2" source="https://arxiv.org/html/2507.02554v2#S1.F2" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

Its finding is a little counterintuitive. The bottleneck is not the search policy; it is the operator set. Once AIDE's operator set is restricted, a more sophisticated search policy still does not improve results.

{% include blog-figure.html file="15-aira-policy.png" caption="Toledo et al., AI Research Agents for Machine Learning, Figure 3" source="https://arxiv.org/html/2507.02554v2#S5.F3" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

Take that finding one step further. If the operator set is the bottleneck, how do we choose among the candidates those operators generate? That is the question **[RPM](https://arxiv.org/abs/2608.13940) (Foster et al., 2026)** addresses. It adds a preference-modeling and screening layer before the executor.

{% include blog-figure.html file="04-rpm-mechanism.png" caption="Foster et al., AI Research Preference Models, candidate selection" source="https://arxiv.org/abs/2608.13940" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

1. **Pick a parent node.** Choose a node worth mutating from the active search tree.
2. **Generate candidates.** Use mutation operators to produce N child candidates in parallel, without executing them yet.
3. **Screen with RPM.** Use the history of already executed solutions as context and run a pairwise elimination tournament to pick one of the N candidates.
4. **Run only the winner.** Train and score only the selected candidate.

The key design choice is to make the problem easier. Instead of asking, “What score will this candidate get?”, ask, “Which of these two is better?” An absolute score needs calibration; a relative ranking only needs consistency. The latter is much easier for a frozen pretrained model.

| Variant | Mechanism | Characteristics |
| --- | --- | --- |
| **Inference-only** | An LLM judge reasons over plans, code, and history without running experiments. | Fast; no additional GPU compute for experiments; the prompt is optimized with DSPy MIPROv2. |
| **Agentic** | Runs a small pilot in an H200 sandbox before deciding. | Slower but more accurate; the agent only has to submit a summary of the experiment. |

One engineering detail is worth calling out. The actual pilot budget is 300 seconds, but the prompt intentionally says 2,700 seconds, nine times as much. **If the model knows time is tight, it won't attempt some of the exploration that would be worth doing.**

{% include blog-figure.html file="05-rpm-mainresult.png" caption="Foster et al., AI Research Preference Models, compute comparison" source="https://arxiv.org/abs/2608.13940" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

#### (c) A minimal loop: karpathy/autoresearch

This is [Karpathy's open-source project](https://github.com/karpathy/autoresearch), not a paper. It has just three core files. `prepare.py` contains the frozen evaluation logic and forms the trust boundary. `train.py` is the only file the agent can change. `program.md` sets the research goal in human-written instructions.

The agent does the same thing over and over: change the code, run it for five minutes, and see what happens. If the metric improves, commit; if it gets worse, reset. A single H100 can run about 100 experiments overnight. Time-to-GPT-2 dropped from 2.02 hours to 1.80 hours.

#### (d) A world model: Kosmos

**[Kosmos](https://arxiv.org/abs/2511.02824) (Mitchener et al., 2025)** uses a structured world model to share information between the data-analysis agent and the literature-search agent. A single run involves roughly 200 rollouts, with an average of 42,000 lines of code and 1,500 full-text papers read.

{% include blog-figure.html file="09-kosmos.png" caption="Mitchener et al., Kosmos, Figure 1" source="https://arxiv.org/abs/2511.02824" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

One pattern in the data is particularly telling. The accuracy of data-analysis claims is 85.5%, and for literature claims it is 82.1%. When the two are combined, accuracy drops to 57.9%. Each capability can be accurate on its own. **Putting information from different sources together into a result** is the real weak point. This also helps explain why choosing a direction is harder to automate than running the experiment.

---

How the four layers fit together:

1. **The pipeline lays the foundation.** Start with a skeleton that tells you which six things need to get done.
2. **Tree search changes how exploration works.** A linear process becomes a tree you can branch from, roll back, and debug.
3. **The decision layer cuts costs.** Screen candidates as you expand the tree so you don't run the unpromising ones.
4. **The world model helps with synthesis.** It lets information from different sources line up within the same state.

---

## 4. Four insights across stages

**First: The structure is evolving from pipelines to loops to recursion.**

- In 2023, the **linear pipeline** chained stages together in one direction; failure ended the run.
- From 2024 to 2025, the **loop** turned failure into information. The system could go back upstream and try again.
- In 2026, the system became **recursive**: experience from the previous round shapes the search in the next one.

{% include blog-figure.html file="02-survey-history.png" caption="Tie et al., A Survey of AI Scientists, Figure 2" source="https://arxiv.org/abs/2510.23045" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

**Second: The compute budget has become a first-class decision variable.**

There are three ways to handle it here. RPM formalizes it as a preference-ranking problem. MARS uses Budget-Aware MCTS with a penalty for inefficiency. Karpathy directly constrains the search space by imposing a fixed five-minute budget.

Evidence going in the other direction comes from **[RE-Bench](https://arxiv.org/abs/2411.15114) (Wijk et al., 2024)**. At a two-hour budget, AI scores four times the human median. At eight hours, humans pull ahead. At 32 hours, humans score twice as high as AI. **Humans get more out of each additional increment of time.**

**Third: Human-in-the-loop is an interface design problem.**

The question is no longer whether a person should be in the loop, but where they should come in. The points with the most leverage are irreversible decisions, such as choosing a direction, changing a public interface, or making a high-risk modification. Don't ask at every step.

**Fourth: Benchmarks are moving from “Can it finish?” to “How far is it from people?”**

| Benchmark | Date | Evaluation philosophy | Key numbers |
| --- | --- | --- | --- |
| [MLE-bench](https://arxiv.org/abs/2410.07095) | 2024-10 | Can it win a medal in real Kaggle competitions? | o1-preview: 16.9% bronze-or-better rate |
| ScienceAgentBench | 2024-10 | Can it produce correct, executable research code? | Strongest agent: 32.4% |
| [RE-Bench](https://arxiv.org/abs/2411.15114) | 2024-11 | **Compare with human experts under the same conditions.** | At two hours, AI scores four times as high as humans; at eight hours, humans pull ahead. |
| [PaperBench](https://arxiv.org/abs/2504.01848) | 2025-04 | How far is it from human experts? | Strongest agent: 21.0%; PhDs: 41.4% |
| [AIRS-Bench](https://ai.meta.com/research/publications/airs-bench-a-suite-of-tasks-for-frontier-ai-research-science-agents/) | 2026-02 | Full research lifecycle, with no baseline code provided | 20 tasks; human state of the art surpassed on four |
| RCBench | 2026-05 | **Can it rediscover what a paper found?** | 50 points are anchored to the target paper; the best score was 21.5. |

RCBench's design shows the shift most clearly. Replicating the target paper is worth 50 points; only a score above 50 counts as a new finding. **The evaluation has moved from asking whether AI can outperform people to whether it can rediscover the science itself.**
