# Choose a Suitemod UI package

Suitemod UI is a collection of React packages for modular applications. Install each package you use in the host. Each build includes the shared page layouts.

| I want to… | Use | The host supplies |
| --- | --- | --- |
| Build a panel from module pages | `@suitemod/admin` | Permitted resources, routes, records and actions |
| Add guides or tours to an existing app | `@suitemod/guidance` | A filtered guide feed, stable targets and a progress scope |
| Connect both packages | `@suitemod/admin/guidance` | Both packages, a context and URLs for help and updates |

## Run a local example

From the root of the Suitemod UI checkout, use Node.js 24 and run `npm run setup`. Choose one command.

| Command | Workflow |
| --- | --- |
| `npm --prefix packages/admin run demo` | Open a colleague’s profile and edit a job title. |
| `npm --prefix packages/guidance run demo` | Start a tour from the member form, then open the Help Center. |
| `npm run demo` | Try the same guides within the Admin shell. |

## Assemble a page

Use a single shell around the application. Pass the current page its authorized resources and use the page’s task to choose the layout. A table can use the entire workspace. A policy fits a centered reading column. A reference manual can use a guide menu beside the article.

```tsx
import { HelpCenter, type CenterOptions } from "@suitemod/guidance";
import "@suitemod/guidance/style.css";

export function ReferencePage({ options, toolbar }: {
  options: CenterOptions;
  toolbar: React.ReactNode;
}) {
  const split = !options.updates && options.layout === "sidebar";
  return (
    <div className={split ? "sm-split" : "sm-reading"}>
      {toolbar}
      {options.updates && <h1 className="sm-page-heading">What’s new</h1>}
      <HelpCenter {...options} />
    </div>
  );
}
```

The wrapper keeps the toolbar and content aligned. In a host using the Admin adapter, render its `help.updates` directly because the adapter already supplies the title. Keep authorization in the application server. Verify access again when someone opens a bookmarked guide.
