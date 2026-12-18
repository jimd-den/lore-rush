# Lore Rush V3 · Infinite Inquiry

Questions are disposable. Understanding is cumulative.

Serve the repository root with `python3 -m http.server 8000`, then open
[localhost](http://localhost:8000/). No install or build step. GitHub Pages
can serve the branch root. Netlify can use the included configuration.
Use a modern browser with IndexedDB. Opening index.html via file:// can block modules.

## Using Lore Rush

The main view opens on an encounter. Pick an action or prediction in the fixed dock, then see what happens and why. Switch to classic True / False under **Settings → Controls**. Scroll the
reading area for longer cases. Open **Menu** at the bottom or use the
three lines in the header for the control center. Close a sheet to resume
the same case. The waveform opens AI activity directly.

- **Inquiry** resumes the current scene or feedback. Choose left with ← or F,
  right with → or T, H for a hint, S to skip, ↑ or Enter to advance. Tap the controls
  or swipe horizontally to answer and up at the bottom to continue. Explanations and
  evidence are free. Occasionally try an explanation before revealing the answer,
  compare it yourself and acknowledge whether it covered the principle.
- **Library** switches sources. **Add source** accepts pasted text, plain text or Markdown files.
  **Mythos** combines checked worlds for future generations. Each source keeps its own
  position. Start with 24 lunar physics and 15 photosynthesis inquiries without
  credentials. With generation off, the stream eventually recycles these examples.
- **Concepts** opens Atlas, which connects up to eight recent concepts. Select a node to inspect evidence.
  The list includes every compiled concept, review dates, assumptions to revisit
  and a collapsible summary for this browser.
- **Settings** controls palette, optional vibrations, model and accuracy target.
  Edit CSS variables to change paper, ink, accent, solar disc and type.
  The landscape and orbit engraving are seeded SVG. Reduced motion is respected.

## Build a lorebook

In **Menu → Mythos**, enter a seed such as *Clockwork* and select
**Build lorebook**. The configured model receives the seed and a writing
prompt. This uses the same billing, retry and rate-limit settings as other
calls. It does not request web search. Generated details may be invented.
Review the editable draft and choose **Save & activate**. A draft survives
reload. Undo draft restores the previous form during the same session.

You can also paste stories directly or load a text or Markdown file.
The complete lore stays in the library. Long entries rotate through
short excerpts across new cases. World settings determine the situation,
while the study source determines the answer. The seminar shows the excerpt
used. Questions must stand alone. Common references to a passage or reading
are rejected before verification and filtered from the saved queue.

## Question and answer styles

In Settings, expand **Question & answer styles**. Enable either side or both.
Choose ELI5, Concise, Narrative, Technical, Socratic, or Custom.
Answers also have a Caveman option for tiny sentences with explicit cause
and effect. ELI5 answers aim for 90–140 words with a familiar example.
Every new explanation introduces the idea, works through the case and
ends with a takeaway. The three parts share one model request. The 39
offline explanations follow the same structure in a fixed voice.
Custom accepts
up to 240 characters. Switching a side off retains its saved preference.
Question style applies to the case writer. Answer style applies to hints and
explanations. Neither changes the True/False controls, assigned truth, or
blind validation prompts. Active instructions are stored locally and sent to
the selected model. Avoid including private information.

Changes affect future generation. The current card, bundled material and
previously generated text are preserved. While generation is available the
app filters its generated queue by style and world. Offline it can reuse
previously cached cases for the selected world.

## OpenRouter controls

Under **Settings → Model & difficulty**, choose **Auto free** for OpenRouter
to route each call, or tap **Refresh free models** and choose a named model.
Refresh reads the public catalog without sending your key or study material.
Save settings to apply. Generation still needs an OpenRouter API key.
The list includes text models marked :free with zero input, output and
request prices. Availability changes. Web search can still incur charges.

**Switch to Auto free on model limits** defaults on for named free models.
On an upstream HTTP 429, Lore Rush can retry the same step via openrouter/free.
The router chooses the underlying model and may choose the original again.
Shared account limits block both analysis and inquiry in this tab. Unknown
limits trigger a wait before fallback. The app uses Retry-After or reset
headers when available, spaces retries, and makes at most three attempts per
provider call. A wait over two minutes pauses the job with a retry time.
Cooldowns live in memory until reload. Inspect calls shows the requested
model and the model returned by the provider when available.

Settings → Model & difficulty also has two independent switches for the standard
OpenRouter endpoint. Both default to off. Thinking requests reasoning on
each model call. Support depends on the model. Web search requests up to
three results through the web plugin only during scenario writing. Search
queries can include study material or lore. Background generation and
retries can incur extra charges even for free models. The web switch replaces
any :online suffix. Analysis, blind verification and explanations do not
request web results. The case must still pass the source-based judge.
Inspect calls in Seminar shows the requested settings and returned citation
URLs when available. Custom endpoints receive neither provider option.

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

**Proctor review** is on by default in Settings → Model & difficulty.
The app makes separate requests to the configured provider for each role.
The planner retrieves up to two supporting quotes from the same book, preferring
links and prerequisites before overlapping terms. Recovery can expand this to
four. Only the target concept receives learner credit. Links and word matches
are suggestions and can be irrelevant. Short isolated facts get a simpler
interpretation task without a compulsory professional setting.

The practitioner proposes a judgment, observation and stakes. The proctor
can approve it with guidance or challenge it. The practitioner gets one
reply with the exact objection and prior proposal, followed by a fresh
review. An unchanged decision and clue end the discussion early. A rejected
proposal pair starts a different application if recovery rounds remain.
The app attaches the stored concept quote after checking it against the
primary passage, falling back to that passage if needed. The proctor supplies
an inference and a changed condition. Code checks the field structure.
The model judges whether the reasoning holds. These checks cannot prove
scientific validity, especially when the same model plays every role.
The writer receives the approved proposal and reasoning contract. The blind
critic receives neither. Only the writer can request web search.

The discussion shows the model ID, elapsed times, assigned task, passage,
active worlds, draft, application checks, revision questions, verdict and
feedback as they become available. These are the actual app instructions
and model outputs selected for display. No API key or authorization header
is included. **Inspect calls** shows prompts, structured replies or errors, temperature,
latency and provider-reported cost grouped by stage. The header separates
case totals from calls in the latest refill. Stored messages include study passages,
worlds and custom instructions. Treat the local library as private.
The transcript contains spoilers. Viewing the brief before
answering counts as assistance on that attempt.

An accepted case keeps its discussion in IndexedDB. The latest completed
or failed job is also saved per source. Older cached items and offline
examples have no generated discussion. To try it, select a world in Mythos,
enable a provider and open **View seminar**. The active question stays in
place while the next case is prepared.

## Source analysis

With generation enabled, the active imported source is analyzed while the
app is open, including in Library and Atlas. The first verified concept can
start Inquiry immediately. The scan can continue even if no question passes
review or the question queue fills. Changing sources stops the old scan.
Return to that source to resume. Bundled sources use their curated concepts.

Use **Settings → Model & difficulty → Concepts per analysis request** to
choose 1–5 (default 3). Smaller batches may help a model that truncates
its output. Larger batches reduce calls when the model handles them well.
A batch takes up to that many text units and at most 1,400 characters.
Each unit is generally a sentence or list item. Long units are divided
and short headings can accompany the next sentence. When only some units
receive supporting quotes, the rest get one individual pass.

With at least 24 unread units, the compiler schedules contiguous batches
from four parts of the unread text in rotation. Each concept records its
batch position. Both prefetch and inquiry selection favor concepts distant
from recent and queued topics, using links and shared evidence to identify
related ideas. Older concepts fall back to their original IDs for position.
Due reviews, corrections and manual focus can still revisit related topics.

The percentage measures scanned units, not the fraction of all possible
ideas found. The provider can omit or misinterpret an idea. Every accepted
concept needs a verbatim quote. Rules are deduplicated by normalized text,
or by matching both name and quote. Prerequisites and related concepts are
resolved by name within a batch and across earlier entries. The model sees
up to 24 previous names. Different paraphrases may survive.

**Pause analysis** saves the cursor and leaves questions available.
**Resume analysis** reattempts an interrupted batch. Empty results, missing or copied misconceptions, and
untraceable quotes flag batches for **Retry flagged passages**. Provider
errors pause analysis at the affected batch. Completed batches survive a
reload. The browser may suspend background work when the tab is inactive.
Older imports are rescanned once after upgrade because their previous
cursor cannot identify omitted concepts. Existing IDs and history stay
in place.

## Generation and privacy

Generation starts disabled. To study new text, open Settings → Model & difficulty,
supply a model ID and key for OpenRouter, enable generation and save.
For local inference, use an OpenAI-compatible chat completions URL and the server's
model ID. A key is optional for local endpoints. Allow the app origin in server
CORS settings. An HTTPS deployment may block insecure endpoints. Enable strict
schema requests only when the provider supports them.

Enabling inference can incur charges. Only use endpoints you trust with the
entire active source in batches, extracted principles, active world details and example
questions. The app never sends your reflection text or learner history as a log.
No analytics service. A separate verification call to the same model can still
make the same error. Inspect the supplied evidence, especially on contested topics.

V1 stored saved lore as strings in localStorage, plus settings, prompts and
economy totals. It did not save pasted study paragraphs. First launch on the
same origin copies saved lore into Mythos, retains all three sample worlds,
the photosynthesis source and the model preference. No old keys are erased.
V1's existing OpenRouter key is read only for the original endpoint. New keys
live in sessionStorage bound to the endpoint. Clear the old key separately
if using a shared computer. Economy totals and custom V1 prompt templates stay
unused. Moving domains or ports creates a separate browser library.

## Variety, illustrations and recovery

New cases rotate among ten formats, including handoffs, conflicting witnesses,
field reports and fault finding. Selection avoids the last three formats
and the last five on that concept. A similarity check also compares recent
cases across concepts. These are heuristics. Different wording may still
hide a repeated idea. Online selection excludes answered contexts and the
last 24 displayed cases. Offline practice can revisit older cases.

In **Model & difficulty → Illustrated examples**, choose **Find image models**
and select an OpenRouter model. Off by default. Choose on demand or every
fourth answer per source. The latter starts only when the explanation is
visible. Image requests send the case and explanation and can incur charges
even with a free text model. Leaving the screen cancels the local request,
but the provider may still bill it. Retry is manual. Only inline PNG, JPEG
and WebP images are accepted. They are not saved with the library.

For OpenRouter thinking, signed reasoning details stay in memory and are
returned only with the original assistant turn to the same requested model.
Auto free skips this because routing can change. Empty or truncated answers
trigger a bounded retry with thinking disabled for that step. Some models
always reason regardless of this setting. Transient connection failures
and timeouts use the existing three-attempt limit.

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
| js/compiler.js | Source segmentation, batch analysis, evidence checks, concept links and resume state |
| js/reasoning.js | Supporting passages, contract checks and repair routing |
| js/engine.js | Case planning, proposal review, verification and feedback |
| js/provider.js and js/free.js | Structured transport, validation, reasoning continuity and rate limits |
| js/seminar.js | Transcript, snapshots and repair guidance |
| js/lore.js and js/lore-editor.js | Lorebook generation and excerpt selection, with a separate draft editor |
| js/illustrations.js | Image discovery, requests, cancellation and display |
| js/ui.js, js/art.js and js/report.js | Interaction, bounded background work, procedural SVG and local measures |

Two independent async loops handle the active source. Analysis makes one
request per batch for ideas, evidence, misconceptions and links. Inquiry
only consumes compiled concepts. Proctor review adds two requests for a
first-pass approval or four for a revised approval. That makes five or
seven requests for a case that passes on the first draft. Disable review
for the three-request path. Schema, transport and draft retries can add
calls. Continue resumes interrupted proposals and reviews in the open tab.

1. **Create**. JavaScript selects a concept, task, difficulty, target truth,
   evidence, related rule when appropriate, and setting. The writer first names a real use, the
   decision maker and the consequence of an error. Seminar shows this plan.
   The learner sees the scene and one claim. First encounters ask for a
   concrete clue accessible without technical vocabulary. Later prompts
   rotate through evidence, competing explanations, assumptions, measurement
   and whose interests the decision serves. The app checks length, copying, topical and
   world references, controlled comparisons and duplicate contexts.
2. **Challenge**. A fresh request sees the evidence, the case and recent
   scenarios. It receives no target, author history, custom style or lore
   brief. The critic returns TRUE, FALSE, MISSING, UNSUPPORTED, UNCLEAR, TRIVIA or REPEAT with a
   reason. In reviewed cases the critic selects a numbered observation.
   The app resolves it to the original sentence and pairs it with the actual
   claim. NONE or a copied claim requires revision. Quick mode checks literal
   excerpts of the observation and proposed action. Neither mode sends the
   proposed use to the critic. The app blocks explanations embedded in claims.
   These checks are heuristics. They cannot guarantee a case is realistic
   or understandable to every learner. Only a matching definite verdict advances. Quick-mode analogies without
   shared vocabulary also need exact excerpts from both texts in this call.
3. **Explain**. A fresh request generates a hint, explanation and implication.
   Its assessment of whether the explanation supports the claim must match
   the verdict. Only then can the app queue the case.

With review enabled, a revealing claim, missing observation or revealing
hint gets one targeted retry per field per plan. Any question edit returns
to blind review. Unsupported mechanisms trigger expanded retrieval, while
trivia and duplicates force new proposals. Other objections go to the writer
before a strategy switch. A strategy switch clears the approved proposal
and adds it to the next planning brief as an application to avoid.
Two verdict mismatches can change the target truth value. An unchanged
draft skips the critic. After two replacement applications or the round
limit, another compiled concept can fill the
queue. Deferred topics become eligible for priority recovery after two more
answers. Manual focus stays on the selected concept.

**Continue** in Inquiry or Seminar grants a new refill budget. It resumes a
failed provider step or pending field repair, and changes the application after an exhausted proposal.
**Start over** discards the pending work. A reload retains the discussion
but clears the in-memory job. Settings → Data & diagnostics includes per-concept
failure summaries and model outcomes under Metrics.

Settings → Model & difficulty defaults to three ready questions, five rounds
per case and 24 provider calls per refill including retries. Each refill can
try up to the configured queue size in jobs. A reported-cost threshold is
optional and applies after each call. A call can exceed the threshold.
Missing price information stops the next cost-limited call. These limits
exclude source analysis, illustrations and lore generation. Optional quality
switching compares acceptance and rejection counts for named free models
and Auto free. The latter may route back to the original model.

Settings → Question & answer styles offers Adaptive, Quick and Detailed.
The old 240-character total and 20-word planning limits are removed.
A 2,400-character per-field guard bounds scene, claim, clue, hint and
review excerpts. Longer cases get a smaller illustration and left-aligned text.

Provider failures do not count as learner mistakes. Cached questions remain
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

## Focus and recovery

Search Atlas by concept, rule, misconception or passage. Filter for missed,
due or unexplored concepts. **Generate** requests one verified case about the
selected concept using the configured model. Normal revision and retry costs
apply. With generation off, **Practice** uses available cases. Exit focus
to return to the suspended question. Focus survives a reload.

Undo skip recovers the last skipped question until you answer or switch
modes. Undo answer restores the previous concept state, visit count and
difficulty. After seeing feedback, a retry is assisted. Undo does not reverse
API charges. Settings → Data & diagnostics shows local records and exports
readable JSON. The endpoint setting and API key are excluded. Exports can
contain private source text and model replies. They are for inspection,
with no automatic library import.

## Appearance

Open **Settings → Appearance & themes**. New libraries start with Mainframe. Existing libraries retain their palette. Edit paper, text, accent and sun colors independently.
A contrast warning appears below the controls when text or accent against
paper falls below 4.5 to 1. The editor switches to neutral colors if text becomes hard to read.
Adjust typography, reading width, spacing, alignment, artwork, motion,
answer controls and progress marks. System reduced motion takes precedence.
Use **Type & motion** for the question and decision font, line spacing,
motion, feedback and answer reveal. The touch setting has a 48px minimum
for controls, 56px for dock utilities and 72px for the primary answers.

Mainframe rotates 16 layout families, 12 SVG generators and eight font
pairs. Fixed uses the base layout. Selected uses the base and any checked
families. Set Illustration and fonts separately to stop their rotation.
Long text and large type favor compact layouts in Procedural mode.
A new case avoids the last six layouts, four generators, three font pairs
and 100 full combinations where preferences permit. Fixed selections and
local font fallbacks can make different combinations look similar.

The current composition and up to 100 recent identifiers live alongside
the local library in IndexedDB. Existing cases get a composition on first
display. No additional model calls are used. The artwork is decorative
and never encodes the answer.

**Save settings** persists the draft locally. Cancel restores
the saved theme. Reset previews Mainframe. Export saves
the current draft as a versioned JSON file containing only design tokens.
Import validates the file and previews it before saving. Fonts use local
fallbacks and may vary across devices.

The schema in `js/theme.js` defines each token, allowed values and defaults.
CSS custom properties control continuous values and root data attributes
select variants. SVG artwork uses the same palette. Use the inquiry footer
to open its concept in Atlas, then follow linked concepts to explore.

## AI console and prompt editor

The waveform in the header opens the latest generation. The Seminar button
opens the current case when it has a transcript. Inspect calls, select a
stage and expand a request to see its messages, response and timing.
Edit stage opens its instructions. To change prompts without revealing
answers, use Settings → Edit prompts. Viewing a live case transcript can
mark it assisted. Bundled examples have no model transcript.

The editor saves all edited stages together. Restore stage resets the
selected template in the draft. Keep each double-braced variable once.
The templates cover generation, review, correction, styles of inquiry,
source extraction, lorebooks and illustrations. Request schemas, provider
protocol, validation and application data remain controlled by the app.
Do not put secrets in instructions. They travel to the selected provider
and can appear in local logs. Saved edits affect subsequent calls, including
later steps of an active job. Cached cases and old transcripts stay intact.

## Presentation modules

- `js/deck.js` binds the bottom sheets and settings categories. `deck.css`
  controls the scrolling reader, stationary dock, sheets and layout variants.
- `js/display.js` selects and stores presentations and draws seeded SVGs.
  It does not read answer keys or modify the study schedule.

- `console.css` defines shared surfaces, input states, responsive rules and
  interaction timing using the theme palette. The optional scanline texture
  is independent of motion.
- `js/theme.js` separates interface, question and decision typography.
  Either reading face can shuffle. Each case retains its selections.
- `js/art.js` builds the Orbit illustration from a question seed. The
  moving dial respects Still and system reduced motion.
- `js/console.js` renders traces, filters stages and binds prompt controls.
  `js/prompts.js` holds editable templates and substitution logic. Generation
  identifies each role by its output fields so editing text keeps filtering intact.

## Comparing prompt revisions

Use Node 24 and a schema-capable chat completions endpoint. Set MODEL and
ENDPOINT, plus API_KEY if required. Run `node compare.mjs`. To compare
a different checkout, set ENGINE to its absolute js/engine.js file URL
and rerun this same harness. Requests to a paid endpoint can incur charges.

Both runs use the same two precompiled concepts, lore, misconceptions,
starting difficulty and narrative temperature. The test isolates generation
after extraction. It defaults to one round per concept for first-pass
comparison. Set ROUNDS to 3 for a repair trial. The JSON lines contain
drafts, objections, final decisions, timings and reported prices. Review
drafts against the source independently for factual accuracy, dependence on
world details, originality and false rejections. Use the historical labeled
pairs benchmark only for the retired pair judge. No accepted cases means cost per
accepted case and accepted-case quality are undefined.

### Historical source-first pilot (10e1927)

SmolLM2 1.7B Instruct Q4_K_M, local CPU, seed 42, context 2048, schema
grammar, maximum 180 output tokens per call. The baseline at 98eb23e
accepted 0/2 in 10 calls (104.4 s). The revised prompts accepted 0/2 in
6 calls (69.9 s). CPU load differed. No inference price was reported.
The baseline judge treated both alternatives as true on both cases.
The revised planner chose mathematical for both passages and drifted
into physics for the market example. The app caught a yes/no decision
and an actor used as a variable before drafting. Repair messages for
these fields were clarified after the pilot. No accepted questions were
available to assess factual quality, originality or use of lore. This
small run does not establish better generation or measure retry success.

### Three-call development trials

I ran the two precompiled fixtures with three rounds per case on CPU,
schema-constrained output, a 2048-token context, seed 42 and a 180-token
response cap. SmolLM2 1.7B Q4_K_M accepted 0/2 in eight calls before the
final copy and repetition checks. Qwen2.5 1.5B Q4_K_M accepted 0/2 in nine
calls after those checks. These runs used different development revisions.
The models copied the setting, confused landing time with impact force or
ignored the requested answer. Neither trial establishes a quality improvement.
Local cost was unreported.

After adding the target switch, I replayed the first seven Qwen responses
and ran the final creation and challenge live. The writer invented an
acceleration value absent from the evidence. The judge incorrectly
attributed that number to the source and returned the opposite verdict
from the new target. The case was rejected. Shared model errors remain
possible even when the checks agree. No live OpenRouter trial was run.


## How encounters work

Each of the 39 bundled cases has a hand-written scene, two choices and an outcome.
The underlying claim stays available in classic mode. The right option represents
that claim and the left represents its alternative, preserving the stored answer
and review history. Switching modes does not generate a new question.

With encounters on, the writer gets one of nine rotating directions. The blind
reviewer checks both choices without the intended answer, then the explanation
step checks the result. These instructions are editable under AI prompts.
Only one choice may be supported and the other must be ruled out. The checks
reuse the normal calls for successful cases. A rejected pair falls back to
reviewing the verified report with **Challenge it** or **Back it**, as do older
generated cases. If the explanation vetoes the pair, it is regenerated for the
report alone. Inspect **Option check** in the seminar for details. Model checks
can still miss misleading choices or unsupported conclusions.
