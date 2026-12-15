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
  position. Start with 24 lunar physics and 15 photosynthesis inquiries without
  credentials. With generation off, the stream eventually recycles these examples.
- **Atlas** connects up to eight recent concepts. Select a node to inspect evidence.
  The list includes every compiled concept, review dates, assumptions to revisit
  and a collapsible summary for this browser.
- **Settings** controls palette, optional vibrations, model and accuracy target.
  Edit CSS variables to change paper, ink, accent, solar disc and type.
  The landscape and orbit engraving are seeded SVG. Reduced motion is respected.

## Question and answer styles

In Settings, expand **Question & answer styles**. Enable either side or both.
Choose ELI5, Concise, Narrative, Technical, Socratic, or Custom. Custom accepts
up to 240 characters. Switching a side off retains its saved preference.
Question style applies to the case writer. Answer style applies to hints and
explanations. Neither changes the True/False controls, assigned truth, or
blind validation prompts. Active instructions are stored locally and sent to
the selected model. Avoid including private information.

Changes affect future generation. The current card, bundled material and
previously generated text are preserved. While generation is available the
app filters its generated queue by style and world. Offline it can reuse
previously cached cases for the selected world.

## Counting revisits

Atlas shows concepts explored out of concepts compiled so far for each source.
The first submitted answer explores a concept. Each later submission on that
concept counts as one revisit, including assisted or incorrect answers. Skips,
prefetches, model revisions and reloads do not count. Totals come from the
existing answer history. Revisit number appears in Inquiry. Delayed retention
and unaided success are separate measures.

For each concept the scheduler uses unseen contexts before recycling and
excludes the immediately preceding scenario. Each bundled concept gets a
dedicated second application. A generated follow-up uses the last attempted
case and up to three recent generated cases, including queued ones. A critic
checks changes in setting, action and decision. Labels and model comparisons
can be imperfect. After exhausting a finite offline pool older situations
may return. With only a single exhausted case the app needs another case
before revisiting that concept.

## Case seminar

Tap **Seminar** in the Inquiry footer or press **M**. During generation,
**View seminar** opens the active exchange directly. Switch between the
current inquiry and the latest job. A new job leaves the discussion you
are reading in place until you select **New discussion**. Escape closes it.

The discussion shows the model ID, elapsed times, assigned task, passage,
active worlds, draft, application checks, revision questions, verdict and
feedback as they become available. These are the actual app instructions
and model outputs selected for display. No API key or authorization header
is included. **Inspect calls** shows prompts, structured replies or errors, temperature,
latency and provider-reported cost. Stored messages include study passages,
worlds and custom instructions. Treat the local library as private.
The transcript contains spoilers. Viewing the brief before
answering counts as assistance on that attempt.

An accepted case keeps its discussion in IndexedDB. The latest completed
or failed job is also saved per source. Older cached items and offline
examples have no generated discussion. To try it, select a world in Archive,
enable a provider and open **View seminar**. The active question stays in
place while the next case is prepared.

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
| js/contracts.js | Planning fields, example selection, failed attempts, prediction pairs and counterfactual checks |
| js/engine.js | Passage compiler, misconception extraction, deterministic specification, world composition, provider, verifier and feedback |
| js/ui.js, js/art.js and js/report.js | Interaction, bounded background work, procedural SVG and local measures |

The compiler takes short passages incrementally, extracts one principle and
an exact quote per passage, then asks for one likely misconception. Links
resolve against known names. The app chooses the strategy, challenge and concept.
Deep planning identifies a tempting assumption, actor, objective, setting,
action, variable and controls. A separate call proposes two incompatible
predictions and a change to one condition with its expected effect.
A fresh call sees the evidence and alternatives without the intended answer.
It must endorse exactly one prediction and the changed outcome. Only then
does JavaScript pick which side to display using the case ordinal.

When neither prediction follows, the next round replaces the decision and
action. For example, a definition can classify a transfer under specified
rules but cannot determine whether a seller accepts it. If both predictions
hold, rewrite them as opposites. If only the starting facts are incomplete,
clarify them. A second failed repair triggers a new scenario.
If only the changed condition fails, keep the predictions and retry the
change and result, then check everything again. Missing controls reopen
planning. If the rendered verdict disagrees, restore the selected prediction
verbatim before reconsidering the controls. The critic checks that the
action depends on the world, preserves the conditions and tests application.
Full revisions include the earlier draft and objection as dialogue.

Up to two accepted plans and two recent objections inform the next attempt
for that concept, misconception and world. Each book keeps 24 failures,
which stop influencing generation after eight new cases. Fast planning
combines three steps into one after unaided success in two contexts,
with a matching example, no recent objection, no active repair or misses,
difficulty below 0.75 and no synthesis. A failed fast plan escalates to
Deep. Both paths use the same checks. Temperatures are 0.1 for extraction,
0.3 for misconceptions and feedback, 0.8 for brainstorming, 0.5 for
adaptation, 0.2 for controls and predictions, the configured value for
prose and zero for verification.

