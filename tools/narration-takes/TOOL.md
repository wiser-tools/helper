---
name: narration-takes
description: Stage narration sources, file and validate take evidence, and update an eligible scene current pointer against its expected prior registry
version: 0.2.0
runs: local
asks:
  - save this recorded take with its word timings
  - verify that the saved narration audio matches its record
  - mark the checked voiceover take as current for this scene
  - stage the narration audio file for the take in this scene
  - check whether this saved take is complete enough to use
  - keep takes from the other scenes when switching to this retake
---

# Narration Takes

Wiser's local helper files take records and audio in the person's project and reads the audio back with ffprobe. Without the helper, the app can identify the selected take and prepare its inputs. Tell the person which staging, filing, validation or registry result needs the helper (`helper/RUNNING.md`), make nothing in its place and continue independent work.

Read `producer/narrate/SKILL.md` steps 2, 4, 7 and 8 before calling. Narrate selects the scene, route and settings, handles cost and retakes, and judges sentence presence. The Editor owns the filing contract in step 7. This tool handles only the selected evidence. It installs nothing, uses no configuration, credentials, model or network, and never synthesizes audio.

## Inputs

Treat `<stage_result>`, `<prepared_text>`, `<pcm_descriptor>`, `<timings>`, `<call>`, `<check>` and `<settings>` as data. Ask the caller to resolve a missing or ambiguous production, scene, take or input. Open only named evidence and never discover or choose a replacement.

Use an existing production in the person's project (`projects/<slug>/`, or the existing location in an older `work/` folder). Paths must be absolute with no ASCII control characters or `..` component. The tool opens screened, resolved paths and checks filesystem device and inode. It refuses protected `memory`, `.env`, `.env.*`, `auth-provider.env`, `credentials.json` and credential paths, multiply linked input files, dangling links, linked destinations, scene paths escaping the production, and writes inside the tool. Scene ids use lowercase ASCII letters, digits and hyphens. Each cid is a UUID.

## Commands

From this tool's directory, prefix each command with `node scripts/narration-takes.js`.

```text
help
stage --production DIR --scene ID --route ROUTE --source FILE --bytes N --sha256 HASH [--cid UUID]
file --production DIR --stage JSON --prepared JSON --pcm JSON --timings JSON --call JSON [--check JSON] [--expected JSON]
validate --production DIR --record JSON [--settings JSON]
current --production DIR --record JSON --settings JSON --expected JSON
```

`--help` and `-h` work at top level and on each operation before dependency checks. Pass each flag once with a separate value. Unknown flags, including `--install` and `--env`, are refused. Work success prints one JSON object, exit 0. Refusals give the cause and fix on stderr, with empty stdout and exit 1.

## Dependencies

Check Node 22 or newer with `node --version`; only built-ins are used. For `file`, `validate` and `current`, check `ffprobe -version` for independent source and aligned-audio readback. Help and staging need no ffprobe. A missing dependency stops the operation by name.

## Operations

### stage

Supply the source's positive byte count and its SHA-256 as 64 lowercase hexadecimal characters. The destination is `<production>/narration/<scene>/`. Stage refuses a symlink source and exclusively copies the named regular file, including across volumes. It verifies the source, flushes the new copy, then rechecks both against the supplied identity before it removes any gateway source. Existing destinations are refused.

| Route | Exact source | Staged name and source disposition |
|---|---|---|
| `elevenlabs` | Gateway `outputs/<uuid>.mp3` | `<cid>.mp3`. Remove only the verified gateway file as the last media operation. |
| `heygen` | Gateway `outputs/<uuid>.wav`, from `heygen.speech.synthesize`'s returned `file` with `path`, `bytes`, `sha256`, `media_type: "audio/wav"` | `<cid>.source.wav`. Same verified gateway removal. |
| `chatterbox` | Caller-named local WAV | Generate a new UUID, copy to `<cid>.source.wav` and retain the original. |

For both gateway routes the source must sit directly in `outputs`, the production must resolve outside the gateway home, and the filename UUID supplies the cid. Optional `--cid` must match it. Chatterbox refuses `--cid`. Never list the gateway directory or open another file there. An interruption can leave a new copy. Inspect only the named source and destination before recovery.

Save the exact stdout object to a caller-named JSON handoff for `file`. It contains `ok`, `route`, `scene`, `cid`, the absolute staged `source`, and `file: {bytes, sha256}`.

### file

Use the saved stage result, Speech Preparation's `text` result and `pcm` descriptor, the word array from `character-timings` or Transcribe Audio `align`, and the actual call facts. Run `illustrator/speech-preparation/TOOL.md` on the staged source first, writing the aligned `<cid>.wav` beside it. Optional `--check` carries Narrate's actual check. Optional `--expected` is for completion only.

