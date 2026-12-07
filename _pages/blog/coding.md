---
layout: "research-note"
title: "Coding"
permalink: "/blog/agent-harness-coding/"
blog_part: 1
original_created: "2026-07-21"
english_published: "2026-12-07"
blog_summary: "Two loops: completing a coding task and improving the harness across tasks."
---

* TOC
{:toc}

## Classifying the harness

A coding agent works in two connected loops:

- **The inner task loop** uses several local harnesses to complete one concrete coding task.
- **The outer harness loop** maintains and improves the overall harness using the traces and results of multiple tasks.

In the inner loop, the harness provides search, context, tools, skills, an execution environment, and verification. The outer loop is more about asking whether those capabilities work well together and what needs to change.

---

## The inner loop: completing one coding task

### 1. Understand the task and fill in the requirements

- If the agent is missing information it can objectively look up, it can keep searching with tools.
- If what's missing is the expected behavior, output format, a design preference, or a decision about risk, that's where a person needs to step in.

A few ways people can intervene in coding:

1. **Intervene during the task.** Give the agent a piece of judgment or direction while it's working, such as naming the file where the problem is or showing the expected output format. That helps it find the right path sooner. See [Ambig-SWE (Vijayvargiya et al., 2025)](https://arxiv.org/abs/2502.13069).

