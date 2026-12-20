# Add a Help Center to React

Use Guidance directly or with Suitemod Admin. The host selects the signed-in reader, checks access, and serves a fresh JSON catalog. Keep guides in the module that owns the task.

## Install locally

Run these commands from `packages/guidance` in the Suitemod UI checkout using Node.js 24.

```sh
npm ci --ignore-scripts
npm run check
npm pack
```

Copy the archive into your React 19 application. Run `npm install ./suitemod-guidance-0.1.0.tgz`. The package includes ES modules, declarations and CSS. Rebuild linked checkouts after editing.

## Try the member form

From the prepared package directory, run `npm run demo`. Open the printed address and choose **Page help → Start guided tour**. Use fictional values. An incomplete work email keeps **Next** disabled. Correct it, pause with Escape, resume and choose a team. Check that the team list changes before selecting **Review**. For a longer tour, open **Directory → Page help → Start guided tour**. Select **Next → New member** to continue on the form. Search the Help Center for **duplicate names**. Stop with Ctrl+C.

The example uses public JSON and a fixed scope. Keep all private content behind host authorization. To try the same guide and form in Suitemod Admin, use `npm run demo -- --admin /absolute/path/to/suitemod-admin-0.1.0.tgz` with the packed Admin archive.

## Build the static demo

Run `npm run build:demo` from the prepared package directory. It installs the packed library in a temporary application and writes the site to `dist/demo/`. Serve that directory over HTTP, for example at `/demos/guidance/` with a trailing slash. Keep the assets and Inter license alongside the HTML. Use a clean build for each version. No application server or custom rewrite rules are required.

Use the same source revision for the package and demo. Only the contents of `dist/demo/` belong on the web. Keep all example data fictional and public. The build does not deploy anything.

## Connect a screen

```tsx
import { Guidance, HelpCenter } from "@suitemod/guidance";
import "@suitemod/guidance/style.css";

const options = {
  scope: JSON.stringify(["office", "tenant-1", "user-42"]),
  endpoint: "/office/guidance",
  helpUrl: "/office/help",
  locale: "en" as const,
};

export const tools = <Guidance {...options} context="users/create" />;
export const field = <input required type="email" data-guide="email" />;
export const articles = <HelpCenter {...options} />;
export const updates = <HelpCenter {...options} updates />;
```

Replace the example scope with stable panel, tenant and account IDs. Never use credentials. Render the tools with the form, the articles at the help URL and updates on a separate page. Use `locale="es"` for Spanish controls. Deliver localized articles from the host. Style both themes through the host’s ink, paper, muted, link, brand and line CSS variables.

For Suitemod Admin, import `adminHelp` from `@suitemod/admin/guidance` and pass the same options, a context and an updatesUrl. Add its toolbar beside the page finder, its links to the account menu and its destinations to page search. Render center and updates on the host routes.

## Serve the catalog

Return JSON on the same origin with private, no-store caching. Apply the same authorization to pages, articles, steps and announcements, including bookmarks. Reopening help, selecting a highlight, starting a tour and resuming fetch the feed again. Previously rendered content can remain visible until closed.

```json
{
  "guides": [{
    "id": "profile",
    "module": "Users",
    "contexts": ["users/create"],
    "title": "Create a profile",
    "body": "## Confirm the address\n\nUse the work email.",
    "steps": [{"target":"email","text":"Check the address."}],
    "tours": {"users/create": [
      {"target":"email","text":"Enter a valid email.","advanceOn":"valid"}
    ]}
  }],
  "updates": "",
  "releases": []
}
```

Place each screen in at most one visible guide. Visit `/office/help?guide=profile` to check the direct link. Search requires all words, ignores accents and ranks title matches first. The checklist stores positions per scope, guide and target sequence in this browser. It cannot prove a task was completed. Markdown excludes raw HTML and images. Links open in a separate tab.

## Choose a Help Center layout

The standard Help Center and updates feed center their reading column. The sidebar layout starts at the leading edge of its container. To align a toolbar with the page in Suitemod Admin, wrap both in `sm-reading` for standard help and updates or `sm-split` for sidebar help. Standalone hosts can set the same CSS variables, `--sm-reading-width`, `--sm-split-width` and `--sm-heading-size`. Defaults work without Admin.

