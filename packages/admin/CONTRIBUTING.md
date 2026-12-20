# Contribute to Suitemod Admin

Use Node.js 24 and npm from `packages/admin` in the Suitemod UI checkout. Start with the [demo](README.md#run-the-demo) and [design conventions](DESIGN.md). Explain the workflow, affected screen sizes and expected result. Include a small reproduction using fictional data. Report sensitive issues through the [private reporting channel](SECURITY.md).

Keep the shared components independent of host routes, authentication, business rules and persistence. Test both the enabled and omitted cases for an optional action. Keep keyboard focus, accessible names and icon-only controls usable across screen sizes. Include light and dark screenshots for visible changes.

## Verification

```sh
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm run check:package -- --browser
npm audit --audit-level=moderate
```

The package check builds and packs the library, installs the archive into a disposable Vite project, checks its public imports and types and runs a production build. The browser flag also exercises the installed controls and scans the rendered example with axe. Generated artifacts stay under `dist/release`. Do not commit them.

The optional Suitemod Platform example exercises the host's permissions and user journeys. From the Platform root run `./applications/administration/run.sh --test-admin` with `suitemod-ui` beside `suitemod-platform`. For release preparation, verify the same consumer with the archive installed in place of the source link.

Preserve [third-party notices](SHADCN-LICENSE.md). Submit focused changes with tests, documentation and any compatibility notes. Publication and tagging are separate maintainer decisions.