{% include blog-figure.html file="coding-ambig-swe.png" caption="Vijayvargiya et al., Ambig-SWE, interactive and non-interactive agents" source="https://arxiv.org/abs/2502.13069" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

2. **Make it a choice, not a fill-in-the-blank.** This reduces the effort it takes to give feedback and gives the system a clearer record of what the user chose. It's a bit like picking an option in Codex plan mode. See [Training Proactive and Personalized LLM Agents (Sun et al., 2025)](https://arxiv.org/abs/2511.02208).

[View the original figure](https://arxiv.org/abs/2511.02208) · Sun et al., Training Proactive and Personalized LLM Agents, clarification choices

3. **Make collaboration fit the way people already work.** A coding agent can be brought into Slack or Feishu, for example. But you still need to decide where code, chat history, and execution results can go, and who can see them.

### 2. Find the files, functions, and source of the problem

- Locating the problem takes a mix of filesystem access, search, call relationships, and context engineering: understanding the hierarchy of the code and breaking it down. In **CodeScout** (Sutawika et al., 2026), the agent uses the filesystem and standard terminal tools to narrow its search.

{% include blog-figure.html file="coding-codescout.png" caption="Sutawika et al., CodeScout, code-localization task and feedback" source="https://arxiv.org/abs/2603.17829" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

- Look for the related tests and configuration, and work out what the change might affect.
  - **Tests:** Use filenames, references, test history, and dependencies to find relevant unit, integration, and regression tests. The steps for finding and running them can themselves become a skill. **NameRTS** (Wang et al., 2026), for instance, uses dependencies among code elements, name references, and tests to determine which tests a change might affect.
  - **Configuration:** Look at dependencies, environment variables, build configuration, containers, and CI. Configuration checks and environment reconstruction can be turned into skills for different stacks. **SWE-Cycle** (Guan et al., 2026) divides the full issue-resolution process into rebuilding the environment, editing the code, and generating validation tests.
  - **Scope of impact:**
    - **Before the edit:** This is closer to an informed guess; once the task context is reasonably complete, it relies mostly on the model's judgment.
    - **After the edit:** Check against comparable runs, including tests, results, feedback, and corrections. Here, the harness does most of the work.

### 3. Decide what needs to change and how

- **Scope:** Separate what must change, what could change, and what should stay untouched. Consider security, cost, and compatibility.
- **Approach:** If there are several implementations, compare the size of the change, compatibility, risk, test cost, and how hard it would be to back out. I'd choose **the smallest complete change you can verify**.
- Subjective design choices, changes to public interfaces, and high-risk edits still benefit from human judgment.

### 4. Write the code and run it

1. **Make the smallest changes the plan calls for.** Avoid unrelated refactors. Keep existing interfaces, structure, and style. [Agentless (Xia et al., 2024)](https://arxiv.org/abs/2407.01489) uses a Search/Replace format to produce local patches.
2. **Call tools and skills.**
   - Tools cover operations such as searching, reading, editing, shell access, and Git.
   - Skills make the steps for a recurring problem reusable and organize multiple tool calls.
   - For speed, some systems predict likely next actions ahead of time. **Speculative Actions** (Ye et al., 2025) uses a faster model to predict and speculatively execute actions the agent may take next, reducing end-to-end delays from serial interactions.
3. **Save state and be able to go back.** Keep a checkpoint or Git state when things are stable. If the edit fails, return to the last working version. The line between attribution (*why it failed*) and recovery (*how to get back*) can be blurry, but it matters.

---

### 5. Test, verify, and fix

1. **The code itself:** formatting, types, compilation, logic, structure, unit tests, and regression tests.
2. **The running app:** whether interaction works, the end-to-end flow behaves as intended, and the UI looks right.
3. **Integration and deployment:** databases, Docker, GitHub, Vercel, third-party APIs, environment variables, CI, and so on.
4. **Security and privacy:** vulnerabilities, risky dependencies, leaked secrets, access controls, sandboxing, and audit trails.

{% include blog-figure.html file="05-securevibebench-evaluation.png" caption="SecureVibeBench, Figure 1: evaluation of generated code" source="https://arxiv.org/abs/2509.22097" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

5. **Problems that show up in the real environment:** empty responses, timeouts, concurrency issues, configuration differences, and external service failures.
6. **The loop after a failure:**

```txt
Find the failure
→ Work out whether it came from localization, design, code, tests, or the environment
→ Return to the relevant stage
→ Make a correction or roll back
→ Verify again
```

{% include blog-figure.html file="06-swe-cycle-fullcycle.png" caption="Guan et al., SWE-Cycle, Figure 1: issue resolution workflow" source="https://arxiv.org/abs/2605.13139" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

---

### 6. Review, deploy, and release

1. **Review:** Read the whole diff and check for unrelated edits, interface changes, missing tests, and risks. In **SWE-Cycle** (Guan et al., 2026), SWE-Judge combines static review of logic, assertions, and coverage with dynamic verification of behavior. Reviewing the change and running the tests give you different signals.
2. **Deploy:** Build → CI → staging → production verification → release. **Code as Agent Harness** (Ning et al., 2026) treats code as part of what agents use to reason, act, model the environment, and verify execution, including in collaborative and DevOps workflows.
3. **Protect the release:** Get approval for high-risk operations. Keep staged rollouts, feature flags, and a way to roll back.

---

### 7. Maintain the software and start the next task

The software still has to be maintained after the coding task is over. An agent may not be in a position to tell whether the software will succeed in the long run. Maintainability, compatibility, and ongoing cost are easy to miss if the task ends at “it works.”

---

## The outer loop: improving the harness from task results

{% include blog-figure.html file="07-harness-improvement-loop.png" caption="Original diagram from my notes: the outer harness-improvement loop" %}

The outer loop uses the traces, failures, and verification results produced by multiple inner-loop tasks to decide how the coding agent should improve.

### 1. Collect failure traces and identify their causes

- Collect inner-loop failures. Ask whether the weakness was in search, context, a tool, a skill, the verifier, permissions, or recovery. Compress long execution traces into evidence you can retrieve and compare.
  - [Agentic Harness Engineering (Lin et al., 2026)](https://arxiv.org/abs/2604.25850) compresses failure traces into retrievable evidence and compares what a harness change was supposed to do with what actually happens on the next round of tasks.

---

### 2. Maintain memory and skills

- Keep verified repository knowledge, user preferences, and ways to resolve recurring issues. Update, downgrade, or retire a skill based on results across tasks; it might be outdated, inconsistent, or too specific to reuse.
- Also separate general lessons you can carry across repositories from local knowledge that only applies to this one.

---

### 3. Edit, save, and roll back the harness

- Use the failure diagnosis to decide what to change: search, context, tools, skills, verification, permissions, or recovery.
- Save the harness at stable points so every change can be traced and undone. If a modification doesn't help, return to the last stable version rather than stacking more changes on a bad one.
  - [Agentic Harness Engineering (Lin et al., 2026)](https://arxiv.org/abs/2604.25850) records each harness change as a separate Git commit, tracks its effect with file-level diffs, and rolls it back when it fails to help.

---

### 4. Check the harness for regressions

- After changing the harness, rerun regressions to make sure the fix didn't break another kind of task. Compare task success, token use, latency, tool calls, and failure categories before and after. Is it actually a broader improvement, or did it just help one task or benchmark?
- If the result doesn't match what you expected, diagnose it again and either revise the change or roll it back.
