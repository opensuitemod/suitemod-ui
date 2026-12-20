# Suitemod Admin

Start with the [README](README.md), [composition guide](docs/index.md) and [design rules](DESIGN.md). Keep identity, authorization and data writes in the consumer. Components accept typed data and callbacks. Keep module registration explicit and test the host with optional resources present and absent.

Run `npm ci` for a fresh checkout and `npm run check` for changes. Verify the consuming example when changing the public exports, styles or navigation behavior. Preserve third-party license notices. Keep releases and publication subject to explicit approval.

Run `npm run check:package -- --browser` for public component, export, stylesheet or packaging changes. Install Chromium with `npx playwright install chromium`. Keep the example independent of sibling checkouts. Test a release tarball against the Platform consumer before requesting tag approval.
