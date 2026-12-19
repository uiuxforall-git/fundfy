# Fundfy frontend

Standalone, no build step. Open `index.html` or serve statically. Set the model-server URL + key in the top bar; without it, labeled builtin-template fallbacks run locally. Data persists in localStorage. No commercial API — generation runs on your self-hosted fine-tuned Qwen3-14B when connected.

## Voice (talk and execute)

A persistent voice dock sits at the bottom of every workspace. Tap the mic (Chrome/Edge — Web Speech API `SpeechRecognition`; other browsers get an honest unsupported message and everything still works by click/text). Replies are spoken via `speechSynthesis`, with a Voice replies toggle and Stop button.

Commands execute real actions, with spoken confirmation:

- "Analyse my startup" — runs co-founder analysis, speaks readiness + gaps
- "Run the workflow" — opens the canvas, executes node by node, creates dated tasks
- "Create a task to … tomorrow" — adds the task to Execution
- "Start a mock meeting" — voice investor simulation (below)
- "Show events" / "Show investors" / "Readiness" / "What are my next actions"
- "Generate a business plan / pitch deck / executive summary"
- Navigation: "open profile / networking / documents / dashboard / workflow …"

## Connected flow

The dashboard shows the live pipeline — Founder Profile → AI Analysis → Readiness → Training → Investors & Network → Events & Applications → Documents → Execution — with real counts/status from local data; every stage is clickable. The Workflow Canvas draws connected SVG edges between agent nodes (dragging keeps edges attached; clicking a node opens its workspace), and Run animates pending → running → done per node, lights edges, logs outputs, and creates execution tasks.

## Voice mock meetings

Training & Mock Meetings speaks each stakeholder question, accepts answers by voice or text, shows progress, then scores the session and speaks the feedback. Sessions are saved locally.
