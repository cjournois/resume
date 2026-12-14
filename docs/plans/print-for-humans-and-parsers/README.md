# Print for humans and parsers

The printed résumé (every `/<locale>` and `/<locale>/<view>` page, A4, two pages) has to read the same way to a recruiter, an ATS parser and an LLM screener. Evidence and grades: [`docs/research/resume-print-pdf.md`](https://git.journois.com/cjournois/workspace/src/branch/main/docs/research/resume-print-pdf.md) in the workspace.

Status: shipped 2026-12-14. Decisions taken: static fonts local to this repo, 9 pt body, view summaries rewritten, no photo in the EN print, path locale precedence left as is (backlog).

## What the audit measured (2026-12-14)

Eight PDFs printed with Playwright on Chromium 160 (`tagged: true`), plus one real application `cv.pdf` from career (CDP print, Skia m158).

| Finding | Evidence |
|---|---|
| Every font embeds as Type 3, because Geist ships as a variable woff2 | `pdffonts`: 39 Type 3 dicts in `fr-dsi.pdf`; same in career's `cv.pdf` |
| Semibold text loses its spaces in the text layer | `pdftotext -raw`: `PROJETSPERSONNELS`, `CegepdelaPocatière-CECdeMontmagny`, `Architectureetorganisation`, `AgentsIA` |
| Static Geist instances cut from the same file fix it, still two pages | `fonttools varLib.instancer --static` at 400/500/600/700: CID TrueType, all spaces back, 8/8 PDFs at 2 pages |
| Print body text is tiny | bullets `print:text-[10px]` (7.5 pt), badges 8-9 px (6-7 pt), summary 12 px (9 pt) |
| Skills and side projects print in a two-column grid | the text layer reads across categories depending on the extractor |
| Education costs ~8 lines on page 2; page 2 ends ~25% empty in most views | rendered pages |
| `/fr` opens in English for an English-language browser | `resolveResumeLocale` ranks the path last (storage > browser > masterdata > path), asserted in `test/locales.test.ts`; views are exempt |

### Font size against the two-page limit (measured)

Bullets and paragraphs raised, static Geist, page counts for `en-ai, en-arch, en-dsi, en, fr-ai, fr-arch, fr-dsi, fr`:

| Variant | Pages | Overflow on page 3 |
|---|---|---|
| Static font only | 2 2 2 2 2 2 2 2 | none |
| 9 pt | 2 2 2 2 2 3 3 3 | 20 lines in 3 FR PDFs |
| 9 pt, one-column skills and projects | 2 2 2 2 3 3 3 3 | 6-16 lines (about one side project) |
| 10 pt, one column | all 3 | 16-37 lines |

9 pt fits two pages once education and skills are compacted (below); 10 pt needs editorial cuts on top.

## Mechanical changes (no content touched)

1. **Static fonts.** Ship static Geist 400/500/600/700 woff2 instances and use them for the résumé, so Chrome embeds CID TrueType. See decision 1 for where they live.
2. **Print sizes.** Bullets and paragraphs 12 px (9 pt), section and skill text at least 11 px (8.25 pt), no text under 8 pt.
3. **One reading order.** Skills print as one line per category, `Category: a, b, c` as plain text, not chips; side projects print in one column.
4. **Compact education in print.** One line per entry: school, degree, dates.
5. **Print regression test** in `e2e/print.e2e.ts`: `page.pdf({ tagged: true })` for every locale and view, then assert 2 pages, zero `/Subtype /Type3` in the bytes, and exact section headings and employer names in the extracted text (`pdfjs-dist` as a dev dependency, since CI has no poppler). It replaces the CSS-level letter-spacing check.

## Editorial changes (owner decides, see decisions)

- Summaries: 3-5 lines per view; detail moves to bullets. The DSI summary is ~10 lines today.
- Side-project text in print: one or two lines each, full text stays on screen.
- Phone printed as `+33 7 68 21 25 80`; `telNote` dropped from print.
- Photo: kept in FR, dropped from EN print.
- Print title: full name, no `/` (`Corentin Journois - CV - DSI-CTO`), since it becomes the suggested file name.
- Dates: keep `Jan 2023 - Aujourd'hui` (no evidence MM/YYYY parses better).
- Repeated employer blocks: keep one block per role (safest for parsers).

Nothing is deleted from the master `resume.json`; cuts go in view files or behind `printHidden`.

## Decisions for the owner

1. Static fonts: add an opt-in `fonts-static.css` export to `@cjournois/ui-components-ts` (library release, then bump here), or keep four woff2 files local to this repo?
2. Body size target: 9 pt (fits after the mechanical compaction) or 10 pt (needs the editorial cuts)?
3. Which editorial changes to apply, and who writes the shortened summaries?
4. Path locale precedence: should an explicit `/fr` or `/en` win over storage and browser language?

## Order

Static fonts, then the regression test (red on Type 3 first), then print layout and sizes, then editorial changes, then re-print the PDFs career attaches.
