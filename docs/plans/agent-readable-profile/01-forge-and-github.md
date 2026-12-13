# 01 — Forge and GitHub, visible

> Plan: [README.md](README.md)

## Goal

Readers and crawlers see that the code lives on a self-hosted Forgejo, and find the GitHub profile.

## Steps

1. `public/data/{en,fr}/resume.json` `contact.social`: Forgejo renamed "Forgejo (self-hosted)" / "Forgejo (auto-hébergé)", GitHub `https://github.com/cjournois` added (icon `github`).
2. Same files: the Dramble side project states that it hosts the Forgejo forge where all the code lives, and that GitHub keeps only a few public repositories.
3. `src/component/resume/header.tsx` `PrintContact`: print the forge URL.

## Verification

- `just lint test` green. A test asserts that the printed contact shows `git.journois.com/cjournois` and that both social links render.
