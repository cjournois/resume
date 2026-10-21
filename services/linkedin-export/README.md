# linkedin-export

Prints the resume data in `services/resume/public/data/{en,fr}/resume.json` as
**paste-ready LinkedIn text blocks**.

> [!NOTE]
> This does not sync automatically. LinkedIn has **no self-serve API** for writing
> profile experience, education, or summary — the only API that edits positions is a
> closed partner-only endpoint. Rather than automate the browser (which violates
> LinkedIn's terms and risks the account), this formats each field so you paste it in
> seconds. The resume JSON stays the single source of truth.

## Usage

```bash
cd services/linkedin-export
bun install

# Print every section
bun run format --locale en

# Print one section and copy it straight to the clipboard
bun run format --locale en --section about | pbcopy
```

Options: `--locale en|fr`, `--section all|headline|about|experience|education|skills|projects`,
`--help`.

## What maps where

| LinkedIn field        | Source                                                                          |
| --------------------- | ------------------------------------------------------------------------------- |
| Headline              | `about`                                                                         |
| About                 | `summary`                                                                       |
| Experience (per role) | `work[]` — title, company, dates, description + achievements, skills            |
| Education             | `education[]` — degree, school, dates                                           |
| Skills                | `skills[]` + each role's `work[].skills` (deduped)                              |
| Projects              | `sideProjects[]` — name, dates, description, skills, url (hidden ones excluded) |

## Locale note

A LinkedIn profile is single-locale by default. Pick the `--locale` that matches the
profile (or the secondary-language profile) you intend to paste into.
