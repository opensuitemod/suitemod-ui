# Design and page templates

Choose the layout by what the reader needs to do. Each layout fits the space available inside the application, including when the main navigation changes width. Import the stylesheet of the package you use.

| Task                                       | Layout                                                           | Example                                  |
| ------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------- |
| Read one document or a sequence of updates | `sm-reading` centers the column at up to 780px.                  | A policy, a guide or What’s New          |
| Browse a menu and read the selected item   | `sm-split` starts at the workspace edge and allows up to 1080px. | The Help Center with guide navigation    |
| Compare records across columns             | Use the available width of the host.                             | A directory with filters and row actions |

## Reading page

Keep the toolbar in the same wrapper as the content. Center the title and keep paragraphs aligned to the start of the line.

```tsx
import "@suitemod/admin/style.css";

export function ReadingPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="sm-reading">
      <h1 className="sm-page-heading">{title}</h1>
      {children}
    </article>
  );
}
```

## Page with local navigation

The wrapper sets the outer width. The feature owns its inner columns, focus and mobile interaction. In Guidance the menu becomes **Browse guides** when the component has less than 720px of usable width. Keep search visible when scrolling and highlight the current link.

```tsx
import { HelpCenter, type CenterOptions } from "@suitemod/guidance";
import "@suitemod/guidance/style.css";

export function GuidePage(options: CenterOptions) {
  return (
    <div className="sm-split">
      <HelpCenter {...options} layout="sidebar" />
    </div>
  );
}
```

## Customizing a module

Set variables on the module container to change its sizing without affecting the surrounding shell.

```css
.policy-library {
  --sm-reading-width: 700px;
  --sm-split-width: 1000px;
  --sm-heading-size: 26px;
}
```

Use the host’s paper, canvas, ink, muted, line and action colors. Verify contrast and keyboard focus in both themes. Check a phone, a wide screen and the main menu in both states. Long translated labels must wrap without obscuring controls.

Edit [layouts.css](layouts.css) once for both packages. The [build step](build-styles.mjs) embeds these rules into each archive. Keep panel-specific interactions in [Admin](../packages/admin/DESIGN.md) and help-specific interactions in [Guidance](../packages/guidance/docs/index.md). Promote a pattern here when two consumers need the same behavior.
