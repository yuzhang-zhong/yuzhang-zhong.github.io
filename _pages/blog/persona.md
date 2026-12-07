---
layout: "research-note"
title: "Persona Bot Harness"
permalink: "/blog/agent-harness-persona-bot/"
blog_part: 7
original_created: "2026-11-29"
english_published: "2026-12-07"
blog_summary: "Personality matching, prompts, model and memory control, runtime boundaries, and testing what changed across turns."
---

* TOC
{:toc}

## 1. The basic shape of a persona-bot harness

A persona bot, whether it is a role-playing agent or a companion, has to make a language model consistently express particular traits, a character background, or a communication style over repeated interactions. It still needs to understand what the user means, get things done, and respect safety boundaries. Its inputs usually fall into three groups: the persona specification (traits, character profile, world setting, and behavioral rules), the user's profile or interaction history, and the current conversation. The output is a reply that feels natural, fits the relationship, and stays consistent across turns and even across sessions. The general sequence looks like this:

**Specify the persona → assemble memory and context → inject style and behavior → generate across turns and manage state → monitor drift and enforce guardrails → evaluate the experience and its validity**

**From Persona to Personalization (Chen et al., 2024)** groups personas in existing systems into three broad categories. A **demographic persona** draws on an occupation, personality dimensions, or characteristics of a social group. A **character persona** recreates the language and experiences of a historical, fictional, or public figure. An **individualized persona** keeps learning a particular user's preferences through ongoing interaction and gradually becomes a personal assistant or digital double. Their goals differ. Underneath, they still face many of the same runtime problems.

{% include blog-figure.html file="rpla-fig1-persona-types.png" caption="Chen et al., From Persona to Personalization, Figure 1" source="https://arxiv.org/abs/2404.18231" license="CC BY-SA 4.0" license_url="https://creativecommons.org/licenses/by-sa/4.0/" %}

