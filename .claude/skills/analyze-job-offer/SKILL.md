---
name: analyze-job-offer
description: Analyze a job posting against the user's resume and produce a dual-perspective French markdown analysis under docs/offers/<slug>/. Use when the user shares a job offer URL, asks to evaluate a posting, or drops a new folder under docs/offers/ with only YAML frontmatter. Pure analysis — no application letter (see create-job-offer-letter).
metadata:
  domains: [resume]
  languages: [fr]
---

# Analyze a job offer

## Goal

Produce a **French**, two-perspective analysis of a job posting at `docs/offers/<slug>/job-offer-analysis.md` so the user can decide whether to apply, tailor heavily, or skip.

The analysis is **internal research**. It is never submitted. The application letter is a separate, user-driven artifact (see [create-job-offer-letter](../create-job-offer-letter/SKILL.md)), which also carries the [Anthropic candidate AI guidance](https://www.anthropic.com/candidate-ai-guidance) rule.

## Inputs

| Source | Path | Use |
|---|---|---|
| Posting URL | `url:` in the offer's frontmatter | Fetched live, ground truth for the analysis |
| FR resume | `services/resume/public/data/fr/resume.json` | Source of truth — the user's current portfolio |
| EN resume | `services/resume/public/data/en/resume.json` | Fallback when a skill / experience is only listed in EN |
| Skills taxonomy | `services/resume/public/data/{fr,en}/skills-categories.json` | Cite parent `section` names in the `Compétences` buckets |
| Enterprise registry | `docs/offers/enterprises.yaml` | Cross-check `sector`, `unsolicited_application`, `last_contact` |

The resume JSON files are a **living portfolio**, not a snapshot — re-read them every run.

## Process

1. **Locate the offer file.** Either the user gives a URL (create the folder and stub frontmatter), or they point to an existing `docs/offers/<slug>/job-offer-analysis.md` with the YAML frontmatter pre-filled. Slug format: `<company-slug>-<role-slug>` in kebab-case.
2. **WebFetch the `url:`.** Always. Fail loudly if the URL is dead, paywalled, or returns thin content (greenhouse / lever sometimes do — ask the user to paste the posting body in that case). The analysis must be grounded in the actual posting text, not assumptions.
3. **Read the resume sources** listed above. Treat the FR resume as primary; consult EN only when an item is missing in FR.
4. **Reconcile `docs/offers/enterprises.yaml`.**
   - If the company is missing, add a stub entry (`title`, `sector`, `job_offers_url`, `unsolicited_application: false`, `last_contact: none`).
   - When the analysis lands, update `last_contact:` to today's ISO date (`YYYY-MM-DD`).
5. **Fill the frontmatter** per [references/template.md](references/template.md). All fields are required; use `null` (not omission) for unknown values so downstream consumers can tell "unknown" from "absent".
6. **Write the body** following the template structure — a single H1 title, then two H2 persona passes, each with `Missions`, `Compétences`, `Comparaison à mon CV`, and `Verdict`. Read [references/example.md](references/example.md) before drafting to match tone and depth.
7. **Self-check.** Every claim under `Comparaison à mon CV` must trace back to a concrete entry in `resume.json` or to the fetched posting text — no fabricated experience, no extrapolated skill.

## Frontmatter — authoritative schema

```yaml
url: <posting URL>                          # required
company: <company name>                     # required
role: <role title, French if available>     # required
location: <city or "Remote">                # required, null if not stated
remote: onsite | hybrid | remote | null     # required, null if not stated
salary: <range like "90-120k EUR"> | null   # required, extracted from the posting; null if the offer does not state one
status: identified | analyzed | applied | interview | rejected | offer
applied_date: YYYY-MM-DD | null
```

The order is fixed. `status` starts at `analyzed` once this skill runs.

## Body structure

Single H1, two H2 passes. Inside each pass: four H3 subsections. Comparison and Verdict are **prose**, not bullet lists.

```markdown
# <Titre extrait, en français>

## Vu par un senior du poste
### Missions
### Compétences
### Comparaison à mon CV
### Verdict

## Vu par un RH senior
### Missions
### Compétences
### Comparaison à mon CV
### Verdict
```

The `Compétences` section in each pass uses three buckets: **Acquises**, **À renforcer**, **À apprendre**. When citing a skill, name the parent `section` from `skills-categories.json` (e.g. `Plateforme et infrastructure`, `IA et technologies émergentes`) — do not invent section names.

`Verdict` ends with one of: `apply`, `tailor heavily`, `skip` — followed by one or two sentences of justification.

## Persona briefs

**Senior du poste** — a senior practitioner already in that exact role at a comparable company. Weighs technical depth, system thinking, day-to-day fit, and whether the candidate's stack maps to the posting's stack.

**RH senior** — a senior recruiter / talent partner. Weighs trajectory coherence, signals of seniority, communication clarity from the CV, salary-band fit, and red flags (gaps, jumps, mismatched scope).

The two passes are independent. They may reach different verdicts — that is informative, not a bug.

## What this skill does NOT do

- It does not draft a candidature letter. → [create-job-offer-letter](../create-job-offer-letter/SKILL.md)
- It does not edit `services/resume/public/data/**` — the resume is the source of truth, not the output.
- It does not submit, email, or post anything.

## References

- [references/template.md](references/template.md) — empty skeleton, copy into each new offer folder.
- [references/example.md](references/example.md) — illustrative worked analysis to match tone and depth.
