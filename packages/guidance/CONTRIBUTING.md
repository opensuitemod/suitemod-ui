# Contributing to Suitemod Guidance

Start with the [demo](README.md#run-a-tour) using Node.js 24. Keep articles, authorization decisions and notification delivery with their application. Reproduce problems using fictional content and a short sequence of steps. Include the viewport, browser, keyboard or pointer actions and the expected result. Use the [private reporting channel](SECURITY.md) for security issues.

## Verify a change

```sh
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run check:package -- --browser
```

The last command tests the archive in a temporary React application without Admin or the MCP SDK. To verify the optional integration, build Admin separately and run this from Guidance.

```sh
npm run check:package -- --browser --admin /absolute/path/to/suitemod-admin-0.1.0.tgz
```

Exercise the narrow dialog, keyboard focus, invalid fields and a paused tour. For changes to page handoff, check a host with multiple routes and a user whose access changes. Never put private content in the public demo.

Run `npm run benchmark` to compare first search and repeated searches on the same synthetic feed. Record Node version and machine conditions. Timings cover search alone and fluctuate between runs.

Keep a change focused. Update the public examples and relevant tests together. Preserve the MIT license and check third-party notices.