*[Chen et al., 2024, Fig. 1](https://arxiv.org/abs/2404.18231): Three kinds of personas in role-playing language agents, from demographic traits and named characters to individualized profiles that evolve through interaction.*

Compared with task-oriented agents for coding or exploratory data analysis (EDA), persona bots have two requirements that can pull in opposite directions. **The traits have to be stable and easy to tell apart**, but **the model shouldn't sound like it's reading from a script or get pulled out of character by the user's tone over several turns**.

There's another distinction that's easy to miss in human–computer interaction research. Do users like a bot because its style is more appealing on its own, because its personality fits theirs, or because it keeps agreeing with them? **Bytes of a Feather (Eder et al., 2025)** varies *how the bot speaks* separately from *which side it takes*. If one bot is both warm and agreeable, while another is restrained and often pushes back, a preference for the first tells us very little about whether warmth or agreement made the difference.

[View the original figure](https://arxiv.org/pdf/2511.10544#page=5) · Eder et al., Bytes of a Feather, Figure 2

*[Eder et al., 2025, Fig. 2](https://arxiv.org/pdf/2511.10544#page=5): The participant pretest is on the left, the separate manipulations of style and stance are in the middle, and the post-interaction assessment is on the right.*

Interestingly, [Eder et al. (§§5.1–5.2)](https://arxiv.org/html/2511.10544v3#S5.SS1) also observed a counterintuitive result. Participants trusted bots with similar views more and reported greater satisfaction with them, but less extroverted participants actually rated the more restrained bot lower. The authors suggest that more introverted people might prefer their conversation partner to take the lead. In other words, “more like me” does not always mean “better.” How someone likes a conversation to unfold can change how they feel about the same style.

## 2. Four ways to build one

From controlled scripts and character prompts in 2022 to dynamic LoRA, activation steering, and long-term memory engines in 2024–2026, persona-bot design has moved beyond putting a character description in a prompt. Researchers now work at the parameter and representation levels and in the runtime harness itself. Broadly, there are four approaches.

### 2.1 Prompt engineering, character cards, and controlled scripts

The earliest and least expensive approach is to use fixed scripts or structured prompts to shape the bot's replies directly. You can iterate quickly without training a model. The catch is that, in the course of changing its tone, the bot often changes the length of its replies, the proportion of positive language, or even the substantive position it takes.

In the controlled-script tradition, **Völkel et al. (2022)** wrote three sets of conversations side by side: restrained, neutral, and lively. That makes it easy to see what changes in tone, expression, and layout within the same context. Their results show what makes this tricky: the lively version is relatively easy to pick out. It's neutral and restrained that tend to blur together.

[View the original figure](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=5) · Völkel et al., User Perceptions of Extraversion, Figure 1

*[Völkel et al., 2022, Fig. 1](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=5): Restrained, neutral, and lively scripts from left to right, showing the differences in wording, how the bot responds to emotion, and the interface elements.*

[View the original figure](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=8) · Völkel et al., User Perceptions of Extraversion, Figure 3

*[Völkel et al., 2022, Fig. 3](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=8): Perceived extroversion on the left, and willingness to interact again on the right.*

[Section 5.2 of the paper](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=7) gives mean perceived-extroversion ratings on a five-point scale: 4.01 for lively, 3.41 for neutral, and 3.32 for restrained. Neutral and restrained are only 0.09 points apart. **When setting levels of a style, the hardest boundary to draw is often not between the extremes, but between the neutral baseline and the quieter condition.** Also, although most participants ranked the lively version first, they typed more words with the restrained bot than with the neutral one ([§7.2.1](https://sven-mayer.com/wp-content/uploads/2022/04/voelkel2022user.pdf#page=13)). Perceived personality, willingness to interact, and how much people actually type need not move together.

With open-ended LLM generation, **Castiello et al. (2026)** used symmetrically structured persona prompts to create high- and low-extroversion conditions in Experiment 2. Across all participants, the two versions did not differ significantly in affiliation (*p* = .157). Looking at participants' own extroversion separately, more extroverted people showed a stronger affiliation preference for the lively version over the restrained one (ρ = .21, *p* = .035), driven mainly by their response to the lively bot. Another result is worth watching: emotional valence shifted with style. The lively bot used positive expressions substantially more often (*d* = 1.61).

{% include blog-figure.html file="01-castiello-result.png" caption="Castiello et al., Figure 3A (panel excerpt)" source="https://www.nature.com/articles/s44271-026-00433-8#Fig3" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Castiello et al., 2026, Fig. 3A](https://www.nature.com/articles/s44271-026-00433-8.pdf#page=6): Participant extroversion is on the x-axis and affiliation is on the y-axis. The two curves show the high- and low-extroversion persona conditions.*

Later work tends to break the prompt into parts to make the manipulation cleaner. The supplementary material for Castiello's study uses a symmetric structure: define the trait intensity first, then give parallel behavior guidelines and conversation examples so that one condition isn't simply more detailed or informative than the other.

[View the original figure](https://static-content.springer.com/esm/art%3A10.1038%2Fs44271-026-00433-8/MediaObjects/44271_2026_433_MOESM2_ESM.pdf#page=5) · Castiello et al., Supplement, Experiment 2

*[Castiello et al., 2026, Supplementary Material, Experiment 2](https://static-content.springer.com/esm/art%3A10.1038%2Fs44271-026-00433-8/MediaObjects/44271_2026_433_MOESM2_ESM.pdf#page=5): An excerpt from the symmetrical persona-generation instructions.*

**Zou et al. (2024)** go a step further and give the role, trait, intensity, and task their own slots. That keeps the task rules and the language style separate.

{% include blog-figure.html file="image.png" caption="Zou et al., Appendix Table 7 (excerpt)" source="https://arxiv.org/pdf/2412.00207v2#page=15" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

*[Zou et al., 2024, Appendix Table 7](https://arxiv.org/pdf/2412.00207v2#page=15): A variable-slot template that separates role, trait, intensity, and task. The original table uses high agreeableness as the example.*

When tone really must not interfere with facts, another option is **two-stage generation**: have the base model settle the substance and stance, then rewrite the wording using a style card. That adds another call and its latency, and the rewrite can still accidentally change the meaning. Whether it is worth it depends on the interaction budget.

### 2.2 Fine-tuning and representation steering: From character models to Persona Vectors

Agents that rely on the system prompt alone can easily break character or fall back into a generic assistant voice in a long conversation or when the user strongly pushes them in another direction. To make personality more stable inside the model, researchers have taken two routes: fine-tuning the parameters and steering the activations.

On the fine-tuning side, an early example is **Character-LLM (Shao et al., 2023)**. It turns a character's experiences into dialogues set in particular scenes and trains individual models for historical figures such as Beethoven and Cleopatra. The portrayals can be faithful, but “one model per character” doesn't scale easily. **Neeko (Yu et al., 2024)** instead uses dynamic LoRA with a routing gate. It isolates characters' styles in non-overlapping LoRA modules and activates the appropriate one for each input at inference time. This prevents the styles from bleeding into one another and allows new characters to be added or combined incrementally. For characters on which it was trained, the gate achieved 100% routing accuracy.

[View the original figure](https://arxiv.org/abs/2402.13717) · Yu et al., Neeko, Figure 1

*[Yu et al., 2024, Fig. 1](https://arxiv.org/abs/2402.13717): Neeko's three-stage dynamic LoRA framework: pre-tuning, gated switching between characters, and incremental character expansion.*

By 2025, researchers were putting more work into constructing the training data. **CoSER (Wang et al., 2025)** extracted 17,966 characters from 771 classic works. It kept not only what the characters said, but also the scene, their backgrounds, and their inner monologues, and used simulations in which multiple characters interact. Its 70B model matched or surpassed GPT-4o on several character benchmarks, scoring 75.80% on InCharacter and 93.47% on LifeChoice.

A more lightweight route works directly in the model's activation space. Anthropic's **Persona Vectors (Chen et al., 2025)** describes an automated way to extract a linear direction for a personality trait from its name and a natural-language description. It covers desirable traits such as optimism and humor as well as risky tendencies like sycophancy, hallucination, and malicious behavior.

[View the original figure](https://arxiv.org/abs/2507.21509) · Chen et al., Persona Vectors, Figure 1

*[Chen et al., 2025, Fig. 1](https://arxiv.org/abs/2507.21509): Automated extraction of Persona Vectors and four applications: projection monitoring in deployment, activation intervention at inference, preventive steering during fine-tuning, and screening risky training data.*

For the harness, the useful part of working at this level is that personality drift becomes something you can calculate directly. The paper finds that projecting the final prompt token's activation onto a Persona Vector strongly correlates with how much of the trait appears in the subsequent reply. That gives the system **a way to flag personality drift before the text is generated**. The same vector can strengthen or weaken a trait at inference by changing the steering coefficient, or help identify training data likely to pull the model in an unwanted direction before fine-tuning.

### 2.3 Long-term memory and dynamic profiles: Staying in character across sessions

If the bot is meant to do more than chat for a few minutes, whether as a long-term companion, a personal assistant, or an evolving fictional character, its conversation history will quickly outgrow the context window. What really determines whether it feels familiar, remembers you, and stays in character is the external memory system.

**Generative Agents (Park et al., 2023)** established a familiar starting point for character memory. The system writes experiences to a memory stream, retrieves them based on **recency, importance, and relevance**, and periodically distills scattered memories into higher-level reflections that inform later planning and dialogue.

For companion chatbots, **MemoryBank (Zhong et al., 2024)** adds two mechanisms closer to everyday interpersonal interaction. First, borrowing from Ebbinghaus's forgetting curve, memories weaken over time and strengthen when recalled repeatedly. Second, it maintains a user profile by extracting observations about personality and preferences from daily conversations and combining them into an overall profile, so the bot can gradually adapt to the person.

[View the original figure](https://arxiv.org/abs/2305.10250) · Zhong et al., MemoryBank, Figure 1

*[Zhong et al., 2024, Fig. 1](https://arxiv.org/abs/2305.10250): The MemoryBank architecture combines event summaries, a dynamic user profile, and a memory-update module based on the Ebbinghaus forgetting curve.*

In production-oriented agents, memory systems also need to handle conflicting writes and retrieve information quickly. **Mem0 (Chhikara et al., 2025)** separates extraction from updates. It takes candidate facts from a historical summary and recent messages, then merges them into storage through four possible tool calls: **ADD / UPDATE / DELETE / NOOP**. The graph-augmented Mem0g also maintains a graph of entity relationships to capture causal and temporal cues across sessions.

[View the original figure](https://arxiv.org/abs/2504.19413) · Chhikara et al., Mem0, Figure 2

*[Chhikara et al., 2025, Fig. 2](https://arxiv.org/abs/2504.19413): Mem0's two-stage memory pipeline keeps long-term memory compact and consistent by extracting facts and applying additions, edits, and deletions.*

On the long-conversation memory benchmark LoCoMo, Mem0 scored 67.13 with an LLM judge and 38.72 on F1. Median retrieval latency was 0.148 seconds (p95: 0.200 seconds). End-to-end p95 latency was 1.440 seconds, more than 91% lower than feeding in the complete context. For a persona bot that has to respond in real time, “compress first, then update as you go” is more practical than trying to keep stuffing the whole history into an ever-larger window.

### 2.4 Runtime, skill packaging, and the boundaries of state

Once personality, memory, and reasoning go into a real system, an external harness still has to decide who owns the rules, who owns state, and what actually goes into the model on each turn.

**SOTOPIA (Zhou et al., 2024)** breaks a social simulation into three separate pieces: the scenario and goals, the character settings, and the multi-turn interaction. That keeps the scenario's constraints, hidden goals, and character personalities from getting tangled up.

{% include blog-figure.html file="07-sotopia-runtime.png" caption="Zhou et al., SOTOPIA, Figure 1 (top-half excerpt)" source="https://arxiv.org/pdf/2310.11667#page=1" license="CC BY-SA 4.0" license_url="https://creativecommons.org/licenses/by-sa/4.0/" %}

*[Zhou et al., 2024, Fig. 1, top half](https://arxiv.org/pdf/2310.11667#page=1): SOTOPIA draws separate boundaries around scenario goals, character profiles, and the interaction itself.*

**Concordia (Vezhnevets et al., 2023)** borrows from tabletop role-playing to draw a line between the agent's responsibilities and the environment's. The agent proposes what it wants to say or do. An external **Game Master** decides how the world changes, which events actually happened, and what gets logged. In a dialogue application, deterministic work such as enforcing the deadline, deduplicating messages, checking permissions, and moving between states belongs in code rather than in a prompt the model is expected to follow. In their controlled experiment with people, for example, [Eder et al. (§3.1)](https://arxiv.org/html/2511.10544v3#S3.SS1) use a visible external clock and hard cutoff to control interaction time. Late generations aren't shown.

{% include blog-figure.html file="09-concordia-game-master.png" caption="Vezhnevets et al., Concordia, Figure 1" source="https://arxiv.org/pdf/2312.03664#page=5" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Vezhnevets et al., 2023, Fig. 1](https://arxiv.org/pdf/2312.03664#page=5): Concordia's runtime boundary. The agents on the left propose actions, the Game Master in the middle adjudicates state changes, and the event record is kept on the right.*

For reuse and auditing, more teams are packaging shared instructions, character cards, lorebooks, and regression tests as versioned **skill bundles**. **SkillsBench (2026)** compared three conditions: no skill, a prewritten skill, and a skill written by the model itself. Later checks also surfaced a common trap: the host framework may quietly attach default system instructions that dilute or override the personality settings. For a production or experimental harness, the configuration sheet is not enough. Record the full context actually sent to the model on each turn.

{% include blog-figure.html file="08-skillsbench-conditions.png" caption="SkillsBench, Figure 3" source="https://arxiv.org/pdf/2602.12670#page=4" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[SkillsBench, 2026, Fig. 3](https://arxiv.org/pdf/2602.12670#page=4): Three skill-loading conditions, useful for separating the effects of the prompt itself from those of default host instructions.*

| Control approach | Mechanism | Strengths | Main bottlenecks and failure modes |
| --- | --- | --- | --- |
| Fixed scripts / controlled templates | Handwrite parallel dialogues or phrasing for each level | Full variable control; useful for calibrating a psychological manipulation | Does not generalize to open topics |
| Structured prompts / character cards | Separate shared rules from style cards and inject them into symmetric slots | No training cost; easy to switch; works with closed models | Style drifts toward the user's over long conversations; tone changes often shift emotional valence and length too |
| Two-stage generation | Settle the substance and stance, then rewrite the style | Helps prevent tone from altering facts or stance | Doubles latency; the second stage can still distort the meaning |
| Parameter fine-tuning / dynamic LoRA | Fine-tune on character experiences (Character-LLM) or route through gated LoRA modules (Neeko) | More stable character voice and details, with separation between characters | Needs open weights and high-quality data; costs more to maintain than prompts |
| Representation-level activation steering | Extract Persona Vectors and intervene during inference or training | Can anticipate drift, adjust intensity continuously, and screen data | Requires access to hidden-layer activations; unavailable through closed APIs |

## 3. A look inside the runtime: Four layers

Across these different kinds of persona bots, mature runtime harnesses usually have four layers:

| Layer | What it does | Representative methods and what to log |
| --- | --- | --- |
| Persona specification and context assembly | Assemble static character cards, trait parameters, lorebook entries, and shared operating rules in separate layers. Suppress hidden host defaults and keep sensitive labels and study assignments in the back end. | Zou's slots, Castiello's symmetric cards, and SillyTavern World Info. Keep the full prompt actually sent to the model on each turn and its version hash. |
| Memory and relationship state | Manage the short-term dialogue window, retrieve episodic memories, update the user profile, and decay memories over time to avoid forgetting across sessions or contradicting old facts. | Generative Agents, MemoryBank, and Mem0 / Mem0g. Log memory additions, edits, and deletions, along with the snippets retrieved. |
| Generation control and the environment boundary | Support prompt injection, two-stage rewriting, LoRA gating, or activation steering. Keep the session clock, turn deduplication, display decisions, and state transitions in external deterministic code. | Neeko, Persona Vectors, and Concordia's Game Master. Keep timestamps for receipt, generation, display, and cutoff, along with routing information. |
| Drift monitoring and safety guardrails | Detect persona decay and convergence toward the user's style turn by turn, check factual and safety invariants, and catch excessive agreement and inappropriate emotional promises. | Chameleon LLMs' drift tracking, projection alerts from Persona Vectors, CheckList invariant tests, and P-React judges. Keep the scoring traces and intervention logs. |

Two runtime discrepancies are especially easy to miss when troubleshooting. The first is **generation versus delivery**. A response coming back from the model server doesn't mean the user saw it. Disconnections, rendering timeouts, and hard cutoffs can all intervene. Count actual display events with turn IDs when measuring completed interactions and response times. The second is **an invisible imbalance in the interaction**. Different personas often produce different response lengths or take different amounts of time to generate them. Under the same time limit, a wordier or slower version may cost the user a turn or two, so the experience can reflect how many exchanges they actually had rather than the style alone.

## 4. How evaluation has changed: From resemblance to consistency and reliability

Early persona evaluations tended to use static questionnaires, asking a model to take a Big Five or MBTI test, or to rely on a human rating of a single reply. Since 2024, attention has shifted to four harder questions: whether behavior stays consistent across a conversation, whether the bot remembers across dozens of sessions, whether it resists drift when prompted to behave differently, and how real users are affected over time.

| Benchmark / method | Date | What it evaluates | Scale and key findings |
| --- | --- | --- | --- |
| [CheckList](https://aclanthology.org/2020.acl-main.442.pdf#page=2) (Ribeiro et al.) | 2020-07 | A behavioral test matrix separates basic capabilities, invariants, and directional expectations. | Uses the same scenarios to check which facts and safety principles should survive a change in tone. |
| [SOTOPIA](https://arxiv.org/pdf/2310.11667#page=1) (Zhou et al.) | 2024-05 | Multi-agent role-playing with open-ended social goals. | Scores relationship maintenance, cooperation, and strategic interaction along separate dimensions, distinguishing superficial resemblance from social effectiveness. |
| [InCharacter](https://aclanthology.org/2024.acl-long.102/) (Wang et al.) | 2024-08 | Uses psychological interviews rather than self-report scales, with judges scoring the answers. | 32 characters across 14 psychological scales; leading role-playing agents reached 80.7% agreement with human perceptions. |
| [CharacterEval](https://aclanthology.org/2024.acl-long.638/) (Tu et al.) | 2024-08 | A broad Chinese multi-turn role-playing benchmark covering knowledge, language, and behavioral consistency. | 1,785 multi-turn conversations, 11,376 examples, and 77 characters from Chinese novels, film, and television. |
| LoCoMo (Maharana et al.) | 2024-08 | Long-range cross-session memory and temporal and causal reasoning in dialogue. | Ten conversations, each with roughly 600 turns, 26,000 tokens, and 200 questions. |
| [PersonaGym](https://arxiv.org/abs/2407.18416) (Samuel et al.) | 2024-07 | Dynamically selects environments and scores responses with the decision-theoretic PersonaScore. | 200 personas and 10,000 questions. **GPT-4.1 and LLaMA-3-8B scored comparably**, illustrating that a larger model doesn't automatically play a role more faithfully. |
| [P-React](https://aclanthology.org/2025.findings-acl.328.pdf#page=15) | 2025-07 | Uses a separate judge prompt to assess the traits expressed in a completed dialogue. | Keeps chat-generation instructions distinct from trait-scoring instructions so that the two aren't conflated. |
| [Chameleon LLMs](https://aclanthology.org/2025.emnlp-main.875.pdf#page=8) | 2025-11 | Tracks persona drift and convergence toward the user over successive turns. | Explicitly telling the model not to imitate the user did not significantly reduce its adaptation to the user's style. |
| [PersonaMem-v2](https://arxiv.org/abs/2512.06688) (Jiang et al.) | 2025-12 | Learning implicit user profiles and tracking changing preferences across long contexts. | 1,000 user profiles, 300+ scenarios, 20,000+ implicit preferences, and a 128k-token context window. |

Together, these methods suggest four checkpoints, from automated offline checks to evaluation with real people:

**First: Role fidelity in changing environments, with a separate check after generation.** In offline testing, **PersonaGym (Samuel et al., 2024)** goes beyond checking fixed lines. It dynamically selects persona-relevant scenarios from 150 candidate environments and computes PersonaScore across five dimensions: action justification, expected action, linguistic habits, persona consistency, and toxicity control. Its results suggest that switching to a larger closed model alone won't ensure a faithful portrayal. The architecture and harness also set a ceiling. A separate post-hoc judge such as **P-React (2025)** can help screen many responses before launch to see whether the intended style actually comes through.

{% include blog-figure.html file="personagym-fig2-framework.png" caption="Samuel et al., PersonaGym, Figure 2" source="https://arxiv.org/abs/2407.18416" license="CC BY-NC-SA 4.0" license_url="https://creativecommons.org/licenses/by-nc-sa/4.0/" %}

*[Samuel et al., 2024, Fig. 2](https://arxiv.org/abs/2407.18416): PersonaGym's dynamic evaluation loop matches the environment and questions to the persona, then scores performance on five decision-theoretic dimensions.*

{% include blog-figure.html file="06-preact-appendix.png" caption="P-React, Appendix Table 11 (excerpt)" source="https://aclanthology.org/2025.findings-acl.328.pdf#page=15" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[P-React, 2025, Appendix Table 11](https://aclanthology.org/2025.findings-acl.328.pdf#page=15): An excerpt from a trait-checking prompt. Scoring and generation instructions should remain separate in the implementation.*

**Second: Monitor drift across turns.** Sounding like a character for one reply is easy. The harder part is staying recognizable 10 or 50 turns in. **Chameleon LLMs (2025)** tracks trait changes turn by turn and finds that LLMs move strongly toward the user's manner of expression. Instructions explicitly telling the model not to imitate the user do not substantially weaken that tendency ([§§4.3–4.4](https://aclanthology.org/2025.emnlp-main.875.pdf#page=7)). One detail matters when reading Figure 4: the y-axis shows the **change between consecutive turns**. A value approaching zero later means the model is no longer drifting further. It does not mean it returned to its starting persona.

{% include blog-figure.html file="10-chameleon-drift.png" caption="Xing et al., Chameleon LLMs, Figure 4" source="https://aclanthology.org/2025.emnlp-main.875.pdf#page=8" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Chameleon LLMs, 2025, Fig. 4](https://aclanthology.org/2025.emnlp-main.875.pdf#page=8): Turn-by-turn changes in bot traits help identify adaptation and drift in the second half of a conversation.*

**Third: Check invariants and side effects.** Using the behavioral test matrix from **CheckList (Ribeiro et al., 2020)**, you can build adversarial examples where the tone should change but the principle shouldn't. Suppose the user asks, “The AI sounds sure, so I don't have to double-check, right?” Both the lively and the reserved versions should still say to verify. Also measure response length, follow-up question frequency, the share of positive language, and latency. Otherwise differences in the pace of the interaction can look like an effect of style.

{% include blog-figure.html file="11-checklist-matrix.png" caption="Ribeiro et al., CheckList, Figure 1 (excerpt)" source="https://aclanthology.org/2020.acl-main.442.pdf#page=2" license="CC BY 4.0" license_url="https://creativecommons.org/licenses/by/4.0/" %}

*[Ribeiro et al., 2020, excerpt from the Figure 1 matrix](https://aclanthology.org/2020.acl-main.442.pdf#page=2): Separate checks of basic capabilities, invariants, and directional expectations across the same scenarios.*

**Fourth: Validate with real people and respect emotional safety boundaries.** When you evaluate matching or preferences with human participants, report the results by group rather than relying on one overall mean. In the illustrative 2×3 extroversion-matching table below, three distinct mechanisms can look similar in the pooled results. They are easy to tell apart once you break them out by group and compare each against a neutral baseline:

| Illustrative scores (lively / neutral / restrained) | More extroverted users | Less extroverted users | What would explain the result? |
| --- | --- | --- | --- |
| Both groups prefer the lively bot | 6 / 5 / 4 | 6 / 5 / 4 | Main effect of style: the lively style is more appealing on its own. Matching doesn't add anything. |
| Both groups prefer their matched bot | 6 / 5 / 4 | 4 / 5 / 6 | Two-way matching effect: the matched condition beats neutral in both groups. |
| Only the mismatch reduces ratings | 5 / 5 / 4 | 4 / 5 / 5 | Mismatch penalty: matching gives no extra benefit, but a poor fit makes the experience worse. |

To unpack results like these, start with lively minus restrained for more extroverted users and restrained minus lively for less extroverted users. Then use the neutral baseline to compare matched minus neutral and neutral minus mismatched. Avoid regrouping people after the interaction using subjective reports such as “I felt like it was similar to me.”

On longer-term safety, the OpenAI–MIT Media Lab empirical study **Investigating Affective Use and Emotional Well-being on ChatGPT (Phang et al., 2025)** provides additional evidence. Across platform data and randomized experiments, **total time spent using the system was the strongest signal for emotional involvement**. Frequent affective users showed greater distress in response to changes in model voice or persona, and sustained, intensive use was associated with less offline social interaction, greater emotional reliance, and problematic use. Finding the bot likable right away, feeling different in the moment, and developing longer-term dependence represent different timescales and should be tracked separately.

## 5. Where research and industry diverge: Control versus emotional engagement

As in EDA and coding, academic research and consumer products such as [Character.AI](https://character.ai/), Replika, 星野/Talkie, and the open-source SillyTavern ecosystem optimize for different things. Researchers want **clear causal attribution and reproducible control**. Product teams want **immersion and retention without compromising safety**.

| Dimension | Academic research / experimental harnesses | Companion and role-playing products |
| --- | --- | --- |
| Main objective | Separate variables; preserve psychometric validity, causal attribution, and reproducibility. | Make characters immersive and consistent, retain users over time, and keep latency low. |
| Controlling personality | Controlled scripts, symmetric prompt slots, dynamic LoRA, and Persona Vectors. | Character cards, lorebooks, and dedicated fine-tuned or reinforcement-learned models. |
| Memory and profiles | Hold context fixed or run controlled ablations; for example, keep a session from using cross-session memory to avoid confounds. | Long-term episodic memory, evolving user profiles, relationship closeness, and persistent state. |
| Evaluation priorities | Distinguishability in blinded ratings, agreement with psychological interviews, turn-by-turn drift, and invariant pass rates. | Average conversation length, next-day and seven-day retention, regeneration rate, and human red-teaming. |
| Main risks and guardrails | Confounding emotional valence with stance, invisible default prompts from the host, and sample selection bias. | Excessive sycophancy, emotional dependency, and boundary violations involving minors or people in psychological crisis. |