Both layouts read the same authorized feed. In the demo open **Help center** and use the **Standard** and **Sidebar** links to compare them. The switch belongs to the example. In a host application choose the layout when mounting the component.

```tsx
<HelpCenter {...options} layout="standard" />
```

The standard layout opens the searchable index. It is the default when the option is omitted.

```tsx
<HelpCenter {...options} layout="sidebar" />
```

The sidebar groups guides under collapsible module names. It opens the first visible guide when the URL omits `guide`. An explicit guide ID opens that article and marks it in the sidebar. A missing or restricted ID shows an unavailable message. **All guides** opens the index with an empty `guide` parameter. Below 720 pixels of available content width, **Browse guides** opens the same navigation above the article. Escape closes it and returns focus.

For the Admin integration pass `layout: "sidebar"` to `adminHelp`. This setting changes the Help Center only. Page help, announcements and the application's own navigation remain independent. The exported `HelpLayout` type accepts both names.

## Navigate the Help Center

Search stays at the top of the guide list, individual articles and the page help drawer. In a full article, type to see matches and clear the search to return. The article URL stays unchanged. Use the module name beside **All guides** to see other guides in that module. **Back to guide** returns to the open article. Previous and next links follow the order of the visible, grouped index.

On wide screens, up to four modules appear as filter buttons. Larger catalogs, compact layouts and the drawer use a select menu. The drawer remembers the previous query when you open a result and return to the list.

The full Help Center uses a sticky search bar. If your host has a fixed header, set `--sg-top` on `.sg-center` to its height. Suitemod Admin allows for its 65px header automatically.

## Search a feed

Use `search(guides, query)` from `@suitemod/guidance/catalog` for a single lookup. For repeated queries call `const find = createSearch(guides)`, then `find(query)` or `find(query, moduleName)`. The first nonempty query indexes the supplied guides. Treat the array and guides as immutable. Recreate the function on every feed or access change. Never share indexes between readers. The Help Center does this internally.

The Markdown renderer loads when an article needs it. If its chunk is unavailable, the reader sees the text of the article. When troubleshooting missing guides, check the authorized response, exact context and unique guide IDs before checking the target names.

## Design a tour

Name each field, action, column, tab or custom control with `data-guide`. Use a short stable name. The first visible match wins. Include a separate steps array for the checklist. A tour never clicks, fills or submits on behalf of a user.

| advanceOn | Behavior |
| --- | --- |
| Omitted | Read and choose Next or Done. |
| valid | Require a nonblank value or checked choice that satisfies native constraints and accessible validation state. The reader chooses Next. |
| change | Advance on a change event or let the user skip. |
| click | Wait for selection, then locate the next target, including dynamically mounted controls. |

For tabs or a wizard, attach the click step to the button that opens the next control. For a native modal, mount controls inside the dialog. Escape pauses the tour. Resuming rechecks earlier visible required fields. For navigation, put `"advanceOn":"click","nextContext":"users"` on the last step targeting a normal same-origin link. Declare both pages under the same guide ID. Only explicitly linked steps count toward the continuous progress indicator. A different guide always requires a fresh start. A single-use entry matches the exact URL, scope and context for 30 seconds. The destination fetches its authorized feed again and verifies the same guide and route before continuing. Use ordinary URLs without sensitive query strings. Blocked storage leaves normal navigation available.

Desktop help remains docked while a checklist highlight is visible. On small screens, return from the preview with **Back to help**. Use **Escape** to pause a tour. Closing or reloading the page discards paused progress.

Continue with [authoring, module policies, notifications and MCP](authoring.md).

## Restore an article and open related work

Minimize the drawer while you work. Restore it to recheck access and return to your search, article and scroll position on the same screen. Use Markdown links such as `[Review access](?guide=sources)` for related articles. The drawer opens the Help Center in a separate tab.

An article can include audiences, a verified updatedOn date, numeric sort priority and an action with a label and root-relative href. Supply authorized GET destinations only. The provider's action policy must allow the link. The host must check the destination independently. Audience labels have no policy effect.

Use moduleOrder in the feed to list priority module names. Lower sort values precede higher values, then titles break ties. In the server catalog helper, expandContexts accepts exact names and trailing stars against an explicit screen inventory. Resolve overlaps before sending the feed. To override specific translated labels, pass a label map as locale. Missing entries fall back to English.
