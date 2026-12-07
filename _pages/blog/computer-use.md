---
layout: research-note
title: "Computer Use: What Changed After the Click?"
permalink: /blog/agent-harness-computer-use/
blog_part: 4
original_created: "2026-12-07"
english_published: "2026-12-07"
blog_summary: "A click can be correct and the task can still fail. A look at grounding, hybrid actions, and keeping track of what actually changed."
---

* TOC
{:toc}

## A click isn't a receipt

A computer-use agent takes a user's request, looks at a desktop or browser, and produces actions that change the environment. A rough loop is **observe → ground → plan and pick a channel → act → verify or recover → decide whether to stop**.

A coding agent can usually get a compiler or test runner to tell it something useful. The computer-use agent can click **Save** and see the dialog still open in the next screenshot. That might mean the click missed. It might mean the app is waiting for a filename. It might just be the previous frame. The harness has two jobs: help the model act in the right place and make sure it doesn't confuse the attempted action with the result.

[OSWorld](https://arxiv.org/abs/2404.07972v2) puts the final check outside the agent: prepare a real environment, run the task, and inspect the resulting state with an evaluator. The original release reported 72.36% human success versus 12.24% for the strongest tested model. These are release-time numbers, not a baseline to compare blindly against a newer benchmark variant.

{% include blog-figure.html file="cua-osworld-fig2.png" alt="OSWorld task setup, virtual environment coordinator, and external reward evaluator" caption="Xie et al., OSWorld, Figure 2: setup, interaction, and evaluation are separate pieces." source="https://arxiv.org/pdf/2404.07972v2#page=4" %}

## Seven things the harness can change

### 1. Split planning from grounding

[Agent S2](https://arxiv.org/abs/2504.00906v1) uses a manager to decide subgoals, a worker to execute them, and grounding specialists to choose where an action lands. The first two decisions aren't interchangeable. “Open the export options” can be the right decision even when the model points to the wrong icon.

{% include blog-figure.html file="cua-agents2-fig2.png" alt="Agent S2 manager, worker, and mixture of grounding specialists" caption="Agashe et al., Agent S2, Figure 2: the manager picks a subgoal, the worker acts, and grounding specialists resolve the target." source="https://arxiv.org/pdf/2504.00906v1#page=4" %}

### 2. Put more GUI competence into the model

[UI-TARS](https://arxiv.org/abs/2501.12326v1) and [OpenCUA](https://arxiv.org/abs/2508.09123v3) move more perception, reasoning, and action generation into the trained model. That can simplify the external loop. It doesn't make pixel grounding trivial. [ScreenSpot-Pro](https://arxiv.org/abs/2504.07981v1) makes the difference easy to see: clicking a big control in a crop isn't the same task as finding a tiny icon on a full professional desktop.

{% include blog-figure.html file="cua-screenspotpro-fig3.png" alt="ScreenSpot and ScreenSpot-Pro examples compared at different resolutions and target sizes" caption="Li et al., ScreenSpot-Pro, Figure 3: the target on the full desktop occupies much less of the image." source="https://arxiv.org/pdf/2504.07981v1#page=3" %}

### 3. Stop making everything a mouse operation

[CoAct-1](https://arxiv.org/abs/2508.03923v3) routes subtasks between a GUI operator and a programmer. Unpacking a file can go straight through code; loading it into an extension screen may still need the GUI. [UFO2](https://arxiv.org/abs/2504.14603v2) goes further into operating-system and application interfaces. [Hybrid Computer Use](https://arxiv.org/abs/2610.41432v1) treats programmatic, accessibility, and visual interfaces as ways to act on one environment.

What I like here is the change in the unit of work: pick the most useful channel for the next state change, not the one you happened to start in. What I wouldn't leave to a prompt is the permission boundary. A faster route isn't automatically a route the user authorized. The check belongs at execution and should look at the actual target and operation.

{% include blog-figure.html file="cua-coact1-fig2.png" alt="CoAct-1 orchestrator hands tasks to a programmer and GUI operator" caption="Song et al., CoAct-1, Figure 2: code and the UI handle different pieces of the same task." source="https://arxiv.org/pdf/2508.03923v3#page=4" %}

{% include blog-figure.html file="cua-hcu-fig2.png" alt="Hybrid Computer Use channels, action guards, and accessibility-tree updates" caption="Wang et al., Hybrid Computer Use, Figure 2: channels share state; the accessibility interface returns action effects and a tree diff." source="https://arxiv.org/pdf/2610.41432v1#page=4" %}

### 4. Improve the harness, then use it to produce better trajectories

[GUI-HARVEST](https://arxiv.org/abs/2610.00948v1) asks how to improve the controller while holding model weights fixed. Its starting problems are familiar: the model says it succeeded without visual evidence, repeated runs disagree, and a fix for one app doesn't always transfer.

[Mage-VL-Cowork](https://arxiv.org/abs/2610.40747v1) takes another step: change the teacher harness before using the teacher to generate training trajectories. A teacher with a terminal or a better execution loop can produce a different distribution of trajectories even before the student changes. That makes it worth separating the value of the data from the value of the teacher's model.

{% include blog-figure.html file="cua-mage-fig3.png" alt="Mage teacher evolution chart with versions, alternative branches, and success rates" caption="Zhang et al., Mage-VL-Cowork, Figure 3: multiple teacher-harness changes were explored across versions, including channels, controller, model, and prompts." source="https://arxiv.org/pdf/2610.40747v1#page=7" %}

### 5. Run several trajectories, then choose one on evidence

[Behavior Judge](https://arxiv.org/abs/2510.02250v2) starts with an observation: repeated runs don't fail on exactly the same tasks. Wide search can help, but only if the judge is better than guessing which run behaved correctly. It compresses before/after screenshots and action crops into factual descriptions that a comparator can use. “The Sheet menu opened; the workbook contents didn't change” is more useful than “the agent made progress.”

{% include blog-figure.html file="cua-bbon-fig3.png" alt="Behavior Judge converts action evidence to narratives and compares candidate trajectories" caption="Gonzalez-Pumariega et al., Figure 3: screenshot-level evidence becomes a behavior narrative before comparison." source="https://arxiv.org/pdf/2510.02250v2#page=4" %}

The expensive part may not be generating a second run. It might be telling, from all that evidence, which one is worth keeping. And in a real account, exploring alternatives shouldn't mean repeating an irreversible action.

### 6. Keep what a previous run learned, but check that it still works

[CUA-Skill](https://arxiv.org/abs/2601.21123v2) gives the planner a library of parameterized UI skills. [EvoSkill-GUI](https://arxiv.org/abs/2609.17653v1) makes a skill a package that can be revised, with retrieval metadata, fallback behavior, and diagnostic information. A skill should be more than an old list of coordinates copied into memory.

{% include blog-figure.html file="cua-cuaskill-fig2.png" alt="CUA-Skill planning, skill retrieval, configuration, execution, and memory loop" caption="Chen et al., CUA-Skill, Figure 2: the planner retrieves, configures, and executes a skill, then records what happened." source="https://arxiv.org/pdf/2601.21123v2#page=2" %}

{% include blog-figure.html file="cua-evoskill-fig2.png" alt="EvoSkill-GUI execution, reflection, skill revision, and information boundary" caption="Chen et al., EvoSkill-GUI, Figure 2: skill evolution includes an explicit boundary around what the critic gets to see." source="https://arxiv.org/pdf/2609.17653v1#page=4" %}

[From Interaction Traces to Persistent Skills](https://arxiv.org/abs/2609.04869v1) used an empty-library control and found improvements after warm-up, but not a steady rise. One GIMP example is especially telling: the system repeatedly accepted revisions without solving the case that caused them. “We've updated the skill” is not proof that the skill learned anything.

### 7. Move long-term state outside the executing model's context

[OSWorld 2.0](https://arxiv.org/abs/2606.29537v2) makes the workload much longer than the original benchmark. Simply keeping more screenshots is different from remembering the user's constraints, what is done, and how we know it.

[LongHorizon-Harness](https://arxiv.org/abs/2608.01964v2) separates a manager that maintains state, an executor that works on the next subtask, and a read-only auditor that inspects the result. [G-MA](https://arxiv.org/abs/2608.27477v1) also gives explicit state a role distinct from raw screenshots. A short record that says “export not yet replaced” can do more for the next step than a long gallery of almost-identical frames.

{% include blog-figure.html file="cua-gma-fig4.png" alt="G-MA compares performance with and without explicit state tracking across screenshot-history lengths" caption="Zhu et al., Figure 4: more screenshots and explicit task state are different interventions." source="https://arxiv.org/pdf/2608.27477v1#page=12" %}

## What I'd want to see in a trace

| Layer | Question to keep answerable |
| --- | --- |
| Observation | Which screen, tree, or program state did the agent see, and when? |
| Grounding | Which object did it think it was acting on? |
| Routing | Why did this step use the GUI, an accessibility action, or code? |
| Execution | What was attempted, and did the environment report an effect? |
| Verification and recovery | What confirmed completion? What changed or became stale after a repair? |

A final success bit is useful but hides a lot. Grounding benchmarks ask whether you found the right target. End-to-end evaluation asks whether the environment reached the goal. A step-level trace can tell you whether the agent overlooked a dialog or recognized it and chose the wrong response. To compare harness versions fairly, I'd run repeated trials at the same budget and keep the final tasks out of the selection loop.

I keep coming back to the spreadsheet example: the corrected filter is visible on screen, but did the old export get replaced? If the trace only records a correct click and a prettier preview, it has missed the thing the user needed.
