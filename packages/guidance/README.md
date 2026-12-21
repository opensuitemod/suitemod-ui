# Suitemod Guidance

[![Latest GitHub release](https://img.shields.io/github/v/release/opensuitemod/suitemod-ui?logo=github&color=2757cc)](https://github.com/opensuitemod/suitemod-ui/releases/latest)
[![GitHub Actions on main](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/opensuitemod/suitemod-ui/actions/workflows/verify.yml)
[![guidance vitest line coverage](https://raw.githubusercontent.com/opensuitemod/suitemod-ui/coverage/guidance-vitest.svg)](https://github.com/opensuitemod/suitemod-ui/tree/coverage)
[![React 19](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://github.com/opensuitemod/suitemod-ui#install-in-a-react-19-project)
[![MIT license](https://img.shields.io/github/license/opensuitemod/suitemod-ui?color=53657d)](https://github.com/opensuitemod/suitemod-ui/blob/main/LICENSE)

Give users instructions beside the form they are editing. Add a Help Center to a React 19 application or use the built-in Suitemod Admin integration.

| Capability | What users and maintainers can do |
| --- | --- |
| Page help | Read Markdown beside a form, preview a field and keep unsaved input. |
| Guided tours | Follow controls across pages, tabs and dialogs, wait for valid input, pause and resume. |
| Help Center | Search from any guide, browse by module, follow previous and next links, bookmark articles and keep a personal checklist. |
| What’s new | Combine dated module releases and link to a specific announcement. |
| Visibility | Filter providers, articles, checklist steps, tours and announcements before delivery. |
| Authoring | Generate a Markdown draft, declare required headings and check workflow coverage in CI. |
| Read-only MCP | Let an authenticated client search and fetch visible articles through an optional server adapter. |

[Run a tour](#run-a-tour) · [Install Guidance](#connect-your-first-field) · [Integration and tours](docs/index.md) · [Authoring and access](docs/authoring.md) · [License](LICENSE)

## Run a tour

Use Node.js 24 and npm from `packages/guidance` in the Suitemod UI checkout. The example installs the packed library in a temporary Vite application. It needs no database, Admin installation or MCP server.

```sh
npm ci --ignore-scripts
npm run demo
```

Open the printed address and choose **Directory → Page help → Start guided tour**. Search for `noor@cedar.example` and select **Next → New member**. The tour continues on the form. Try an incomplete email, correct it, pause with Escape and resume. Change the team to **Inventory** and review the entry with its new assignment.

You can also start the form tour directly. The fictional Cedar Works directory never sends an invitation. Press Ctrl+C to stop.

<details>
<summary>Watch a tour across two pages</summary>

![The tour waits for a valid email address before the reader can review a directory entry](docs/guidance.gif)

</details>

The runnable source lives in `example/`. Use [the static build instructions](docs/index.md#build-the-static-demo) to host the same demo under a website directory.

## Choose the guide layout

Try **Help center → Sidebar** to browse collapsible modules beside the current article. On smaller screens use **Browse guides**. Choose **Standard** to return to the searchable index view.

Use `<HelpCenter {...options} layout="sidebar" />` or omit the layout for the standard version. Both share [the same feed and navigation](docs/index.md#choose-a-help-center-layout).

## Connect your first field

[Download Guidance 0.1.0](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-guidance-0.1.0.tgz) or run `npm ci --ignore-scripts` and `npm pack` in this package directory. Copy the archive to a React 19 project and run `npm install ./suitemod-guidance-0.1.0.tgz` there. The package includes ES modules, TypeScript declarations and CSS.

```tsx
import { Guidance } from "@suitemod/guidance";
import "@suitemod/guidance/style.css";

export function MemberEmail({ scope }: { scope: string }) {
  return (
    <>
      <Guidance scope={scope} context="users/create"
        endpoint="/office/guidance" helpUrl="/office/help" />
      <label>Work email <input type="email" required data-guide="email" /></label>
    </>
  );
}
```

Serve the [matching JSON feed](docs/index.md#serve-the-catalog) at `/office/guidance` and mount [HelpCenter](docs/index.md#connect-a-screen) at `/office/help`. Use a stable, non-secret scope per application, tenant and reader. Your server must filter the catalog before delivery. The static file in the demo is only for public examples.

## Choose an integration

- **React** includes English and Spanish controls. Supply your own articles, translations, permissions and notification delivery.
- **Suitemod Admin** adds page help and destinations to the shell. From this package directory run `npm run demo -- --admin /absolute/path/to/suitemod-admin-0.1.0.tgz` with an archive built in Admin. The example changes the frame while keeping the form and guide.
- **Suitemod Platform** demonstrates a tour across pages. Follow the [Platform demo setup](https://github.com/opensuitemod/suitemod-platform#try-the-web-application). Sign in and choose **Home → Page help → Start guided tour → Review user access**. Open **New user** at the last step. Its form has a separate tour that you start yourself.
- **Server tools** include a [workflow checker and optional read-only MCP adapter](docs/authoring.md). The Filament plugin is independent.

See [contributing](CONTRIBUTING.md), [security reporting](SECURITY.md) and [release notes](CHANGELOG.md).
