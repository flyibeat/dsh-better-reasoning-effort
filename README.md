# DSH Better Reasoning Effort

## 首先感谢 · Credits

- [HaoyueQin/dsh-better-reasoning-effort](https://github.com/HaoyueQin/dsh-better-reasoning-effort/tree/v0.5.6) ([MIT](LICENSE)) — this is a direct fork. The single model/effort menu, per-session effort memory, third-party model adaptation and request compatibility come from this project.
- [HanaAyane/dsh-reasoning-effort](https://github.com/HanaAyane/dsh-reasoning-effort/tree/v1.0.2) ([MIT](LICENSE-HanaAyane)) — runner sprites, model matching, 16-frame running cycles, themed tracks, trails, particles and winter snow are ported from this project. Thanks also to [xihucuyudaichi](https://github.com/HanaAyane/dsh-reasoning-effort/pull/9) for the initial multi-model sprite contribution.

**English** · [中文](README.zh.md)

## Quick start

Open the composer model menu and drag the track, or press the arrow keys, Home or End. The model row follows the preview. Release to submit; a refused selection rolls back. The native model list and search remain available. On supported hosts, a confirmed switch to a model with multiple effort levels returns to the slider without another click. Dismissing the menu, a failed switch or an ineligible model does not reopen it.

Open **Plugins → Animated reasoning slider → Settings**. Pick one of the ten animated portraits above Components to pin a character, choose **Follow model** to restore automatic matching, or choose **Plain slider**. These choices, the default DeepSeek outfit and character size (50%–125%) are shared with **Settings → Models → Reasoning effort slider**. The local preview never sends a model request. System reduced motion keeps the sprite still. No changes to model capabilities or effort levels are required for the animation.

## Why

The `llm-pi-ai` adapter takes per-model `reasoningEfforts` and `input` declarations, but nothing tells you what a third-party model actually takes. On current kernels the official Models page has a **Reasoning levels** switch and an **Input types** box, and the switch hands out a generic ladder when it is first turned on — `low` / `medium` / `high`, plus `off` on the 0.2.1 line — that has nothing to do with the model. Before those controls arrived (Input types in `0.1.6-alpha.2`, Reasoning levels in `0.2.1-alpha.4`), the fields were out of reach altogether. Either way an undeclared third-party model gets **no thinking-level picker** in the composer and a hand-declared one is treated as **text-only**, and declaring them meant reading the vendor's docs and typing every row by hand, or hand-writing `settings.yaml` blocks. This plugin does the reading: a built-in knowledge base names the levels, their wire spellings and the modalities, and **Auto-adapt enters them through the official controls themselves**, so the official card's own Save is what commits them.

## Features

- **In-page editor** — a block under each model row's **Model options** disclosure on the official Models page. Where the row ships the official **Reasoning levels** and **Input types** controls, Auto-adapt drives those and the block keeps the per-model default level and endpoint compatibility; on kernels without them the block carries the level grid and the modality toggle itself. Every change commits with the card's own **Save**; **Cancel** discards it with the card's fields.
- **Auto-adapt** — one click enters the recommended levels, their wire spellings and the input types **into the official controls**, the way a user would: the switch turns on, rows are renamed, filled, added or removed, and the **Image** box is ticked. Sources are a built-in knowledge base (108 entries across 15 vendors — see [Supported models](docs/supported-models.md)), wire-protocol inference and a same-origin probe of the provider's raw `/models` listing, every suggestion labeled by confidence. A value the control cannot take is reported, never dropped; reference capacities show as read-only hints you copy yourself.
- **Auto-fill** — models with a curated official knowledge-base match are filled at boot and when added mid-session (opt out via `autofill: false` / `modalityAutofill: false`); unknown models stay unchanged until you click Auto-adapt on their row.
- **Three intents on kernels without the official block** — in the plugin's own level grid, all levels off = unset (back to inheritance); only `off` = disable reasoning; levels armed = write the declaration. Where the official block exists, its switch and rows are the surface: turn it off and Save to inherit again.
- **Catalog-safe writes** — routes using DSH's official `modelOverrides` keep their installed catalog; only the edited model override is written.
- **Composer slider** — the official model menu's body is replaced by an upstream-style effort slider (drag / keyboard, optimistic commit with rollback), with one model row opening the official model list; the official trigger stays untouched, and model switches keep your level through a per-session memory chain (issue #4's per-model default effort outranks it across sessions).
- **Per-model default effort** — a "Default effort" picker on each model row, stored in the settings document; every new session starts the model there. Its choices are the levels the row declares — the ones Auto-adapt just entered, before the card is even saved.
- **Request headers & `user-agent`** — a provider-card section edits the official `headers` field (masked, path-merged, Save-gated), and the plugin performs the `user-agent` override at the fetch layer per origin, because the official adapter reserves that name; same-origin `/models` probes are covered, conflicts are reported rather than guessed.
- **Defensive injection** — everything keys off the official page's DOM; if an official upgrade changes the structure, injection simply pauses and the official page is unaffected. The same holds for the reasoning-levels driver: a block it cannot drive is left exactly as it was, and the suggestion is shown as text instead.
- Bilingual copy (中文 / English).

## Supported models

The auto-adapt knowledge base carries **108 curated entries across 15 vendors** (DeepSeek, OpenAI, Anthropic Claude, Gemini, Grok, Qwen, GLM, Kimi, Mistral, MiniMax, MiMo, Doubao, Hunyuan, Step, ERNIE — re-verified against official docs 2026-08/09 and again 2026-12-26, including vision-capable variants and no-effort-control families). The full table — match patterns, level → wire-spelling ladders, defaults, modalities, reference capacities — lives in **[docs/supported-models.md](docs/supported-models.md)** (generated from [`src/knowledge.ts`](src/knowledge.ts), the authoritative source). Unlisted models are left unchanged by automatic fill; Auto-adapt still offers them a low-confidence ladder inferred from the route's protocol (`off` / `low` / `medium` / `high`; `low` / `medium` / `high` when even the protocol is unknown), to be checked before it is saved.

## Install

This fork tracks the built `lib/` bundles in Git, so a clean checkout already contains the host and browser code. Install the locally built `.tgz` in the DSH plugin manager. The package id is `dsh-better-reasoning-effort-flyibeat`, distinct from both originals. Keep both originals disabled to avoid multiple menu controls and request hooks. This is not the upstream npm release.

Existing compatibility ranges are preserved and `>=0.4.0-rc.1 <0.5.0-0` is added. This is not a guarantee for future releases. Back up model settings before changing builds: the original autofill behavior is retained, and disabling a plugin does not undo saved declarations.

## Usage

1. Configure a third-party provider (API key etc.) on the official Models page and press its **Edit**.
2. Expand a model row with its chevron (**Model options**):
   - Click **Auto-adapt** in the **Reasoning effort** block. The official **Reasoning levels** switch turns on and its rows take the model's levels and API values (say `off` / `low` / `high` / `xhigh`), and **Image** is ticked under **Input types** when the model takes images. Reference capacities show up as read-only hints you copy into the official fields yourself;
   - Adjust by hand in the official controls — the level pickers, their **API value** fields, **Add level** and the delete buttons — and pick a **Default effort** for new sessions;
   - Any change is **pending** and lands when you press the card's own **Save**; **Cancel** (or a reload) discards it with the card's fields.
3. On a compatible protocol, the *Endpoint compatibility* section appears — thinking budget field / vLLM priority on `openai-completions`, `max_output_tokens` handling on `openai-responses`.
4. To drop the ladder again, turn the official **Reasoning levels** switch off and Save: the model inherits again. On kernels without the official block, the plugin's own level grid applies instead — all levels off + Save = unset the declaration; only `off` checked + Save = disable reasoning (`false`); *Clear declaration* + Save = back to inheriting the provider default.

Saved levels are immediately selectable for reasoning effort in the composer, and image-declared models accept attachments end to end.

## Configuration

Optional on the plugin's profile row (values shown are the defaults):

```yaml
- insert:
    - id: dsh-better-reasoning-effort-flyibeat
      name: dsh-better-reasoning-effort-flyibeat
      config:
        autofill: true          # auto-fill undeclared models at boot
        modalityAutofill: true  # whether the boot fill also covers modalities
        probeTimeoutMs: 15000   # /models probe fetch timeout
        bootRetryDelaysMs: [1000, 2000, 4000, 8000, 16000, 30000]
        defaultGuard: true      # map effort-less calls on forced-thinking
                                # ladders to the vendor default
```

## How it works

```
Browser (lib/client.js)                  Host (lib/index.js)
├─ DOM injector                          └─ Auto-fill
│   MutationObserver on the models page      settings/document-updated →
│   → mounts EffortEditor in each            invalidates the host cache;
│     model row's disclosure                 browser idle pass fills models
│   → sniffs the official Input-types     (knowledge base + inference)
│     and Reasoning-levels controls
├─ Composer injection
│   MutationObserver on the document
│   → ComposerSlider (root pane)
├─ EffortEditor (React component)
│   default effort / endpoint compatibility /
│   auto-adapt (zoned suggestions) / committed with the card's Save
│   └─ drives the official controls on rows that ship them:
│       Input-types checkboxes · Reasoning-levels switch and rows
│   └─ level checkboxes / wire values / modality toggle on older kernels
│   └─ writes settings.mutate (llm-pi-ai)
```

- `suggestEfforts()` in `src/knowledge.ts` is the knowledge base + inference engine — a pure function shared by host and browser.
- `reconcile()` in `src/client/injection/models-page-editor.ts` locates model rows and mounts the editor; `src/client/index.ts` assembles the browser half, one module per seam in `src/client/injection/`.
- `driveOfficialReasoningLevels()` in `src/client/injection/official-reasoning.ts` enters a suggested ladder into the official Reasoning levels block — one action per round, the block re-read before each, because its rows are keyed by position.
- `createEditorApi()` in `src/client/ops.ts` writes the declarations via `settings.mutate`, preserving every other row field and retrying once on a revision conflict.

## Development

```bash
npm run typecheck   # tsc strict check on src
npm test            # vitest: knowledge / inference / autofill / DOM injection / writing
npm run build       # lib/*.js + lib/client.js (module-loader bundle)
```

The lockfile retains the upstream `0.3.0-rc.2` development baseline. From a clean checkout, `npm ci` installs dependencies and runs the build. Alternatively use `npm ci --ignore-scripts`, `npm run typecheck`, `npm test`, `npm run build` and `npm pack --ignore-scripts`. The generated `lib/` is tracked on this branch; commit it after changing source so the GitHub branch stays usable. [Earlier compatibility results](docs/compatibility-notes.md) are upstream history, not tests of this edition.

## Known limitations

- Injection depends on the official Models page's DOM (aria-label/class); an official upgrade may pause injection until adapted — the official page is unaffected meanwhile.
- The auto-adapt probe route answers **loopback and IP-literal hosts only** (the core `/api` Host-allowlist discipline without `trustedHosts`), and **never follows redirects** — a gateway listing its models only behind a 30x simply yields no endpoint evidence; Auto-adapt falls back to the knowledge base and protocol inference.
- `reasoningEfforts` declarations are suggestions — what an endpoint actually accepts is up to its docs; tweak in the UI. The knowledge base is not exhaustive; families without an effort ladder carry no entry at all. Levels come from the knowledge base rather than the endpoint's listing, which says whether a model reasons but not which levels it takes.
- What the official **Reasoning levels** control accepts is read off the page as a capability, never from a version number. On kernels through `0.3.0-rc.5` the Off row takes no API value, so a spelled Off (DeepSeek's `none`; 25 of the knowledge base's 98 ladders) is entered without it and named in the report; pi-ai's Gemini route offers five fixed levels sent under their own names, with neither Off nor max. The nearest value is entered and the miss is reported — see [compatibility notes](docs/compatibility-notes.md).
- Endpoint-compatibility switches are never auto-filled by design: they describe a gateway, not a model.
- The modality vocabulary follows pi-ai's core (`text` / `image` today); wider gateway support (PDF, audio, video) is recorded per family until the core vocabulary grows.
- Name-heuristic modality advice (vision-flavored ids) is deliberately low-confidence and labeled as such.
- Self-hosted relays: auto-fill pins `supportsDeveloperRole: false` on routes no official host claims (some upstreams reject the `developer` role); explicit values are never overwritten.
- Forced-thinking models (ladders without `off`, e.g. GLM-5.3): effort-less calls map to the vendor default instead of sending `thinking: disabled` — set `defaultGuard: false` to restore raw behavior. A route-level `reasoning` default covers the same calls without the guard: the adapter resolves `options.reasoningEffort ?? profile.reasoning`, so a route that names one never reaches the off-equivalent (and the guard steps aside for it).
- The guard's activity is reported inside the request-header section (`N` effort-less calls rewritten, and the model of the most recent one), so an installed-but-idle fallback is distinguishable from one that is working; the same report is served at `/dsh-better-reasoning-effort-flyibeat/headers-config`.
- **Credentials inside `headers` are not redacted on disk**: the read-only view masks them, but the settings document still holds them in clear text — treat it like an API key.
- **The request-header section's edit-state detection reads an unofficial signal** (the official row exposes no data attribute for its editor state); if an official build renames that class root, the section stops appearing — never breaking the page.
- **Only one `user-agent` rewrite should be active**: sibling header plugins land on the same layer; the plugin detects and reports known ones, but the last writer on the wire wins.
- The request-layer takeover relies on the official adapter creating a fresh SDK client per request — guarded by an end-to-end test that fails loudly if that changes.

## License

[HaoyueQin — MIT](LICENSE) and [HanaAyane — MIT](LICENSE-HanaAyane) are both included.
