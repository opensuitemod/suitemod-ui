# Suitemod Admin

[![Latest GitHub release](https://img.shields.io/github/v/release/opensuitemod/suitemod-ui?logo=github&color=2757cc)](https://github.com/opensuitemod/suitemod-ui/releases/latest)
[![GitHub Actions on main](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml)
[![admin vitest line coverage](https://raw.githubusercontent.com/opensuitemod/suitemod-ui/coverage/admin-vitest.svg)](https://github.com/opensuitemod/suitemod-ui/tree/coverage)
[![React 19](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://github.com/opensuitemod/suitemod-ui#install-in-a-react-19-project)
[![MIT license](https://img.shields.io/github/license/opensuitemod/suitemod-ui?color=53657d)](https://github.com/opensuitemod/suitemod-ui/blob/main/LICENSE)

Build a React administration panel from the modules your application enables. Register each module's pages once, share the navigation and table controls, and keep your routing, permissions and data access in the host application.

[Run the demo](#run-the-demo) · [Install Admin](#install-admin) · [Integration guide](docs/index.md) · [MIT license](LICENSE)

## What you can build

| Task | How Admin helps |
| --- | --- |
| [Combine modules](docs/index.md#register-pages) | Build the sidebar and page finder from the same resources and catch duplicate IDs before rendering. |
| [Include the Help Center](docs/index.md#include-the-help-center) | Choose a searchable index or a guide sidebar with Suitemod Guidance. Include tours, checklists and module announcements. |
| [Switch applications](docs/index.md#navigation) | Offer available destinations and let operators jump to a page with Ctrl+K or ⌘K. |
| [Notify people](docs/index.md#notifications) | Put an optional inbox in the header, show unread counts and confirm actions with accessible toasts. |
| [Browse a directory](docs/index.md#tables) | Sort and paginate in memory or request a page from your server. Rows adapt to narrow screens. |
| [Act on a record](docs/index.md#row-actions) | Keep the primary action visible, offer editing when allowed and group secondary actions in a keyboard-accessible menu. |
| [Inspect a record](docs/index.md#forms-and-inspection) | Show details in a side panel and return focus to the control that opened it. |

In this Suitemod Platform example, an administrator can review access and edit a colleague's profile. The protected administrator row omits Edit. The example supplies the fictional accounts, permissions, filters and saved views.

![Users with status, role labels and right-aligned record actions](docs/users.png)

## Run the demo

From `packages/admin` in the Suitemod UI checkout, use Node.js 24 and npm with access to the npm registry.

```sh
npm ci --ignore-scripts
npm run demo
```

Open the printed address. In the fictional Cedar Works directory, filter **People** to **Purchasing**. Open a profile, edit the job title and save. Press Escape to return to the same list. Use the row menu to star a colleague, or jump to **Teams** with Ctrl+K or ⌘K.

Changes last until reload. No invitations are sent. Ctrl+C stops the temporary Vite project. The demo installs the packed library and needs no database or other Suitemod checkout.

<details>
<summary>Watch the standalone directory demo</summary>

![Filter staff, edit a job title, jump to Teams and switch to the dark theme](docs/admin.gif)

</details>

The runnable source lives in `example/`. Use [the static build instructions](docs/index.md#build-the-static-demo) to host the same demo under a website directory.

To try page help alongside Admin, build this archive with `npm run check:package`. From `packages/guidance` in the same checkout, run `npm ci --ignore-scripts` and then `npm run demo -- --admin /absolute/path/to/suitemod-admin-0.1.0.tgz`. Use the file in Admin’s `dist/release` directory. The same form works with or without the Admin shell.

## Install Admin

[Download Admin 0.1.0](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-admin-0.1.0.tgz). The package ships ES modules and TypeScript declarations. Use React 19, React DOM 19 and Tailwind CSS 4. Laravel, Inertia, Suitemod Platform and Guidance are optional.

To produce the archive from `packages/admin` in the Suitemod UI checkout, run `npm ci --ignore-scripts` and `npm pack`. Copy the resulting file to your existing React project, then run the following from that project.

```sh
npm install ./suitemod-admin-0.1.0.tgz
```

Follow the [stylesheet setup](docs/index.md#install-admin) and [first page example](docs/index.md#register-pages). The example renders a directory for Harbor Works. The host must enforce access for every request.

## Contributing and support

See the [integration guide](docs/index.md), [contributor instructions](CONTRIBUTING.md), [security reporting policy](SECURITY.md) and [release notes](CHANGELOG.md). The button and input adapt the shadcn/ui New York registry under its [MIT license](SHADCN-LICENSE.md).
