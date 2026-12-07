---
layout: research-note
title: "Coding RSI: A Better Patch Is Not a Better Improver"
permalink: /blog/agent-harness-coding-rsi/
blog_part: 3
original_created: "2026-10-13"
english_published: "2026-12-07"
blog_summary: "Fixing a bug, learning from a bug, and getting better at learning from bugs are three different loops. I'd give them different scorecards."
---

* TOC
{:toc}

## First, separate the three loops

- **Correction within a task.** This patch didn't pass; try a different one. The next task still starts from the old harness.
- **Improvement across tasks.** Look at runs, identify a repeated weakness, and retain a change to the prompt, tools, or controller for future tasks.
- **Improving the improvement process.** Change how the system proposes, filters, and verifies *the next* generation of edits.

The third claim is much harder to make. A higher score tells me that this version is better on this test. It doesn't tell me that it can reliably produce a better successor. I'm mostly interested here in what changes around the model, not in updating the weights.

## Start with what the failure tells you

[GEPA](https://arxiv.org/abs/2507.19457) reads trajectories and uses natural-language feedback to propose prompt changes. It can preserve candidates that perform well on different examples instead of averaging them into one “best” prompt. Imagine two runs both time out. One repeatedly reads irrelevant files; in the other the test command never exits. The same benchmark label gives you two completely different fixes. That is what I want the trajectory for.

[Agentic Context Engineering](https://arxiv.org/html/2510.04618v3) uses a Generator, Reflector, and Curator to turn experience into incremental edits to a playbook. The point is not to keep appending advice. It is to avoid rewriting everything into a smoother summary that loses the one detail which made the failure diagnosable.

{% include blog-figure.html file="coding-rsi-ace-figure-4.png" alt="ACE feedback and context-update loop with generator, reflector, and curator" caption="Qizheng Zhang et al., Agentic Context Engineering, Figure 4: experience comes back as an incremental context update." source="https://arxiv.org/html/2510.04618v3" %}

[AFlow](https://arxiv.org/html/2410.10762v4) makes the workflow searchable too. The agent can change who acts when, what gets passed between steps, and where feedback comes in. That matters when the problem is not a bad instruction but a review that happens too late.

## Now let the harness change its own code

The [Darwin Gödel Machine](https://arxiv.org/html/2505.22954v3) keeps an archive of coding agents. A candidate can modify its tools or controller without changing the foundation model. The archive makes it possible to grow a branch that isn't today's winner. A version may look mediocre on its own but contain the change that makes its descendants useful. That is different from always mutating the current leaderboard leader.

{% include blog-figure.html file="coding-rsi-dgm-figure-1.png" alt="The Darwin Gödel Machine loops between archive, self-modification, and evaluation" caption="Jenny Zhang et al., Darwin Gödel Machine, Figure 1: select a parent, modify it, and add evaluated candidates back to the archive." source="https://arxiv.org/html/2505.22954v3" %}

[Self-Harness](https://arxiv.org/html/2606.09498v3) takes a tighter route: cluster failures that have verifier evidence, propose a bounded modification, and check it for regressions before promotion. [RRSI](https://arxiv.org/html/2609.24972v3) makes the cost of a change harder to ignore: measure its scope, isolate its effect where possible, and account for both noisy scores and added complexity. A giant edit that happens to pass is hard to learn from. A smaller change with a clear reason is easier to keep or revert.

## Can the person doing the editing get better?

The [Huxley–Gödel Machine](https://arxiv.org/html/2510.21614v3) treats current performance and the promise of a lineage as different things. It uses evidence from descendants to decide which line to expand. [Hyperagents](https://arxiv.org/html/2603.19461v1) puts the task agent and the agent that edits it in one editable program. That's a stronger experiment than changing a task prompt. It still has an outer evaluator and selection mechanism; the study is not a demonstration that every part of the system autonomously rewrites itself.

<div class="blog-series" aria-label="Three evaluation loops">
  <ol>
    <li><strong>Task loop:</strong> locate → edit → test → repair.</li>
    <li><strong>Harness loop:</strong> compare failures → propose an edit → validate on new tasks.</li>
    <li><strong>Improver loop:</strong> change how edits are produced → test another generation at equal budget.</li>
  </ol>
</div>

## Two scorecards, not one

For the **task agent**, I want a transparent score: success rate, cost, regressions, and the cases where it consistently fails. For the **improver**, I want to know how often it produces an independently verified gain, how many candidates it spent to get there, and whether the gain transfers. Reporting only the strongest descendant hides the difference between a repeatable method and one lucky run.

The most useful runtime artifact might be a replayable record: parent version, precise diff, proposed reason, trace evidence, model and budget, and independent evaluation. Keep the evaluator out of the candidate's writable surface. Keep a final set apart from the one used to choose versions. A set you repeatedly consult for promotion is doing development work, even if the filename says “held out.”

The question I keep coming back to: if I reran the whole process next week on a new set of tasks, would the improver find another good edit, or would I just have a very nice story about this one?
