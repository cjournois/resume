---
name: create-job-offer-letter
description: Polish a short French cover letter (150–250 words) for a specific job offer or unsolicited application. Plain factual voice — never marketing, never LinkedIn-bio. Leads on AI/LLM solutions architect positioning. Output goes to docs/offers/<slug>/letter.md alongside the analysis.
metadata:
  domains: [career]
  languages: [fr]
---

# Cover letter — AI Solutions Architect

## Goal

Turn the offer analysis into a tight, send-ready letter in **French** that lands the interview. Short, factual, no filler — the voice of a senior practitioner stating where they are and what they want, not a candidate selling themselves.

## Language

**Always French.** Even when the offer is in English (Anthropic, Mistral en EN, etc.), the letter is written in French. The user's letters are sent in French regardless of the posting language — it is a deliberate choice, not a fallback.

If the user explicitly requests English for a specific letter, fall back to a one-off English version, but do not change the skill default.

## Boundary with `analyze-job-offer`

- The analysis lives at `docs/offers/<slug>/job-offer-analysis.md`.
- The polished letter lives at `docs/offers/<slug>/letter.md` — same folder.
- They coexist on purpose: the analysis is internal research, the letter is what gets sent.

## Inputs

**Response-to-offer mode** (default):
- The analysis at `docs/offers/<slug>/job-offer-analysis.md` (frontmatter + body).
- The fetched posting URL when extra context is needed beyond what the analysis captured.

**Unsolicited mode**:
- A company name + careers page URL or short description.
- No analysis file required. Infer the implicit role from the company's public profile.
- Frame paragraph 1 around **"why this company"**, not "why this role".

## Voice — the anchor

Read [references/letter-response-to-offer.md](references/letter-response-to-offer.md) and [references/letter-unsolicited.md](references/letter-unsolicited.md) **before drafting**. These are user-validated letters at the current career stage (7+ years of professional experience, architect-senior level). They are the canonical voice anchors — match their **register**:

- Short declarative sentences.
- Plain first-person. No rhetorical flourish, no abstract value propositions.
- Polite without being deferential. Direct without being curt.
- **Open on substance, not on the act of writing.** Avoid `Je vous écris parce que`, `Je vous contacte pour vous indiquer`, `Je me permets de vous contacter` — those read as junior / student-era. Open on what you do, on the company signal that's relevant, or on the role the offer names. The fact that you are writing is implicit; do not justify it.
- Building blocks for a 7+ years pro: `Je suis architecte technique`, `Le poste de [titre] croise exactement`, `Votre projet [X] recoupe ce que je sais cadrer`, `Dans mon poste actuel`, `En parallèle, je construis`, `Disponible pour un échange`.
- The letter explains a situation and makes an ask. It does not pitch.

Inherit the `create-email` skill for the FR banned phrases and overall structure (situation → complication → action). Skip its EN guidance — it does not apply here.

### Tone — what to avoid

The previous drafts of this skill produced letters that read like recruiter copy. Watch for and rewrite:

- **Marketing register** — "Je serais ravi de", "Je serais en mesure d'apporter une véritable valeur", "Mon expertise me permettrait de" → cut. State the fact instead.
- **LinkedIn-bio framing** — "Architecte passionné par les enjeux de souveraineté", "Convaincu que l'IA transforme" → cut. The hook is factual, not aspirational.
- **Stacked superlatives** — "solide expérience", "forte conviction", "véritable expertise" → cut every adjective that does not carry information.
- **Generic value propositions** — "J'apporterais une vision stratégique" → replace with one concrete thing built or shipped.
- **Performance of motivation** — "Ce poste m'enthousiasme particulièrement parce que" → state what specifically caught your attention and stop there.

A useful test: would the response-to-offer or unsolicited reference letters contain this phrase? If not, the phrasing is over-polished.

## Header and greeting

One line above the greeting:

```
Rouen, le 6 juin 2026.
```

Greeting: `Bonjour,` — always, alone on its line. **Never `Madame, Monsieur`, never `Madame`, never `Monsieur`, never `À l'attention de`, never a named addressee block.** The letter opens cold and plain.

No sender block. No object line. No addressee block.

## Body structure — 3 paragraphs, 150–250 words total

### Paragraph 1 — Hook (40–60 words)

State the situation in one or two plain sentences: what you do now, what caught your attention in this offer/company.