- **Text.** Prepared version 1 contains `version, route, script, submitted, tokens, words, correspondence`. Both text objects contain `text, code_points, sha256`. Match the route, original tokens and submitted substrings. Each correspondence entry has `script_index, script_token, route_word, route_start, route_end, spoken_start, spoken_end`. Indices match the original token order, route ranges are ordered and disjoint, and each nonempty spoken span lies within its route span. Take text and hash come from `prepared.script`, and `characters` from `prepared.submitted.code_points`. Both texts must have 1–5,000 Unicode code points. Never replace the original script with route text.
- **Audio.** The PCM descriptor has `ok, usable, basis, removed, stated, rate, channels, codec, time_base, sample_count, bytes, sha256, output, source`. Its `source: {path, before, after}` must match the staged source and identities. For usable audio, `output` must be the aligned WAV beside the source. Verify its bytes, SHA-256, 16-bit little-endian PCM, rate, channels, time base (1/sample_rate) and sample count on disk with ffprobe and a file hash. For an unusable descriptor, `codec, time_base, sample_count, bytes, sha256, output` must all be null. `aligned_file` has exactly `name, bytes, sha256, sample_count`. PCM sample count stays unchanged. MP3 must match decoded source samples minus manual removal within 1,152 samples (one MP3 frame). Duration in seconds is aligned `duration_ts / sample_rate`. An unknown or unusable preparation can file unfinished evidence with its delay and `aligned_file: null`; use the decoded source clock until completion. Retain the source. Unknown or unusable audio cannot become current and never requests another synthesis.
- **Call.** `--call` contains exactly `action` and `inputs`, extracted from the real call. Refuse extra keys, vendor envelopes, paths, addresses, credentials, output-format transport fields and invented voice ids. Closed fields validate shape. Narrate supplies provenance.

| Route and action | Exact input facts |
|---|---|
| ElevenLabs · `elevenlabs.speech.synthesize` | `voice_id, model_id`. Model is `eleven_v4`, `eleven_v4_turbo`, `eleven_v3` or `eleven_multilingual_v2`. |
| Chatterbox · `chatterbox.synthesize` | Copy `reference_sha256, settings` from the synthesis record. Retain the original 24-bit PCM WAV. |
| HeyGen · `heygen.speech.synthesize` | `voice_id, model, expressiveness_boost` and optional `language`. Model is `heygen-voice-1`, `heygen-voice-1-turbo` or `heygen-voice-1-turbo-free`; boost is finite in [0, 1]. |

ElevenLabs and HeyGen `voice_id` is 1–128 ASCII letters, digits, underscores or hyphens. A HeyGen call language has 2–3 ASCII letters followed by zero or more hyphenated groups of 2–8 ASCII alphanumerics, at most 32 characters total. Use prepared route `heygen`. Give Speech Preparation `character-timings` exactly `{"original_characters":[...]}` from the answer, and pass its word-timing array as `--timings`. Both HeyGen WAVs must be 16-bit PCM, mono, 44,100 Hz, with unchanged sample count, delay basis `pcm`, zero samples removed and `stated_skip_samples: null`. Refuse unknown or MP3 delay. Use measured aligned duration, never the vendor duration.

Chatterbox settings require `device: "mps"`, `exaggeration, cfg_weight, seed, trim_db, mark_gap_s, sentence_gap_s`, and `max_words` or saved prototype `piece_words`. Also accepted are `seed_step, repetition_penalty, min_p, top_p, temperature`, prototype `model: "ResembleAI/chatterbox"` and `package: "chatterbox-tts 0.1.7"`. Seed is a nonnegative safe integer or the saved literal `20261026 plus the piece's index`; step and word counts are positive safe integers. Other numeric values are finite and nonnegative except `trim_db`, which may be negative.

**Check and record.** The step-7 take holds `scene, cid, route, action, inputs, text, text_sha256, characters, duration, file, date_filed, timings, delay, aligned_file`, plus `check` when supplied. Use the measured audio and the same shape on all three routes. Each timing has `text, start, end` in seconds. Preserve the original JSON number lexemes. Delay holds `samples_removed, sample_rate, basis, stated_skip_samples`. Existing xAI take records without `route` are read-only. Their action is `xai.speech.synthesize` with `voice_id, language, timings: "words"` and optional `speed` (0.25–2), `sample_rate, bit_rate` (positive safe integers) and boolean `text_normalization`.

A missing check leaves evidence unfinished. For pass/fail, `check` has exactly `result` and `transcript`. The existing UTF-8 transcript must be named `<cid>-transcript-YYYY-MM-DD.txt` beside the take. All routes refuse an empty or whitespace-only file. New routes require Transcribe Audio's header. A pass needs a nonempty speech body. A fail can retain a header with a blank body when no speech was found. The filename binds it to the cid. A same-day replacement from Transcribe Audio remains this take's transcript without changing the record. A retrospective copy from the same source may retain the original audio header. For explicit non-English `unchecked`, use exactly `result` and `language`. Alignment never supplies a sentence-presence judgment.

