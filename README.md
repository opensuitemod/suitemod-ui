# Suitemod UI

[![Latest GitHub release](https://img.shields.io/github/v/release/opensuitemod/suitemod-ui?logo=github&color=2757cc)](https://github.com/opensuitemod/suitemod-ui/releases/latest)
[![GitHub Actions on main](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml)
[![admin vitest line coverage](https://raw.githubusercontent.com/opensuitemod/suitemod-ui/coverage/admin-vitest.svg)](https://github.com/opensuitemod/suitemod-ui/tree/coverage)
[![guidance vitest line coverage](https://raw.githubusercontent.com/opensuitemod/suitemod-ui/coverage/guidance-vitest.svg)](https://github.com/opensuitemod/suitemod-ui/tree/coverage)
[![React 19](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://github.com/opensuitemod/suitemod-ui#install-in-a-react-19-project)
[![MIT license](https://img.shields.io/github/license/opensuitemod/suitemod-ui?color=53657d)](https://github.com/opensuitemod/suitemod-ui/blob/main/LICENSE)

Build a React 19 admin panel, add a guided tour to an existing application, or use both packages together. Your application keeps control of routing, permissions and data.

[Try the demo](#try-both-together) · [Install](#install-in-a-react-19-project) · [Documentation](docs/index.md) · [Shared layouts](design/README.md)

| Package | Use it for | Try it |
| --- | --- | --- |
| [Suitemod Admin](packages/admin/README.md) | Compose a panel from module pages, switch applications, find records, expose actions and display personal notifications. | [Directory demo](packages/admin/README.md#run-the-demo) |
| [Suitemod Guidance](packages/guidance/README.md) | Add searchable guides, checklists, multi-page tours and release notes to React. | [Member onboarding](packages/guidance/README.md#run-a-tour) |

## See the components in action

**Admin** · In the fictional Cedar Works directory, an administrator filters the staff list, edits a job title and jumps to another module with the keyboard.

![Filter staff, edit a job title, open Teams and switch themes](packages/admin/docs/admin.gif)

**Guidance** · A two-page tour takes the reader from the directory to the new member form. The tour waits for a valid email before continuing.

![The tour follows the reader to a new page and checks the email field](packages/guidance/docs/guidance.gif)

## Install in a React 19 project

Download [Admin](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-admin-0.1.0.tgz) or [Guidance](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-guidance-0.1.0.tgz) from the [v0.1.0 release](https://github.com/opensuitemod/suitemod-ui/releases/tag/v0.1.0). Verify the archive against `SHA256SUMS`, keep it in your project and install the file with npm. Admin also needs React DOM 19 and Tailwind CSS 4. Follow the [Admin stylesheet setup](packages/admin/docs/index.md#install-admin) or [Guidance setup](packages/guidance/docs/index.md#install-locally).

```sh
npm install ./suitemod-admin-0.1.0.tgz
npm install ./suitemod-guidance-0.1.0.tgz
```

## Try both together

Use Node.js 24 and npm. Skip the first two commands if you already have the UI repository open.

```sh
git clone --branch v0.1.0 --depth 1 https://github.com/opensuitemod/suitemod-ui.git
cd suitemod-ui
npm run setup
npm run demo
```

Open the printed local URL. In the fictional directory, open **Page help** and start the guided tour. In **Help center**, switch between **Standard** and **Sidebar**. Choose **What’s new** to open a guide from an update. Stop the demo with Ctrl+C.

For a working Rust backend, [run Platform Administration](https://github.com/opensuitemod/suitemod-platform#try-the-web-application) with the same UI packages.

## Reuse a layout

[Choose a package](docs/index.md) for your application. The [design guide](design/README.md) describes how to align a toolbar, center a document and reserve room for a guide menu. Both packages include the same [layout styles](design/layouts.css) in their CSS entry points. No separate theme installation is required.

## Develop and verify

Keep the two npm lockfiles independent. The root is a private command runner. Each package can be installed from its own local archive. The Admin entry for Guidance is optional.

```sh
npm run check
(cd packages/guidance && npx playwright install chromium)
npm run check:package
```

The last command installs the packed packages in temporary React projects and runs Chromium with accessibility checks for Admin alone, Guidance alone and both together.

## Line coverage

The two badges measure Vitest line coverage of each package’s TypeScript and TSX source, including files with no hits. Playwright exercises the packed components separately. Its browser interactions do not contribute to these percentages. [See line counts and the measured commit](https://github.com/opensuitemod/suitemod-ui/tree/coverage). To reproduce the measurement from the repository root, run

```sh
npm run setup
npm --prefix packages/admin run coverage
npm --prefix packages/guidance run coverage
```

[Admin contribution guide](packages/admin/CONTRIBUTING.md) · [Guidance contribution guide](packages/guidance/CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

[Report a bug or request a feature](https://github.com/opensuitemod/suitemod-ui/issues/new/choose)