- **Response-to-offer**: anchor on one specific thing from the posting (a mission, a stack choice, the company's product). Name it.
- **Unsolicited**: anchor on the company's mission or a public signal (a release, a positioning, a recent hire).

Lead with the AI/LLM solutions architect positioning. Do not dilute it. Do not perform enthusiasm.

**Validated hook patterns** (user-confirmed at the 7+ years pro register):

- **Response-to-offer** (Anthropic letter): two short factual sentences declaring the current situation, then one sentence naming what the offer matches. Concrete shape: *"Je suis [titre]. [Une phrase de scope actuel], et [un second axe pertinent]. Le poste de [titre exact de l'offre] croise exactement ces [deux] axes."* Works when the profile has two distinct strands that the target role reconciles.
- **Unsolicited** (Becquerel letter): name a concrete company signal first, then bridge to your scope of expertise. Concrete shape: *"Je suis [titre], basé à [ville]. Votre [signal concret — projet annoncé, mission, positionnement] — et [son implication naturelle] — recoupe ce que je sais cadrer : [trois axes courts]."* The opening **never** justifies the act of writing.

Both are calibration points for tone (plain declarative, named anchor, no preamble), not templates to clone verbatim.

### Paragraph 2 — Evidence (70–120 words)

**Pick one proof.** Two proofs make the paragraph read like a CV recap. Pick the single most relevant one for this offer:

- **LLM platform**: an industrialized LLM platform with long-/short-term memory and a custom MCP server, designed around enterprise needs for knowledge retention and information access. **NOT associated with the pharma / glass / port-industry accounts** — built as an internal R&D initiative, not pitched to those clients, not piloted there. Never imply otherwise.
- **OT/IT bridge**: connecting legacy industrial machines to modern stacks via OPC UA — anchored in the glass-manufacturing scale-up (around twenty sites, pilot → production).
- **Full-stack architect**: defining standards, templates, CI/CD pipelines and project workflows adopted across a 10-person team serving 3–4 enterprise clients in parallel (pharma, glass, port-industry).

Anonymize client names — "pharma", "verrerie", "industrie portuaire". Never name HAROPA, Verallia, etc.

Concrete verbs (`construit`, `mis en production`, `piloté`, `connecté`). No superlatives. State what was done, the scale, the outcome — nothing else.

### Paragraph 3 — Close (40–60 words)

In this order:

1. One sentence on the practical fit — what's relevant from your work to **their** specific problem. Concrete, not abstract.
2. Location, **only if relevant to the offer**: full remote, or hybrid within ~1h of Rouen.
3. The ask: a call or an interview. Plain. No flourish.

End with `Cordialement,` and the signature.

## Positioning anchors (the career narrative)

Stable across letters — keep them in mind even when not stated:

| Anchor | Use it for |
|---|---|
| **Target role**: AI/LLM solutions architect, firm | The hook's framing — never reframe as "tech lead", "DevOps", "full-stack engineer". |
| **Why moving**: an AI-centric mandate as the core role, not a side project | Subtext of paragraph 1 — adapt to the offer's wording, but the AI mandate drives the move. |
| **Company fit**: stable companies where IT is enabling **or** pure AI companies | Implicit motivation toward depth and tenure — never stated as "I want stability". |

## Source-of-truth notes (read before drafting)

Non-obvious facts the résumé bundles together but a careful reader must keep separate:

- **The LLM platform and the industrial-delivery work are independent workstreams.** They live inside the same Architecte Technique entry in the résumé, but the LLM platform was **not built for, not pitched to, not piloted at** the pharma / glass / port-industry accounts. Never write a sentence that implies otherwise.
- **The OPC UA program** is the 2021-2022 Référent Technique role — glass-manufacturing only, ~20 sites. The multi-sector pharma / glass / port-industry exposure is the current 2023+ Architecte Technique role. **Verb choice matters**: the role was technical authority on the program, not program management. Use `référent technique sur/du programme`, `intervenu comme référent technique`, `défini l'architecture`, `conduit la partie technique`. **Never** `piloté le programme`, `dirigé le programme`, `mené le programme` — those imply program ownership the user did not have.
- **Farewell** is a side-project (TypeScript / Bun / Ollama / MCP / k3s) — no Python, no industrial client deployment.

### Pre-draft checklist

Before writing a single paragraph, name the evidence anchor you intend to use and its **actual** audience / scope. If the draft pairs an anchor with a different audience or scope than this table allows, it is overclaiming — rewrite.

| Anchor | Real audience | Real scope |
|---|---|---|
| LLM platform (Assist Evolution) | not the industrial clients | internal R&D initiative |
| Farewell (side-project) | self-hosted, demo on request | side-project only |
| OPC UA program | glass manufacturing | ~20 sites, pilot → production |
| Current Architecte Technique | pharma / glass / port-industry | 10-person team, 3-4 accounts |

## Banned content (never in the letter)

In addition to all `create-email` FR banned phrases:

- **Client names** — anonymize as "pharma", "verrerie", "industrie portuaire".
- **Compensation expectations** — no number, no range, no "TJM".
- **Contract type** — no CDI, CDD, freelance, portage.
- **Years of experience as a number** — lead with what was built and shipped.
- **The Farewell project** — never named in the letter. It belongs in the résumé (and only verbally at interview).
- **Motivation clichés** — "passionné par l'IA", "j'aime relever des défis", "véritable opportunité", "rejoindre une équipe dynamique", etc.
- **Marketing language** — see "Tone — what to avoid" above.
- **Linking the LLM platform to named industries** — the LLM stream and the industrial-delivery stream are independent. Cite the platform as "industrialisée", "construite", "conçue autour des besoins de rétention et d'accès à la connaissance en entreprise"; never say it was pitché, présentée, piloted, or deployed at pharma / verrerie / port-industry clients.

## Output

Save to `docs/offers/<slug>/letter.md`. Create the folder if it doesn't exist.

To generate a send-ready PDF next to the markdown, run:

```bash
.claude/skills/create-job-offer-letter/scripts/letter-to-pdf.sh docs/offers/<slug>/letter.md
```

Produces `docs/offers/<slug>/letter.pdf` (A4, 2.5cm margins, Georgia serif, justified). The script uses Chrome headless — no pandoc/LaTeX dependency. See [scripts/letter-to-pdf.sh](scripts/letter-to-pdf.sh).

File format:

```markdown
Rouen, le <date>.

Bonjour,

<paragraph 1>

<paragraph 2>

<paragraph 3>

Cordialement,
Corentin Journois
```

No frontmatter, no comments, no headings inside the letter body.

## Process

1. Read the analysis at `docs/offers/<slug>/job-offer-analysis.md` (or the company URL for unsolicited mode).
2. Read both `references/letter-response-to-offer.md` and `references/letter-unsolicited.md` to re-anchor the voice.
3. Pick the **single** strongest evidence anchor for this offer (from the table above).
4. Detect mode: response-to-offer or unsolicited → adjust paragraph 1 framing.
5. Draft the letter inline in French, word-count in the 150–250 range.
6. Run the self-check below.
7. Write to `docs/offers/<slug>/letter.md`.
8. Surface the letter in the response so the user can copy/paste without opening the file.

## Self-check before saving

- Word count between 150 and 250? Tighten if over.
- Letter in French? (Always — unless user explicitly asked otherwise this turn.)
- **One** concrete proof, anonymized?
- Does paragraph 1 name something specific to **this** offer/company?
- Tone test: would the response-to-offer and unsolicited reference letters contain phrasing this polished? If yes, plain it down. Does the hook open on substance (not on `Je vous écris parce que`)?
- Any banned phrase from `create-email` FR list? Any forbidden mention (client name, comp, contract, years, Farewell)?
- Any marketing register from the "Tone — what to avoid" list?
- Is the close concrete (location only if relevant, plain ask)?

If any answer fails, fix before writing.

## References

- [references/letter-response-to-offer.md](references/letter-response-to-offer.md) — validated voice for **response-to-offer** mode. Real letter sent in reply to a posted role (Anthropic Applied AI Architect, Industries). Two-axis hook, single proof, location addressed.
- [references/letter-unsolicited.md](references/letter-unsolicited.md) — validated voice for **unsolicited** mode. Real letter sent to a local CLCC around its announced 2027 building project. Opens on the company signal, bridges to scope, mentions LLM platform as a deferred differentiator.

Both are at the 7+ years pro register. The earlier student-era letters (BTS/CESI 2018-2019) were removed from `references/` because they encouraged a junior register (`Je vous contacte parce que`, `Je me permets de vous contacter`) that misfits the current career stage.
