# Contributing to RTLGUARD

1. Install dependencies: `npm install`
2. Build TypeScript core: `npm run build`
3. Run Playwright-backed browser test suite: `npm test`
4. Build web inspector UI: `cd web && npm install && npm run build`
5. Every new rule must include a deterministic test fixture covering both true positive and clean-page non-regression.
