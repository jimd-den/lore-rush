# Lore Rush V2

Questions are disposable. Understanding is cumulative.

Serve the repository root with `python3 -m http.server 8000`, then open
[localhost](http://localhost:8000/). No install or build step. GitHub Pages
can serve the branch root. Netlify can use the included configuration.
Use a modern browser with IndexedDB. Opening index.html via file:// can block modules.

## Using Lore Rush

- **Inquiry** resumes the current claim or feedback. Choose False with ← or F,
  True with → or T, H for a hint, S to skip, ↑ or Enter to advance. Tap the controls
  or swipe horizontally to answer and up at the bottom to continue. Explanations and
  evidence are free. Occasionally try an explanation before revealing the answer,
  compare it yourself and acknowledge whether it covered the principle.
- **Archive** switches sources, accepts pasted text and plain text or Markdown files,
  and combines checked worlds for future generations. Each source keeps its own
  position. Start with 20 lunar physics and 12 photosynthesis inquiries without
  credentials. With generation off, the stream eventually recycles these examples.
- **Atlas** connects up to eight recent concepts. Select a node to inspect evidence.
  The list includes every compiled concept, review dates, assumptions to revisit
  and a collapsible summary for this browser.
- **Settings** controls palette, optional vibrations, model and accuracy target.
  Edit CSS variables to change paper, ink, accent, solar disc and type.
  The landscape and orbit engraving are seeded SVG. Reduced motion is respected.

## Generation and privacy

Generation starts disabled. To study new text, open Settings → Model & difficulty,
supply a model ID and key for OpenRouter, enable generation and save.
For local inference, use an OpenAI-compatible chat completions URL and the server's
model ID. A key is optional for local endpoints. Allow the app origin in server
CORS settings. An HTTPS deployment may block insecure endpoints. Enable strict
schema requests only when the provider supports them.

Enabling inference can incur charges. Only use endpoints you trust with the
selected source passages, extracted principles, active world details and example
questions. The app never sends your reflection text or learner history as a log.
No analytics service. A separate verification call to the same model can still
make the same error. Inspect the supplied evidence, especially on contested topics.

V1 stored saved lore as strings in localStorage, plus settings, prompts and
economy totals. It did not save pasted study paragraphs. First launch on the
same origin copies saved lore into Archive, retains all three sample worlds,
the photosynthesis source and the model preference. No old keys are erased.
V1's existing OpenRouter key is read only for the original endpoint. New keys
live in sessionStorage bound to the endpoint. Clear the old key separately
if using a shared computer. Economy totals and custom V1 prompt templates stay
unused. Moving domains or ports creates a separate browser library.

## Design decisions

V1 coupled DOM updates, timers, prefetch, rewards and API configuration in
one controller. A batch prompt mixed the source with the story and trusted the
model's answer. V2 retains the static deployment, rapid binary interaction,
local library and OpenRouter transport. It removes the economy, idle timers,
ranks, slot machine, web expansion and mandatory end-of-round activities.

| Module | Responsibility |
| --- | --- |
| js/storage.js | One IndexedDB library snapshot containing books, concepts, validated queues, sessions and settings |
| js/demo.js and js/starter.js | Offline materials, examples, reusable worlds and labeled benchmark fixtures |
| js/learner.js | Evidence, difficulty, interleaving and review dates |
| js/engine.js | Passage compiler, misconception extraction, deterministic specification, world composition, provider, verifier and feedback |
| js/ui.js, js/art.js and js/report.js | Interaction, bounded background work, procedural SVG and local measures |

The compiler takes short passages incrementally, extracts one principle and
an exact quote per passage, then asks for one likely misconception. Links
resolve against known names. The application chooses truth, strategy, challenge
and target. A model writes the situation. Lexical overlap catches close copies.
A blind verifier sees the source, claim and up to four previous examples,
without the requested answer. It must agree, find the case unambiguous and
reject semantic repeats. The app attaches the supplied passage directly.
A final call generates a clue and explanation. There are five calls for a new
concept and three for an existing one. All responses pass local shape checks.

One background worker aims for three fresh questions, with at most three
jobs per refill and two attempts per job. HTTP errors pause generation.
Save settings or retry from an empty queue to restart. Cached questions remain
available. A first uncached source can take time. The current question stays
visible when worlds change.

## Interpreting the evidence

Three distinct unaided contexts contribute up to 45%, optional self-assessed
retrieval 25% and delayed unaided success 30%. A miss removes retrieval
and retention credit and favors a simpler, different scenario. A hint gives
no new credit. Reviews follow 1, 3, 7, 14 and 30 day intervals after successful
spaced practice. A repair is due after five minutes and can appear sooner.
There is no lockout. Difficulty uses the last twelve new-context attempts,
with 80% as a tunable starting hypothesis. These weights are heuristics.

Atlas reports return days since first visit in UTC, attempts per session
(30 minutes of inactivity separates visits), unaided accuracy on delayed and
new-context items, repeated errors on the same concept, elapsed time to first
full evidence, mean successful job latency, rejected jobs including provider
failures and total reported cost divided by currently retained concepts.
A dash means missing data. Returns and repeated errors are proxies. The app
cannot infer motivation or diagnose why a learner made a particular error.
No longitudinal study has established improved retention.

## Verification and limitations

Run `node test.mjs` with Node 24. No packages required.
For an OpenAI-compatible provider, set MODEL, ENDPOINT and optionally API_KEY
in your environment and run `node benchmark.mjs`. Omit ENDPOINT for OpenRouter.
Use SCHEMA=1 for structured output or QUICK=1 for a four-item smoke test.
This sends examples to the provider and can cost money. The full benchmark
runs blind judgments on 20 labeled claims and attempts four new scenarios.
Review generated text for clarity, transfer, factual accuracy and helpful
feedback. Acceptance alone does not establish quality.

- The authored labels are provisional. Independent educator review is outstanding.
- Model checks are fallible. Extracted relationships, scenario labels and
  semantic similarity judgments can be incomplete. Explanations are not
  independently checked. Small models can fail all attempts.
- Text splitting can miss concepts, separate needed context or encounter
  headings with little evidence. PDF and scanned book parsing are unsupported.
- One browser tab per library is recommended. Snapshot writes and unbounded
  history can be costly for large collections. There is no cloud sync.
  Clearing site data removes local progress.

### Local pilot

I reviewed the four quick-test labels against the principles in js/starter.js.
They cover a lunar hammer and feather (false), crumpled paper (true), lunar
weight (true) and permanent footprints (false). No external reviewer was
involved. These are also starter items, so this is a development check,
not an independent evaluation.

| Model | Correct judgments | Wrong | Rejected | Mean judgment time | First generation time |
| --- | ---: | ---: | ---: | ---: | ---: |
| Qwen2.5 1.5B Instruct | 2 | 2 | 0 | 12.7 s | 25.6 s |
| SmolLM2 1.7B Instruct | 1 | 1 | 2 | 16.1 s | 35.9 s |

Local GGUF Q4_K_M weights ran through a temporary node-llama-cpp 3.22.4
adapter on two CPU threads, 2048-token context, seed 42, 180 output tokens,
schema grammar, temperature 0 for verification and 0.6 for scenarios.
Provider billing did not apply. Hardware and energy costs were not measured.
Timing includes contention with browser checks and excludes loading weights.

Both initial scenarios copied the principle and failed the quality checks.
The revised generation prompt shows a format example. In a follow-up, Qwen's
blind verifier accepted an off-topic meteorite claim. The new lexical relevance
filter rejects this case before verification. It can reject valid analogies
and miss unrelated claims that share keywords. These trials are too small to
rank models or support unattended use. No paid provider was tested.

SmolLM2's follow-up concerned a kitchen tool and was rejected by the new
filter. Neither model produced a usable new item in the two free-fall
attempts per model. End-to-end browser checks used a controlled API response
to exercise successful generation, retries and persistence independently.
