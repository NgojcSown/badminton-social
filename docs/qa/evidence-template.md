# QC review comment template

Copy the block below into the task comment when passing or failing a review. Replace every `<…>`. Remove
nothing: write `n/a (reason)` or `NOT RUN (reason)` instead. Attach screenshots/recordings via the task, and
reference them by file name.

```markdown
## QC review – <ITA-n> <title>

**Verdict:** PASS | FAIL (FAIL if any defect below is open, or any required check is FAIL/NOT RUN without CTO exception)
**Commit reviewed:** `<sha>` (`git log -1 --oneline`) **Reviewed on:** <date, host OS, Node, pnpm, Docker/Xcode versions>
**Test plan:** `docs/qa/m1-test-plan.md` §<task> + `docs/qa/regression-checklist.md`

### 1. What was checked

| Test ID | AC    | Result                | Evidence                      |
| ------- | ----- | --------------------- | ----------------------------- |
| T<n>-01 | <ac#> | PASS / FAIL / NOT RUN | see §2 item <k> / <file name> |

Acceptance criteria coverage: AC1 ✔ / AC2 ✔ / AC3 ✘ (defect D1) …
Negative cases run: <ids> (≥ 2 required).
Regression checklist: sections run <1–8>, skipped <…> because <…>.

### 2. Commands and outputs
```

$ <exact command>
<relevant output, trimmed to the lines that prove the result; keep exit code>
exit=<code>

```
(one block per command)

### 3. Screenshots / recordings
- `<file>`: <what it shows, which test ID, viewport/device/locale>

### 4. Defects
| # | Severity (blocker / major / minor) | Test ID | Steps to reproduce | Expected | Actual | Evidence |
|---|---|---|---|---|---|---|
| D1 | | | | | | |

(No defects: write "None".)

### 5. Not run / environment gaps
- <test ID>: <reason, e.g. no Android emulator> – needs CTO decision: accept | provide env

### 6. Notes for CTO approval
<risks, observations, follow-ups that are not defects>
```

## Rules

1. Quote real output. Never write "should work" or paste output from the engineer's comment as your own.
2. Every FAIL gets a numbered defect (D1, D2, …) with reproducible steps; engineer fixes and replies by number.
3. On re-review, only list changed results under a heading "Re-review round <n>", keep the same defect numbers, and re-run the regression checklist sections affected by the fix plus `pnpm verify`.
4. Severity: **blocker** = AC unmet, `pnpm verify`/`verify:db` red, data leak, secret committed; **major** = feature works but wrong behaviour in a documented case; **minor** = cosmetic/doc.
5. PASS hands the task to CTO for approval; QC does not approve its own review.
6. A review or e2e task with a FAIL verdict, or with any open blocker/major, never ends in done. Move it to in_review (or blocked) with the defect ids, and CTO creates the fix tasks. (ITA-51 rule 2.)
