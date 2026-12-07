---
layout: "research-note"
title: "Computer-Use Harness: From Clicking Screenshots to Multichannel Execution and State Verification"
permalink: "/blog/agent-harness-computer-use/"
blog_part: 6
original_created: "2026-12-07"
english_published: "2026-12-07"
blog_summary: "Compositional systems, native GUI models, multiple action channels, and evidence that the environment changed."
---

* TOC
{:toc}

## 1. The Basic Architecture of a Computer-Use Harness

A Computer-Use Agent (CUA), also known as a GUI agent, is meant to operate a real computer the way a person would: open applications, click buttons, fill in forms, move data from one application to another, and leave the system in the state the user wanted. The input usually has three parts: the task in the user's own words, observations of the current desktop (screenshots, the accessibility tree or AX, the DOM, and file and process state), and the interaction history so far. The output is not an answer in prose. It is a sequence of actions that actually changes the environment. The general loop looks like this:

**Assemble observations → Ground the target → Plan and choose a channel → Execute → Verify state and recover → Decide when to stop**

The difference is clearer next to [Coding](/blog/agent-harness-coding/). A coding environment is mainly text: read a file, edit it, run tests, and in most cases the feedback can be checked automatically. A CUA works in an asynchronously rendered graphical environment. **After an action goes out, the next screenshot may not show what it did.** The window might still be loading, a dialog might be blocking the control, or the agent might have clicked a button from the previous state. Compared with a persona bot harness, a CUA barely cares about tone, but every step can have real side effects. Deleting files, sending messages, and changing settings aren't always reversible.

A CUA harness therefore has two jobs. It has to help the model see and click accurately, and it has to tell the system what the last step actually changed. The first is a perception and grounding problem; the second is a state verification problem. Early work mostly focused on the first. In 2025–2026, the emphasis shifted toward the second, and toward a more basic question: do we have to use the mouse at all?