An analogy without lexical overlap can proceed if a separate check maps a
relationship with exact excerpts from the source and the case. The conversation stays scoped to one case.
A blind verifier sees the source, claim and up to four previous examples,
without the requested answer. It must agree, find the case unambiguous and
reject semantic repeats. The app attaches the supplied passage directly.
A final call generates a clue and explanation and independently labels
whether that explanation supports the claim. Disagreement reopens revision.
A first-round success typically needs 11 calls for a new concept, nine for
an existing concept on Deep or seven on Fast. Analogy mapping can add one call. All responses pass local shape checks.

One background worker aims for three fresh questions, with at most three
jobs per refill and three rounds per job. Revisions and skipped source
fragments can increase cost. Malformed output gets up to two corrections at the
same step. HTTP 429 and 5xx responses get two delayed retries. Refusals,
connection failures and exhausted retries pause the job. The seminar shows
the stage, field errors and earlier checks. Use **Retry step** to resume
the in-memory session or **Retry** for a new job. Some checks may rerun.
A reload retains the saved discussion and clears the resumable job.
Provider failures do not skip passages or populate case failure memory. Cached questions remain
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

Use MYTHOS to supply a fictional setting for benchmark generation. The benchmark
reports rounds separately from accepted cases and prints failed discussions.

### Local pilot before the seminar update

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

### Seminar pilot

I tested a free-fall case with Qwen2.5 1.5B Instruct locally using a lunar
library and a vacuum book chute. During development the critic approved a
restated misconception and a comparison without controlled starting
conditions. Both are now regression tests. In the subsequent three-round
run the writer repeated a staircase scenario that did not test free fall.
All three drafts were rejected. The facilitator now explicitly flags
identical drafts and repeats the principle and world in its challenge.
On rerun the model changed its final prediction but kept the unrelated
staircase scene. All three attempts still failed the relevance check.
The successful revision and browser persistence checks used simulated replies.
These checks do not establish general case quality. In particular the lexical
filters are English-oriented, and a weak reviewer can still accept bad cases.

### Constructive seminar check

In a follow-up local Qwen2.5 1.5B run, the plan moved from a staircase to
a book drop in a vacuum chute. The first prediction repeated the misconception.
The second predicted equal speeds, but the judge marked it false and the
explanation supported it. The consistency check caught that disagreement.
The third draft repeated the second and was excluded. No case from that run
entered the queue. This is one difficult example with a small quantized model.
The two checks use separate calls to the same model and can share errors.

Chromium checks used a controlled provider to verify the successful revision
path, styles, transcript and persistence. The offline sequence was also checked
through the first revisit, from a lunar drop to warehouse parcel sorting.

### Paired prediction pilot

Run `SCHEMA=1 MODEL=your-model ENDPOINT=your-chat-completions-url node pairs.mjs`
with Node 24. Set API_KEY if required. This sends six fixtures to the endpoint.
Four pairs have one supported prediction. Two require rejection for missing
conditions or an irrelevant change. A wrong acceptance counts as unsafe.
Use `benchmark.mjs` separately for end-to-end generation.

Local CPU trials used node-llama-cpp, two threads, a 2048-token context,
schema-constrained JSON, temperature zero and seed 42. Times cover all six
requests, exclude model loading and reflect shared CPU use. No price was
reported. These are hand-labeled development fixtures without external review.

| Instruct model | Correct decisions | Valid pairs rejected | Wrong acceptances | Seconds |
| --- | --- | --- | --- | --- |
| Qwen2.5 1.5B Q4_K_M | 1/6 | 4/4 | 1 | 55.1 |
| SmolLM2 1.7B Q4_K_M | 3/6 | 3/4 | 0 | 55.1 |
| Llama 3.1 8B Q2_K | 2/6 | 4/4 | 0 | 247.1 |

The 8B model rejected every case. Quantization differs and this sample
cannot rank model families. A separate early Qwen free-fall trial exhausted
three rounds without producing a usable case. Strict output shape does not
guarantee reasoning quality. The writer and verifier can share errors,
and repeated refusals can leave an uncached source without a question.
These trials measure neither learner retention nor cost per retained concept.

## Appearance

Open **Settings → Appearance & themes**. Start with Ivory, Midnight, Ink,
Moss or Amethyst. Edit paper, text, accent and sun colors independently.
A contrast warning appears below the controls when text or accent against
paper falls below 4.5 to 1. The editor keeps its own neutral colors.
Adjust typography, reading width, spacing, alignment, artwork, motion,
answer controls and progress marks. System reduced motion takes precedence.
Large type and wider spacing can make longer questions scroll.

**Save settings** persists the draft locally. Cancel or Escape restores
the saved theme. Reset previews the original Ivory defaults. Export saves
the current draft as a versioned JSON file containing only design tokens.
Import validates the file and previews it before saving. Fonts use local
fallbacks and may vary across devices.

The schema in `js/theme.js` defines each token, allowed values and defaults.
CSS custom properties control continuous values and root data attributes
select variants. SVG artwork uses the same palette. Use the inquiry footer
to open its concept in Atlas, then follow linked concepts to explore.