Validate the whole proposal before writing `<cid>.json`. Refuse an existing take unless a separate `--expected` snapshot matches its exact bytes and the change only completes missing evidence. Preserve all existing evidence and the filing date. For `aligned_file: null`, verified preparation of the same source may replace delay and duration and add the WAV. A returned check can complete a take without synthesis. The result is the read-back validation of the filed record.

### validate

Read the named take and its named files only. Strict JSON refuses duplicate decoded keys, extra or missing fields, booleans for integers and non-finite numbers. Validate location, scene, cid, action, route inputs, original hash, token spelling and order, source and aligned file identities, delay, WAV codec, depth, channels, rate, sample count, time base, duration and transcript state. Recheck source identity after readback. Word starts are nondecreasing and `0 <= start <= end <= sample_count / sample_rate` on usable audio, compared as exact rationals from the original number lexemes. Legacy xAI is exempt from aligned-duration equality only; the aligned clock still bounds its timings.

Optional `--settings` compares the caller's selected settings against the take. Validate any existing registry's closed shape. Where it names this take as current, report `registry_settings_match`. A mismatch is a valid result after a settings change; narrate that scene again under the production's settings. Valid legacy settings without `route` are accepted unchanged. For a passing check use English (`en` or `eng`, case-insensitive, optional subtag) from supplied or applicable current settings. Without either, validation uses the call language for legacy xAI. A new-route pass without applicable English settings remains valid but ineligible. Non-English promotion requires explicit `unchecked`.

Success returns `ok: true, valid: true, eligible, reasons, record, scene, cid, legacy`, plus `registry_settings_match` when applicable. Eligible evidence permits Narrate to request `current`. Retain valid failed or unfinished evidence for resume. For ineligible takes, `reasons` names the failed or unfinished check, unknown or unfinished audio, or missing English settings for a pass. Malformed evidence exits 1.

### current

Supply full settings and a separate `--expected` snapshot of the previously read registry's exact bytes, or a file containing JSON `null` for prior absence. Even a formatting change conflicts. The live target cannot be its own snapshot here or for take completion. If the prior state changed, reread it and let Narrate reconcile the decision. Never guess a snapshot.

New settings contain `route`, `language` at `settings.language` for Publish Video, and every route input in the table above, excluding text and timings. For HeyGen these are exactly `route, language, voice_id, model, expressiveness_boost`; the required settings language must equal the call language if supplied. Chatterbox retains its nested `settings`. Legacy xAI settings keep their call fields except `timings`, with no `route`. Narrate decides and supplies any approved settings change.

Lock the registry, read it afresh, compare the prior snapshot, and validate the whole take against the supplied settings. Unknown or unfinished delay/audio, an absent or failed check, an English unchecked state, a pass without its transcript, or a non-English take without its explicit matching unchecked language cannot be promoted. Revalidate just before writing and reread prior bytes. Refusal preserves the previous pointer. Read the published registry back and compare it to the intended update. Success publishes settings and only this scene's cid, preserves other scenes, and returns `ok, current: {scene, cid}, registry`.

## Writes and recovery

No dependency, consent marker, cache or configuration is written.

| Write | Destination and lifetime |
|---|---|
| Staged source and resumable take JSON, including source/aligned identities and cid-bound transcript name | `<production>/narration/<scene>/`. Speech Preparation writes the aligned WAV, and Transcribe Audio writes the transcript there. The caller saves the stage handoff at its chosen JSON path. |
| Current registry | `<production>/narration/narration.json`, with `settings` and `scenes: {<scene>: {cid}}`. |
| Temporary publication sibling and writer lock | `.narration-takes-<uuid>.tmp` beside the take or registry, and `<production>/narration/.narration-takes.lock`. |
| Offline test WAVs, decoded MP3, fabricated evidence and staged copies | OS-temporary directories, removed after each case. A kill can leave one. |

All cooperating record writers use the same lock. For new records, completions and registry updates the tool writes and fsyncs a sibling before rename, checking that a new record's destination is still absent. A writer ignoring the lock can race the last comparison and rename. On ordinary failure remove only this run's temporary sibling and lock. After a kill inspect the interrupted writer before removing either. Retain source media, records and transcripts and resolve the named hash, token, clock or schema discrepancy before retrying.

## Tests

Run `node --test tests/*.test.js` here. Offline tests decode the committed 0.25-second synthetic MP3 with existing FFmpeg and use ffprobe. No test installs, downloads or contacts a service. Runtime operations need only the dependencies above.
