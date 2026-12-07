---
layout: research-note
title: "Auto-Research: What Is Worth Running Next?"
permalink: /blog/agent-harness-auto-research/
blog_part: 1
original_created: "2026-09-11"
english_published: "2026-12-07"
blog_summary: "Getting an experiment to run is one problem. Deciding whether it was the right experiment is a different one."
---

* TOC
{:toc}

## Start with the six stages

It helps to stop talking about an “AI scientist” as one thing. [A Survey of AI Scientists](https://arxiv.org/abs/2510.23045) breaks the work into six stages and maps systems against finer-grained capabilities. A system that can draft a plausible paper and a system that can choose a good control both look like research automation. They are doing very different work.

**Literature review → idea generation → experiment design → experiment execution → scientific writing → paper assembly.**

{% include blog-figure.html file="01-survey-overview.png" alt="A matrix of AI scientist capabilities across different stages of research" caption="Tie, Zhou, and Sun, A Survey of AI Scientists: the original survey map from my notes." source="https://arxiv.org/abs/2510.23045" %}

## Where the experiment actually gets decided

In **literature review**, retrieval is often the easy part. The harder part is figuring out whether two papers measure the same thing. If one reports the best of several runs and the other reports a single-run mean, reading ten more abstracts won't make the numbers comparable. I would rather keep the task, metric, setting, and caveat next to each number than compress the papers into a nicer paragraph.

In **idea generation**, it is easy to get ten ideas that all sound complete. The question I care about is which one we should spend Friday afternoon testing. [AI co-scientist](https://arxiv.org/abs/2502.18864) is an example of using multiple roles to generate, critique, rank, and evolve candidates. [The AI Scientist](https://arxiv.org/abs/2408.06292) is closer to the other end: make a loop that can carry an idea through to an experiment, figures, and a draft. A fixed search space is easier to score, but it only explores what someone thought to put in it. Open-ended debate sees more possibilities, but “this sounds promising” is a weak reward.

**Experiment design** is where the tacit knowledge shows up: what qualifies as a fair baseline, which ablation would actually change the interpretation, and what would count as a negative result. [Agent Laboratory](https://arxiv.org/abs/2501.04227) makes some of those responsibilities visible by giving them to different roles. I still wouldn't ask a researcher to approve every action. Choosing the comparison or changing an evaluation protocol is worth interrupting someone over; rerunning a routine job usually isn't.

[MARS](https://arxiv.org/abs/2602.02660) folds the cost of running a candidate into its search. That moves the budget decision up front: a modest but quick comparison might teach you more than a single expensive bet.

{% include blog-figure.html file="10-mars-arch.png" alt="MARS overview with planning, modular code construction, and reflective memory" caption="Chen et al., MARS: resource-aware planning sits next to code construction and a memory of past experiments." source="https://arxiv.org/abs/2602.02660" %}

## Four ways to run the loop

### 1. Keep a tree of experiments

[AI Scientist-v2](https://arxiv.org/abs/2504.08066) organizes preliminary work, tuning, experiments, and ablations around a tree. A run that fails to execute gets a debugging branch. A run that works can be refined. The thing I like about the tree is that a failed branch still tells you what was tried, rather than disappearing beneath the best result.

{% include blog-figure.html file="12-v2-treesearch.png" alt="Four stages of experiment search with branching runs" caption="Yamada et al., The AI Scientist-v2: four stages of agentic tree search." source="https://arxiv.org/abs/2504.08066" %}

### 2. Decide which candidates deserve compute

[AIRA](https://arxiv.org/abs/2507.02554) offers a useful abstraction: **search policy, operators, and fitness**. The policy chooses where to expand; the operators define what a child can change; the fitness function judges what ran. That middle term is easy to miss. A smarter policy cannot find an experiment its operators cannot express.

[AI Research Preference Models](https://arxiv.org/abs/2608.13940) moves part of the decision before execution: propose several candidates, compare them, then spend the full run only on the selected one. “Which of these two should I run?” is a smaller question than “What exact score will this experiment get?” I'd still track how often the cheap comparison throws away a candidate that would have done well.

{% include blog-figure.html file="04-rpm-mechanism.png" alt="AI Research Preference Models rank unexecuted child proposals before committing compute" caption="Foster et al., AI Research Preference Models: the preference model sits between generating candidates and running them." source="https://arxiv.org/abs/2608.13940" %}

{% include blog-figure.html file="05-rpm-mainresult.png" alt="Research preference model comparison as a function of compute time" caption="Foster et al.: the comparison is a curve over compute time, not just one end-of-run score." source="https://arxiv.org/abs/2608.13940" %}

### 3. Freeze almost everything

[Karpathy's autoresearch](https://github.com/karpathy/autoresearch) is a useful counterexample to all the elaborate orchestration. The human writes the goal in `program.md`; the agent edits `train.py`; the preparation and evaluation code stay fixed in `prepare.py`. Every run gets a short, fixed budget. If a change helps, keep it; otherwise revert it. There is no need for a complicated planner when the edit surface is clear and the feedback arrives in minutes.

### 4. Give different branches somewhere to meet

[Kosmos](https://arxiv.org/abs/2511.02824) uses a shared world model to connect literature review and data analysis. The part that stuck with me was the gap between a claim supported by one kind of evidence and a claim that combines both. A correct computation and a correctly cited paper don't guarantee that the sentence connecting them is correct. That is a reason to preserve provenance, not just keep a longer chat history.

{% include blog-figure.html file="09-kosmos.png" alt="Kosmos overview and evidence evaluation" caption="Mitchener et al., Kosmos: a shared state sits between literature and data-analysis work." source="https://arxiv.org/abs/2511.02824" %}

## What I'd look at before trusting a result

1. **Can it tell why a run failed?** A pipeline moves forward; a loop can return to the broken step; a cross-run learning system needs to show what it kept from the failure and why that helped somewhere else.
2. **What happens when the budget changes?** [RE-Bench](https://arxiv.org/abs/2411.15114) is a useful reminder that agent–human comparisons depend on the time limit. Report the budget alongside the score.
3. **Can a person intervene at the right moment?** Show them the competing directions and why the choice matters, not an approval dialog after every command.
4. **Is the benchmark measuring the research or just its packaging?** [PaperBench](https://arxiv.org/abs/2504.01848) asks whether an agent can reproduce papers. That is a much harder question than whether the agent can write something that looks like one.

{% include blog-figure.html file="02-survey-history.png" alt="Timeline of AI scientist systems, from early modules to larger research loops" caption="Tie, Zhou, and Sun: a timeline of systems discussed in the survey. It is a reading map, not a ranking." source="https://arxiv.org/abs/2510.23045" %}

What I want to see in a research agent isn't the longest run. It's a run I can inspect on Monday, see why it stopped on Friday, and decide whether to pick up the same branch.