Start with the evaluation environment itself. **OSWorld (Xie et al., 2024)** packages each task as a configuration file, a real virtual machine, and an evaluator that checks the outcome. Every task has a defined initial state. After the run, a script inspects the filesystem, application state, or webpage instead of asking the model to report whether it finished. At publication, humans completed 72.36% of tasks and the best model completed 12.24%, with GUI grounding and operational knowledge as the main bottlenecks. [Paper, v2](https://arxiv.org/abs/2404.07972v2)

{% include blog-figure.html file="cua-osworld-fig2.png" caption="Xie et al., OSWorld, Figure 2" source="https://arxiv.org/pdf/2404.07972v2#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Xie et al., 2024, Fig. 2](https://arxiv.org/pdf/2404.07972v2#page=4): OSWorld's environment infrastructure. The left side shows the task configuration: red for initialization, orange for post-processing, yellow for retrieving files, and green for the evaluation function. The Coordinator in the middle relays observations and actions between the agent and the virtual machine. At the bottom, the reward comes from running the evaluation script. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

The detail to notice is that evaluation sits outside the harness and runs on the environment side. That boundary matters when we get to self-evolving harnesses: once the evaluator itself can be changed, the score stops being trustworthy.

## 2. Four Implementation Approaches

From the 2024 formula of a large model, screenshots, and a hand-built workflow to multichannel execution and automatic harness evolution in 2026, the focus of CUA has moved roughly four times. Separating those approaches makes the papers below easier to read.

### 2.1 Compositional Frameworks: Separate Planning from Grounding

**Agent S2 (Agashe et al., 2025)** is a good example. It divides cognitive responsibilities among models: a Manager sets high-level subgoals, a Worker executes them step by step, and a Mixture-of-Grounding decides exactly where to click, calling on visual, text, or structural grounding specialists as needed. Its Proactive Hierarchical Planning reconsiders the plan against fresh observations after every subgoal instead of waiting until something goes wrong. [Paper, v1](https://arxiv.org/abs/2504.00906v1)

{% include blog-figure.html file="cua-agents2-fig2.png" caption="Agashe et al., Agent S2, Figure 2" source="https://arxiv.org/pdf/2504.00906v1#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Agashe et al., 2025, Fig. 2](https://arxiv.org/pdf/2504.00906v1#page=4): The Agent S2 framework. The Manager at the top produces a subgoal g every few steps. The Worker in the middle executes it step by step. At each step, the Mixture of Grounding below routes the intent to the appropriate grounding specialist (G₁–G₃) and produces an action a. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

The paper reports 27.0% and 34.5% on OSWorld with 15- and 50-step budgets, respectively, 29.8% on WindowsAgentArena, and 54.3% on AndroidWorld. Relative gains shown in parentheses, such as ↑18.9%, are improvements relative to the strongest baseline at the time, not percentage-point gains.

For harness design, Agent S2 makes one point clear: when a general-purpose model isn't good enough at grounding, it is more reliable to separate what to do from where to click than to ask one model to handle both. The cost is more models and more calls. If a run fails, there is another question to answer: was it the plan or the grounding?

### 2.2 Native GUI Models: Put More of the Harness into the Weights

Another approach is to teach the model to look at screenshots and act directly. **UI-TARS (Qin et al., 2025)** takes only screenshots as input and produces a unified set of keyboard and mouse actions. It trains perception, grounding, reasoning, and memory together in one end-to-end model, then collects more trajectories through online bootstrapping. The paper reports 24.6 on OSWorld at 50 steps, 22.7 at 15 steps, and 46.6 on AndroidWorld. [Paper, v1](https://arxiv.org/abs/2501.12326v1)

One distinction is easy to miss: a native model doesn't mean there is no harness. How the action space is defined, how many past screenshots are retained, when the step limit kicks in, and how the evaluation scripts work are all still harness decisions. What moved into the training data is the knowledge of how to operate a GUI that used to be written into prompts and workflows. This line of work changes the policy itself. The next approaches change the program around that policy.

### 2.3 Multichannel Execution: Beyond Mouse Actions, Code and Accessibility Trees

By the second half of 2025, one idea was becoming clearer: people use a mouse to operate many applications because that is the interface they have. Models don't have to inherit that constraint. In many GUI tasks, a line of Python can replace a long series of clicks.

**CoAct-1 (Song et al., 2025)** uses an Orchestrator to assign subtasks dynamically to two executors. The GUI Operator handles visual interaction; the Programmer writes and runs Python or Bash scripts. File management and data processing go through code, while steps that actually require looking at the interface go through the GUI. [Paper, v3](https://arxiv.org/abs/2508.03923v3)

{% include blog-figure.html file="cua-coact1-fig2.png" caption="Song et al., CoAct-1, Figure 2" source="https://arxiv.org/pdf/2508.03923v3#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Song et al., 2025, Fig. 2](https://arxiv.org/pdf/2508.03923v3#page=4): The CoAct-1 workflow. The user asks to unpack an extension and load it into Chrome. The Orchestrator first sends the unpacking step to the Programmer on the left, which only needs a shell script. It then passes “load it on the extensions page” to the GUI Operator on the right. Only a summary and screenshot pass between them. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

The paper reports a 60.76% success rate on OSWorld with a 150-step limit, an average of 10.15 steps to complete a task, and 52.50% on WindowsAgentArena. Most of the gain came from Calc, VS Code, and multi-application tasks, exactly where code has the biggest advantage. The 150-step limit is not comparable to Agent S2's 15- and 50-step budgets, so don't compare those scores outright.

**UFO2 (Zhang et al., 2025)** goes deeper into the operating system. A HostAgent handles decomposition and coordination, and each application gets an AppAgent that can call its native APIs. It combines Windows UI Automation with visual parsing to identify controls. It also offers a picture-in-picture virtual desktop so the agent can run without taking over the user's screen. [Paper, v2](https://arxiv.org/abs/2504.14603v2)

**Hybrid Computer Use (HCU; Wang et al., 2026)** brings the approach together behind a single interface. A general-purpose agent gets three channels at once: programmatic (code, the command line, and files), semantic (the AX tree), and visual (screenshots, keyboard, and mouse). The model decides how to choose and combine them. [Paper, v1](https://arxiv.org/abs/2610.41432v1)

{% include blog-figure.html file="cua-hcu-fig2.png" caption="Wang et al., Hybrid Computer Use, Figure 2" source="https://arxiv.org/pdf/2610.41432v1#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Wang et al., 2026, Fig. 2](https://arxiv.org/pdf/2610.41432v1#page=4): Overview of HCU. The top shows the three channels sharing state on a single computer. Before execution, the action guards in the middle recheck the target against the live AX tree and screen layout. The bottom shows the AX interface: the model sees a compact, pruned view (r12 and r13 are reference IDs). One call can batch several actions and wait for them, then return their effects and an AX diff. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

Two harness details are worth looking at. The first is **cross-channel protection against stale state**. All three channels act on the same desktop. If the programmatic channel changes a file, the GUI channel may still be holding an out-of-date screenshot. Before every input, therefore, an action guard rechecks the target against live state. The second is **returning a diff right after an action**. There is no need for the model to take another screenshot and guess what happened. The harness tells it which control disappeared and which one appeared. Both choices address the question from Section 1: what did this step actually change?

On OSWorld 2.0, the paper reports a Partial score of 72.37% for GPT-6 Astra, 3.55 points above the open-source interface CUA Driver. For Claude Opus 5, relative to the model's official leaderboard results, Partial rose by 3.75 points and Binary by 3.76, reaching a Binary score of 35.19% at 20% lower cost. Another easy-to-miss number: the accompanying HCU skill cut the share of AX and GUI calls rejected for malformed arguments from 17.37% to 1.36%. **Even an excellent interface is useless if the model doesn't know how to use it. The instructions are part of the harness, too.**

There are two distinctions to keep in mind. First, Partial and Binary are different metrics. Partial gives credit for unfinished tasks, so its scores are much higher and shouldn't be mixed with success rates from other papers. Second, HCU compares the same model across interfaces. Its results speak to the contribution of the interface, not the model.

There is also a related training approach. **ToolCUA (Hu et al., 2026)** doesn't use harness rules to decide when to call a tool. Instead, it teaches the model itself to choose between a GUI and a tool, using synthetic interleaved trajectories, single-turn reinforcement learning, and online reinforcement learning with a path-efficiency reward. It reports 46.85% on OSWorld-MCP, 3.9% above its GUI-only setup. [Paper, v2](https://arxiv.org/abs/2605.12481v2) It makes a useful contrast with HCU: one approach leaves channel selection to the inference-time interface and skill, the other puts it into training.

### 2.4 Self-Evolving Harnesses, and Using Them to Generate Data

[The Coding RSI Harness](/blog/agent-harness-coding-rsi/) discussed Self-Harness and Meta-Harness, methods that improve a harness automatically. In 2026, that line of work moved into the GUI domain, where the environment introduces a few extra complications.

**GUI-HARVEST (Yang et al., 2026)** automatically optimizes a GUI harness with the model weights frozen. The paper identifies three ways a GUI differs from other settings. The model can claim success even when the screen says otherwise, as when it clicks Save but the dialog stays open. Repeated runs of the same task can give different outcomes. And an observation from one task may not translate into a useful general change. [Paper, v1](https://arxiv.org/abs/2610.00948v1)

The design follows from those problems. The Evidence Analyst aligns the model output and actual actions with screenshots taken before and after each action. It treats repeated runs of the same task as one set of evidence, then compares where successful and failed runs diverged. The Cross-task Clusterer groups observations from different tasks into recurring failure patterns. The Harness Engineer maps those patterns to scoped source-code changes and records the expected behavioral effect before evaluation. The Validator checks the score and whether the predicted behavior actually materializes.

{% include blog-figure.html file="computer-use-diagram-1.svg" caption="English rendering of the original diagram" %}

*Diagram: A schematic based on the GUI-HARVEST method, not the original paper figure. The original figure does not carry a CC license, so this is an independent redraw. [Source](https://arxiv.org/abs/2610.00948v1).*

Read the experimental setup carefully. Excluding eight Google Drive tasks leaves 361 OSWorld-Verified tasks. The authors stratified by domain and randomly split them into Search (80), Validation (80), and sealed Test (201). Only Search trajectories provided evidence for optimization. Validation exposed only aggregate scores, and Test was evaluated only after optimization ended. With a common 15-step budget and K=3, all six frozen models improved on Test. Qwen3-VL-32B-Instruct reached 53.18% on Test (+10.16 points) and 50.94% on Full (+12.33 points). Full includes Search tasks, so the Test score is the genuinely clean one. When transferred to WindowsAgentArena without further optimization, GPT-5 improved by 13.87 points at 50 steps.

Another persuasive result is the amount of run-to-run variance. For 11.8–20.4% of baseline tasks, three executions yielded both zero and nonzero scores. In a GUI, **one failed trajectory does not characterize how the agent behaves on that task**. Diagnosis has to look at repeated executions.

**Mage-VL-Cowork (Zhang et al., 2026)** puts an evolved harness to another use: generating training data. Instead of distilling a default teacher, it first evolves the teacher's harness, then uses it to collect high-quality hybrid trajectories for a 4B student. The paper writes the teacher as A\_T = (M\_T, H), where H = (F, T, P, E): the execution loop and context handling, tool interfaces, system prompt, and the tool libraries preinstalled in the terminal, respectively. [Paper, v1](https://arxiv.org/abs/2610.40747v1)

{% include blog-figure.html file="cua-mage-fig3.png" caption="Zhang et al., Mage-VL-Cowork, Figure 3" source="https://arxiv.org/pdf/2610.40747v1#page=7" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Zhang et al., 2026, Fig. 3](https://arxiv.org/pdf/2610.40747v1#page=7): Evolution of the teacher harness. The upper left shows task success rates, and the lower left shows average execution length. Solid lines mark selected configurations, and dashed lines mark discarded alternatives. The table on the right describes each generation's changes: α→β adds a terminal channel; β→γ changes the execution loop and context handling; γ→δ switches the teacher model; δ→ε changes the prompt. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

The striking part of this plot is that adding the terminal channel (α→β) moved the success rate from 75.6% to 92.0% in one step and cut execution length from 32.19 to 25.00. The changes that followed produced only smaller adjustments. Notice the discarded branch γ₂ as well: success fell to 89.0%, and execution length climbed to 55.05. Not every scaffold change is an improvement. These success rates come from the authors' own development set, scored by an LLM against a rubric. They are not OSWorld scores.

For the student model, on OSWorld-Verified at 50 steps, the score was 45.56% after GUI supervised fine-tuning (SFT), 55.84% after hybrid SFT, and 66.0% after reinforcement learning. Average model calls fell from 25.36 to 18.77. The paper also reports a counterintuitive comparison: the GUI-plus-code teacher succeeded more often and took fewer steps than the teacher with AX added, and the gap widened to 12.5 percentage points after distillation into the 4B student. That doesn't contradict HCU's choice to expose all three channels. **A channel that's useful to a frontier model might be a poor supervision signal for a small one.** Another option is another routing decision to learn.

| Approach | Core mechanism | Advantage | Main bottlenecks and failure modes |
| --- | --- | --- | --- |
| Compositional framework (Agent S2) | Split planning from grounding across specialist models | Precise grounding and replaceable modules | More calls and higher latency; failure attribution has to distinguish planning from grounding |
| Native GUI model (UI-TARS) | End-to-end training from screenshots to actions | Short inference pipeline and straightforward deployment | Requires many trajectories; the harness contribution moves into data and action-space design |
| Multichannel execution (CoAct-1 / UFO2 / HCU / ToolCUA) | Code, AX, and GUI coexist; an orchestrator, interface, or model picks the channel | Fewer steps, lower cost, more reliable structured operations | Cross-channel state goes stale; models can choose the wrong channel; code brings permission risks |
| Harness self-evolution (GUI-HARVEST / Mage) | Revise the harness using repeated runs and visual evidence, or use the evolved harness to generate data | Gains without updating weights; possible transfer to new benchmarks | High execution variance and evaluation cost; a repeatedly used selection set is no longer cleanly held out |

## 3. The Four Layers of the Runtime

Taken apart, these systems tend to put the CUA runtime harness into four layers:

| Layer | Core responsibilities and mechanisms | Examples and what to record |
| --- | --- | --- |
| Observation assembly and context | Decide whether the model sees a screenshot, the AX tree, or both; choose how many old screenshots to keep and whether to caption discarded frames; maintain explicit task state | OSWorld observation settings, GMA's ablations on context retention and state tracking, HCU's compact AX view. Keep the full observation the model actually receives at each step. |
| Grounding and action space | Map an intention to coordinates, a control reference, or an API call; unify action spaces across platforms | Agent S2 Mixture-of-Grounding, UI-TARS's unified action space, HCU's reference-based AX actions. Keep the raw action and how it was parsed. |
| Channel orchestration and execution | Route between code, AX, and GUI; batch actions and wait for them; prevent actions based on stale state | CoAct-1 Orchestrator, UFO2 AppAgent and native APIs, HCU action guards. Keep each call's channel, target, and returned diff. |
| Verification, recovery, and termination | Compare before and after state to verify effects; retry or roll back after failure; decide when to stop | GUI-HARVEST's before/after screenshot alignment, Desktop-Delta Bench's state-transition diagnostics, OSWorld's execution-based evaluation. Keep before and after screenshots and the reason for stopping. |

The first layer is the easiest to underestimate. **GMA (Zhu et al., 2026)** is a mobile benchmark, but the authors explicitly ablate the harness with the model and environment held fixed. That makes it useful for seeing how much the way we assemble context actually matters. [Paper, v1](https://arxiv.org/abs/2608.27477v1)

{% include blog-figure.html file="cua-gma-fig4.png" caption="Zhu et al., G-MA, Figure 4" source="https://arxiv.org/pdf/2608.27477v1#page=12" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Zhu et al., 2026, Fig. 4](https://arxiv.org/pdf/2608.27477v1#page=12): Performance with and without explicit state tracking as the number of retained screenshots varies from 1 to 16. Blue means state tracking is on, orange means it is off. Solid lines show the Average score and dashed lines the Success rate. Original figure unchanged, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

Take Qwen3.7-Plus. With only one screenshot retained, explicit state tracking (keeping track of task requirements, subgoal progress, and execution state) raises Success from 43.33 to 53.67 and Average from 57.20 to 67.85. With eight screenshots, Average barely changes, from 67.10 to 66.95. In other words, **state tracking and retaining more screenshots can substitute for each other to some extent**. Two other results are worth noting. Going from eight screenshots to sixteen no longer improves overall performance. And in the two-screenshot setting, replacing the discarded older screenshots with text captions raises Average on realistic tasks from 11.00 to 34.60. The paper also finds that the same state-tracking design affects different models differently. A harness mechanism does not necessarily transfer as-is from one model to another.

<details markdown="1">
<summary>Engineering note: execution variance and evaluation cost</summary>

GUI environments have more sources of variance than coding environments. Rendering timing, network loads, window focus, and the timing of dialogs can send two runs of the same task down different paths. GUI-HARVEST estimates performance on each task with K=3 executions, which directly triples its evaluation cost.

When comparing two harnesses, hold the virtual-machine snapshot, step budget, screenshot resolution, and model decoding settings fixed. Keep the full action log and the before and after screenshots from each run. Comparing final success rates alone makes it hard to tell whether an improvement came from grounding, channel selection, or the decision to stop.

The programmatic channel needs its own permission boundary. Writable directories, executable commands, and network access should all be controlled by the external execution layer. The Mage paper also notes that terminal execution in real deployments requires explicit authorization and sandboxing.

</details>

## 4. Evaluation: From “Did It Finish?” to “Did It Understand Each Step?”

| Benchmark or method | Date | Evaluation approach | Scale and key findings |
| --- | --- | --- | --- |
| [OSWorld](https://arxiv.org/abs/2404.07972v2) (Xie et al.) | 2024-04 | Real virtual machines and execution-based evaluation scripts; the evaluator is outside the harness | 369 tasks; at release, humans scored 72.36% and the best model scored 12.24% |
| OSWorld-Verified | 2025– | A revision of OSWorld used by most 2026 work | GUI-HARVEST uses 361 tasks after dropping Google Drive tasks |
| [OSWorld-MCP](https://arxiv.org/abs/2605.12481v2) | 2026 | Adds MCP tools to GUI tasks to test how agents choose between GUI and tool paths | ToolCUA reports 46.85% |
| [GMA](https://arxiv.org/abs/2608.27477v1) (Zhu et al.) | 2026-08 | Seven purpose-built open-source apps, four difficulty levels, and harness ablations in a shared environment | 300 tasks; the harder the task, the more sharply performance fell across models |
| [Desktop-Delta Bench](https://arxiv.org/abs/2607.26041v2) (Pillai et al.) | 2026-07 | Offline, step-level diagnostics: can the model understand the state transition an action caused? | 2,013 manually verified instances; best exact match for ordering three frames was only about 65%; click detection F1 was 0.96, versus 0.76 for drag actions |

These benchmarks make sense as a sequence. OSWorld asks whether the job got done in the end. Desktop-Delta Bench fills a gap between final success and single-frame grounding: can the model tell what just changed because of this action? It tests situations where the next frame may be delayed, obscured, or irrelevant. Those are exactly the cases HCU's AX diffs and GUI-HARVEST's before/after alignment try to address at the harness level. The paper also finds that giving the model task context improves distractor-frame identification by 6.9 points but reduces exact match on regular examples by 2.2 points. Models also tend to repeat the A–B–C order they were given.

## 5. A Few Open Questions

### Should the model or the harness verify state?

HCU's AX diff lets the harness tell the model what happened directly. GUI-HARVEST uses screenshots from before and after the action so the optimizer can judge offline. Desktop-Delta Bench tests whether the model can figure it out by itself. These are three different ways of dividing the work. AX doesn't always tell the whole story: the HCU appendix describes a case in GIMP where the AX tree didn't show an updated value, so confirmation required a screenshot. For now, using both is probably the sensible choice. The harness still needs to say which source wins when they disagree.

### More channels bring more efficiency, and more permission decisions

A programmatic channel can turn dozens of steps into a handful, but a single shell command can do much more damage than one accidental click. **Securing Computer-Use Agents (Chen et al., 2026)** looks at this from both the architecture and lifecycle perspectives. It emphasizes that where a failure becomes visible and where the conditions for it were introduced are often different places. [Paper, v1](https://arxiv.org/abs/2605.07110v1) The more channels there are, the more important it is to decide who can do what outside the model.

### Run-to-run variance makes improvement harder to establish

Even with three runs of the same task, roughly one or two in ten yield both a zero and a positive score. A gain of a few points from one evaluation could easily fall within the noise. Repeated runs, fixed snapshots, and separate reporting on Search, Validation, and Test are a minimum for credible harness improvements. They also multiply the cost of an experiment.

### A selection set gradually stops being held out

GUI-HARVEST's Validation set does not expose trajectories to the optimizer, but its aggregate scores inform promotion decisions in every round. This is the same problem that comes up with Self-Harness in the Coding RSI note: a set you keep querying ultimately participates in optimization. Keeping a separate sealed Test set was the right move. Read the results with the Test score as the main reference.

## 6. Comparing the Harnesses Side by Side

| Dimension | Coding | Persona Bot | Computer Use |
| --- | --- | --- | --- |
| Environment | Text files and the terminal | The conversation itself | An asynchronously rendered GUI plus the filesystem |
| Main feedback | Builds and tests; fast and automatable | User reactions and evaluator ratings; slower and subjective | Execution-based evaluation scripts, but hard to verify state at each step |
| Common failure modes | Editing the wrong place; gaming the tests | Breaking character; drifting toward the user's tone | Clicking the wrong target or using stale state; mistaking an attempted action for an effective one; stopping too soon |
| Harness focus | Context, tools, and verification | Persona specification, memory, and drift monitoring | Observation assembly, channel selection, and state verification |

Seen this way, CUA sits in an interesting place. Its final evaluation can be automated, as in coding, but individual steps don't tell you clearly whether you were right or wrong the way a test does. That is why almost all the 2026 work is filling in the action-by-action state layer: AX diffs, aligned before/after screenshots, explicit state tracking, and benchmarks for state transitions. They're all working toward the same thing: giving the harness, not just the model, a way to know what actually happened in that step.

<details markdown="1">
<summary>References and notes on evaluation setup</summary>

- Xie et al., **OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments**, 2024. Based on v2. The 72.36% and 12.24% are the human and best-model scores at publication. Later OSWorld-Verified scores are not directly comparable. [Paper](https://arxiv.org/abs/2404.07972v2)
- Agashe et al., **Agent S2: A Compositional Generalist-Specialist Framework for Computer Use Agents**, 2025. Based on v1. Arrows (↑) in parentheses indicate relative gains, not percentage points. [Paper](https://arxiv.org/abs/2504.00906v1)
- Qin et al., **UI-TARS: Pioneering Automated GUI Interaction with Native Agents**, 2025. Based on v1. OSWorld scores are given separately for 15- and 50-step settings. [Paper](https://arxiv.org/abs/2501.12326v1)
- Song et al., **CoAct-1: Computer-using Multi-Agent System with Coding Actions**, 2025. Based on v3. The 60.76% result is for the 150-step setting. [Paper](https://arxiv.org/abs/2508.03923v3)
- Zhang et al., **UFO2: The Desktop AgentOS**, 2025. Based on v2. The system targets Windows; the evaluation covers more than 20 real applications. [Paper](https://arxiv.org/abs/2504.14603v2)
- Wang et al., **Hybrid Computer Use: A Unified Programmatic, Semantic, and Visual Interface for General Agents**, 2026. Based on v1. Partial and Binary are separate metrics. The comparison is between interfaces used with the same model. [Paper](https://arxiv.org/abs/2610.41432v1)
- Hu et al., **ToolCUA: Towards Optimal GUI-Tool Path Orchestration for Computer Use Agents**, 2026. Based on v2. The evaluation benchmark is OSWorld-MCP, not OSWorld-Verified. [Paper](https://arxiv.org/abs/2605.12481v2)
- Yang et al., **GUI-HARVEST: Self-Improving GUI Agents through Evidence-Driven Harness Evolution**, 2026. Based on v1. Search: 80 tasks; Validation: 80; sealed Test: 201. Full includes Search tasks, and Validation scores inform promotion. The paper figure does not use a CC license, so the diagram here is an independent redraw. [Paper](https://arxiv.org/abs/2610.00948v1)
- Zhang et al., **Mage-VL-Cowork: A Full Training Recipe to Learn Hybrid Computer Use From Evolved Harnesses**, 2026. Based on v1. Teacher success is measured on the authors' own development set, using an LLM rubric. The student score of 66.0% is on OSWorld-Verified at 50 steps. [Paper](https://arxiv.org/abs/2610.40747v1)
- Zhu et al., **Benchmarking General Mobile Assistants in Challenging Real-World Scenarios (GMA)**, 2026. Based on v1. All the ablation figures cited here are for Qwen3.7-Plus alone. [Paper](https://arxiv.org/abs/2608.27477v1)
- Pillai et al., **Desktop-Delta Bench: Do Computer-Use Models Understand Desktop GUI Transitions?**, 2026. Based on v2. This is an offline, step-level diagnostic benchmark, not a test of end-to-end success. [Paper](https://arxiv.org/abs/2607.26041v2)
- Chen et al., **Securing Computer-Use Agents: A Unified Architecture-Lifecycle Framework for Deployment-Grounded Reliability**, 2026. Based on v1. A survey framework; the paper does not report new experiments. [Paper](https://arxiv.org/abs/2605.07110v1)

</details>
