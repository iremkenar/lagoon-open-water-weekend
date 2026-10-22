# How this was built

The project's process can be defined as "human-orchestrated, AI-implemented development". It is not vibe coding: every slice had a written plan, approval before any code, tests first, an independent review and manual checks.

As an open water swimmer who participated in many competitions, I have decided to execute the idea and theme of an open-water swimming weekend with a CMS side for the organizers.

I defined the goals and the acceptance criteria, settled the architecture, product, design and risk decisions, and approved and amended the specification. I set the technology brief, the list of technologies I wanted to demonstrate (listed under [Technologies](../README.md#technologies) in the README). Claude chats acted as planner: I reviewed every plan together with them, and they drafted the prompts I gave to Claude Code. Claude Code wrote the code and tests, test-first, one small slice at a time.

## Who did what

| Area | Me | AI |
| --- | --- | --- |
| Idea and theme | As an open water swimmer who participated in many competitions, I had the idea of an open-water swimming weekend with a CMS side for the organizers | None |
| Technologies | Set the technology brief, the list of technologies to demonstrate (listed under [Technologies](../README.md#technologies) in the README), provided and approved the specific libraries | Compared options and recommended the specific libraries |
| Specification | Defined the goals, the topics to demonstrate and the acceptance criteria, settled its decisions, and approved and amended it | A Claude chat helped draft and refine its text |
| Architecture and decisions | Settled the architecture, product, design and risk decisions, and corrected plans before approving them | The planner proposed options and trade-offs; Claude Code recorded approved decisions as records in `docs/decisions/` |
| Planning loop | Reviewed every plan together with the planner chats, and approved every plan and every prompt before any code was written | Claude chats reviewed plans with me and drafted the prompts for Claude Code |
| Code and tests | Reviewed plans, ran the tests, read the results | Claude Code wrote the code and tests, test-first, one small slice at a time |
| Design | Directed the visual design from screenshots: the reference sites, palette, fonts, crops, overlay strength and the header, provided all photos with sources | Proposed layouts and built the components and pages |
| Review and checks | Decided which findings to fix, ran the tests and checked the results by hand | A separate reviewer subagent checked each slice |
| Hosting | Did the Vercel and Render dashboard steps, set up and checked the hosted demo by hand, and sent back the logs | Helped diagnose the logs |
| Toolkit | Specified it and set its rules (what stays private, code conventions, short logs, cost tracking), and approved every change | A Claude chat drafted it and Claude Code maintained it |
| Scope | Held the scope: kept what I wanted, cut the rest, and had the test suite streamlined | Proposed many extra tests and documents |

## The toolkit

I specified a reusable toolkit for AI-assisted work, kept outside this repository so it can be used on other projects: custom commands, a skill, hooks, subagents and privacy rules. I set its rules (what stays private, code conventions, short logs, cost tracking) and approved every change; a Claude chat drafted it and Claude Code maintained it. Each slice started with a planning command and its skill, which produced a plan I reviewed and approved. Other commands wrote the decision records, diagrams and docs, a short development log, and a pre-push check for private material. It made the process repeatable.

| Part | Use |
| --- | --- |
| /new-topic | Starts each slice with a plan from the specification, reviewed and approved before any code |
| /decision, /diagram, /tech-doc, /capture | Write decision records, diagrams, technical docs and screenshots |
| /devlog | Adds a short development log entry |
| /leak-check | Scans tracked files and commit messages for private material before every push |
| /usage-report | Reads session transcripts for time and token use, for a cost log |
| /explain | Writes private learning notes |
| A skill | A reusable instruction set that a command loads: the planning steps behind /new-topic |
| Subagents | A reviewer that checked each slice, and a test writer |

Hooks guarded secrets, limited the formatter to project files, and stopped private notes from being committed.

## How each slice was checked

Every slice had a plan, approval, tests first, review and manual checks. I approved each plan before any code was written, a separate reviewer subagent checked each slice, and I ran the tests and checked the results by hand. I directed the visual design from screenshots: the reference sites, palette, fonts, photos, crops, overlay strength and the header. I also set up and checked the hosted demo on Vercel and Render by hand, from the dashboard steps to the logs.

## Scope and decisions

I also held the scope. The planner proposed many extra tests and documents; I kept what I wanted and cut the rest, and the test suite was streamlined along the way.

AI tools make mistakes: the tests, reviews and manual checks existed to catch them.

All decisions are recorded in [docs/decisions/](decisions/).

I tracked hours and costs privately during the work, from usage reports and status-line readings. These figures are approximate and are not part of this repository.
