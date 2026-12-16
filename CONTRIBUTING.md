# Contributing to OpenTheatre

Thanks for helping. This project touches patient safety, so a few rules matter more than usual.

## Ground rules

- **No real patient data, ever.** Not in code, issues, screenshots or test fixtures. Use synthetic data only.
- **Safety rules are code with tests.** Any change in `src/server/rules/` needs a test in `src/server/rules/rules.test.ts`.
- **The AI never writes to the record, and never does arithmetic.** Keep it that way: AI output is a suggestion a person confirms, and times, durations and counts are computed by code.
- **Clinical values need a source.** When you add or change a drug dose, an interval or a threshold, link the guideline in the pull request.

## Getting set up

```bash
npm install
pip install -r requirements-python.txt
echo AI_MODE=demo > .env.local   # offline, no AI needed
npm run dev
```

Before you open a pull request:

```bash
npm test          # rule tests
npm run lint
npx tsc --noEmit  # type check
```

## Workflow

1. Open an issue first for anything bigger than a small fix, so we can agree on the approach.
2. Fork, then create a branch: `feat/swab-count`, `fix/tourniquet-alert`.
3. Keep pull requests small and focused. Describe what changed, why, and how you tested it. Add screenshots for UI changes.
4. Use clear commit messages in the imperative: "Add swab count to nurse phone".

## Code style

- TypeScript, strict. Validate input with zod at API boundaries.
- Reuse what exists (`src/server/services.ts`, `src/server/rules/`, `src/components/ui/`) before adding new helpers or dependencies.
- Rule files import each other with `.ts` extensions so `node --test` can run them directly.
- Plain, short UI text that a nurse can read at a glance.

## Reporting bugs and security issues

- Bugs and ideas: open a GitHub issue with steps to reproduce.
- Security problems: please don't open a public issue. Contact the maintainers privately via the GitHub profile listed on the repository.

By contributing, you agree that your contributions are licensed under the Apache License 2.0.
