# User Guide

## CLI Scanning
```bash
node dist/cli.js init
node dist/cli.js scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
node dist/cli.js baseline update --url http://localhost:3000
node dist/cli.js compare --url http://localhost:3000
node dist/cli.js report --format html
```

## Suppressing Known Exceptions
Add rules to `suppressions` in `rtlguard.config.ts`:
```ts
suppressions: [
  { ruleId: "typography/mixed-numeral-systems", selector: "body", reason: "Code samples use ASCII digits" }
]
```
