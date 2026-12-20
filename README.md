# Suitemod UI

Build React applications from modules that share navigation, page layouts and in-app help. Choose the parts your application needs. Your backend owns permissions, data and writes.

| Package | Use it for | Try it |
| --- | --- | --- |
| [Suitemod Admin](packages/admin/README.md) | Compose a panel from module pages, switch applications, find records, expose actions and display personal notifications. | [Directory demo](packages/admin/README.md#run-the-demo) |
| [Suitemod Guidance](packages/guidance/README.md) | Add searchable guides, checklists, multi-page tours and release notes to React. | [Member onboarding](packages/guidance/README.md#run-a-tour) |

## Install in a React 19 project

Download [Admin](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-admin-0.1.0.tgz) or [Guidance](https://github.com/opensuitemod/suitemod-ui/releases/download/v0.1.0/suitemod-guidance-0.1.0.tgz) from the [v0.1.0 release](https://github.com/opensuitemod/suitemod-ui/releases/tag/v0.1.0). Verify the archive against `SHA256SUMS`, keep it in your project and install the file with npm. Admin also needs React DOM 19 and Tailwind CSS 4. Follow the [Admin stylesheet setup](packages/admin/docs/index.md#install-admin) or [Guidance setup](packages/guidance/docs/index.md#install-locally).

```sh
npm install ./suitemod-admin-0.1.0.tgz
npm install ./suitemod-guidance-0.1.0.tgz
```

## Try both together

Use Node.js 24 and npm in this directory.

```sh
npm run setup
npm run demo
```

Open the printed local URL. In the fictional directory, open **Page help** and start the guided tour. In **Help center**, switch between **Standard** and **Sidebar**. Choose **What’s new** to open a guide from an update. Stop the demo with Ctrl+C.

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

[Admin contribution guide](packages/admin/CONTRIBUTING.md) · [Guidance contribution guide](packages/guidance/CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)
