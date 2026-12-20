# Integrate Suitemod Admin

Suitemod Admin supplies the navigation, tables and record actions for a React application. Your host decides who can open each page, fetches the records and handles writes. You can use it with any backend.

## Try the directory

From `packages/admin` in the Suitemod UI checkout, use Node.js 24 and npm. The demo installs the package into a temporary Vite project.

```sh
npm ci --ignore-scripts
npm run demo
```

Open the local address printed in the terminal. Choose **Teams → Purchasing**. Open **View profile** and press Escape to return to the same colleague. Edit a job title, star someone from the row menu and check **Starred**. All changes reset on reload. Press Ctrl+C in the terminal to stop.

## Build the static demo

Run `npm run build:demo` from the prepared package directory. It installs the packed library in a temporary application and writes the site to `dist/demo/`. Serve that directory over HTTP, for example at `/demos/admin/` with a trailing slash. Keep the assets and Inter license alongside the HTML. Use a clean build for each version. No application server or custom rewrite rules are required.

Use the same source revision for the package and demo. Only the contents of `dist/demo/` belong on the web. Keep all example data fictional and public. The build does not deploy anything.

## Install Admin

Use React 19, React DOM 19 and a Tailwind CSS 4 integration. Run `npm pack` after installing the source dependencies. Copy the archive to your React project and run this command from its root.

```sh
npm install ./suitemod-admin-0.1.0.tgz
```

Add both imports to your Tailwind CSS entry in this order.

```css
@import "tailwindcss";
@import "@suitemod/admin/style.css";
```

The package supplies compiled ES modules and TypeScript declarations. It registers its own Tailwind sources. No sibling checkout is required.

## Register pages

Call `compose<Context>(modules)` once with modules imported by the host. An `AdminModule<Context>` has an ID and an array of `Resource<Context>` pages. Use unique module IDs and globally unique resource IDs. Start IDs with a lowercase letter, then use lowercase letters, digits, hyphens or underscores. Keep IDs stable when translating labels.

Each resource supplies a nonempty label, an icon or null, a render function and an optional href. Without an href the link targets a fragment matching the resource ID. The host reads the route, passes the current ID to `AdminShell` and renders the selected resource with a typed context. Use trusted application URLs. Never load code or navigation destinations directly from untrusted records.

For example, render this component in your React application. Selecting People takes you to the heading for Harbor Works.

```tsx
import { AdminShell, PageFinder, compose, resourceDestinations } from "@suitemod/admin";

const resources = compose<string>([{
  id: "staff",
  resources: [{
    id: "people",
    label: "People",
    icon: null,
    href: "#people",
    render: name => <h1 id="people">People at {name}</h1>,
  }],
}]);

export default function App() {
  return (
    <AdminShell resources={resources} current="people" label="Staff"
      brand="Directory" account="Alex"
      tools={<PageFinder pages={resourceDestinations(resources)} />}>
      {resources.get("people")!.render("Harbor Works")}
    </AdminShell>
  );
}
```

## Navigation

Pass `ApplicationSwitcher` through the shell's `switcher` slot and `PageFinder` through `tools`. Each destination needs an ID, label and href. Supply unique IDs and filter destinations on the server. One available app displays its name. No matching current app renders no switcher.

```tsx
const apps = [{ id: "staff", label: "Staff", href: "/staff" }];
const switcher = <ApplicationSwitcher items={apps} current="staff" />;
const tools = <PageFinder pages={resourceDestinations(resources)} />;
```

Use `resourceDestinations(resources)` on the same authorized map you pass to the shell. It preserves registration order, icons and fragment fallbacks. Rebuild the map when the active permissions or modules change.

The finder supports Ctrl+K or ⌘K, arrow keys, Enter and Escape. Keep the organization and working period in the owning app. Use the `breadcrumb` slot for a return path. The shell supplies a mobile drawer and a theme switch. The host supplies the wordmark and account menu.

## Notifications

Place `NotificationCenter` in the shell’s `tools` slot. Omit the component for applications without an inbox. It needs no account provider or Guidance installation. Supply a newest-first list of `InboxItem` objects with string IDs, titles, display timestamps in `created` and an `unread` flag. Optional fields include `body`, `tone` and a trusted `href`. A closed envelope means unread. An open envelope means read. The button label describes the action it performs.

Opening the bell leaves unread items untouched. Activating an unread title calls `onChange("read", id)`. Return the save promise so same-tab navigation waits for persistence. Handle errors in the host, set `error` and resolve to `false` to keep the inbox open for retry. Modified clicks and middle clicks retain native browser navigation. Opening a read title does not write again.

```tsx
import { NotificationCenter, Toast } from "@suitemod/admin";

const tools = (
  <NotificationCenter
    unread={inbox.unread}
    items={inbox.items}
    loading={inbox.busy}
    error={inbox.error}
    onRefresh={reloadInbox}
    onLoadMore={inbox.more ? loadOlder : undefined}
    onChange={updateNotification}
  />
);

const feedback = saved && (
  <Toast tone="success" message="Changes saved" onDismiss={clearFeedback} />
);
```

Opening the bell calls `onRefresh`. Return the total unread count even when paging. The unread filter applies to loaded items. Handle `onChange(action, id)` for `read`, `unread`, `dismiss` and `all`. For `all`, the ID identifies the newest loaded item. Leave newer arrivals unread. Scope queries and mutations to the signed-in recipient, validate link destinations and update the list after the server confirms each change. Clear cached state when switching accounts.

Use a single toast for the current action. Info and success messages dismiss after six seconds. Warning and error messages stay until dismissed. Supply `duration` in milliseconds or zero to keep a message visible. Keep field errors next to the field.

## Tables

Give `DataTable` a label, columns, rows, a stable `rowKey` function and an empty state. Use an organization and account ID together for memberships. Use string column headers for mobile field labels. Give custom headers and actions their own accessible names.

The default page size is ten. Pass a positive integer to change it. Local sorting and paging use the supplied rows. Changing `pageSize` updates the table and clamps the current page to the available range. For server paging, supply only the requested rows and pass `server={{ state, total, onChange }}`. The `PageState` fields are a zero-based `page`, a `sort` column ID or empty string, and a boolean `descending`. Supply the full authorized result count as `total`. Match the page size on both sides, use stable column IDs, clear the page on filter changes and discard stale responses. The host owns querying, filtering, touch sort controls, saved views and error recovery.

## Row actions

Use `RowActions` in the last column. Keep names linked to read-only details. Supply `editHref` only for editable records. Omit unavailable secondary actions. An empty `more` list hides the menu.

```tsx
<RowActions
  name={person.name}
  primary={{ label: "Review access", href: recordUrl + "/access", icon: <ShieldCheck size={16} /> }}
  editHref={person.editable ? recordUrl + "/edit" : undefined}
  more={[{ label: "Copy email", onSelect: () => copyEmail(person.email) }]}
/>
```

The example uses a Lucide icon. At widths up to 840 pixels an action with an icon keeps its accessible label and tooltip. Without an icon the text remains visible. The host supplies callbacks, confirmation, authorization and persistence. The `destructive` flag styles a menu item. It does not confirm or execute a change.

## Forms and inspection

`Input` and `Button` accept native props. Give every input a label and set the button type explicitly inside forms. Use `Button asChild` with an anchor for navigation. Mount `Inspector` with a title, description and `onClose` handler. Unmount it when the handler fires. Escape closes it and returns focus to the opener if still mounted.

## Page layouts

Use the classes in the Admin stylesheet inside `AdminShell`. They work without Guidance or Platform.

```tsx
export function PolicyPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="sm-reading">
      <h1 className="sm-page-heading">Expense policy</h1>
      {children}
    </div>
  );
}
```

Use `sm-reading` for a centered document and `sm-split` for a wider workspace aligned with the leading edge of the page. Put the toolbar inside the same wrapper. The split wrapper sets the available width. The component inside owns its columns and narrow-screen navigation. Omit both wrappers for full-width tables.

The host can override `--sm-reading-width` (780px), `--sm-split-width` (1080px) and `--sm-heading-size` in its theme. Guidance uses the same values for its Help Center and updates pages.

## Styling and troubleshooting

The CSS entry registers the package's Tailwind sources. Load it once in the application stylesheet. It includes base styles for the document and controls, sets light and dark variables on the root and uses the root `dark` class. Override variables such as `--paper`, `--ink`, `--action` and `--on-action` after the import. The shell stores a browser preference under `suitemod.theme` when storage is available. Check both themes for contrast.

If utilities are missing, verify that Tailwind 4 processed both imports. If a linked checkout gives hook errors, use one React and React DOM installation in the host or install the packed tarball. Run `npm run build` after editing the linked Admin package. The optional Platform launcher builds the library before compiling its frontend.

From `packages/admin` in the Suitemod UI checkout, run `npm run check` and `npm run check:package` to verify the isolated install. To include Chromium, use `npx playwright install chromium` followed by `npm run check:package -- --browser`.

## Include the Help Center

Install the local Guidance archive alongside Admin in the application. The optional entry point connects page help, account links, searchable destinations and release notes. Admin’s main entry works independently. Import both stylesheets after Tailwind.

```tsx
import { adminHelp } from "@suitemod/admin/guidance";
import "@suitemod/guidance/style.css";

export const help = adminHelp({
  scope: JSON.stringify(["office", "tenant-1", "user-42"]),
  context: "users/create",
  endpoint: "/office/guidance",
  helpUrl: "/office/help",
  updatesUrl: "/office/whats-new",
  locale: "en",
});
```

Set `layout: "sidebar"` in the `adminHelp` options to add collapsible modules and guide links beside the article. Keep `layout: "standard"` or omit it to open the searchable index. Both choices affect `help.center` only. The application sidebar and page help drawer keep their existing behavior. When space is limited the guide sidebar becomes a **Browse guides** button.

Build this object with the current scope and context. Render `help.toolbar` in the shell’s tools slot, `help.links` in the account menu, and spread `help.destinations` into the page finder. Render `help.center` and `help.updates` at the two URLs. Reserve the destination IDs help and updates. Mark controls with stable data-guide attributes. On a linked development checkout, resolve React and Guidance from the host when bundling. The Guidance manual describes feed authorization and workflow coverage.

Try both packages in the standalone example. Run `npm run check:package` in Admin. From `packages/guidance` in the prepared Suitemod UI checkout, pass the absolute path of the resulting archive in Admin’s `dist/release` folder.

```sh
npm run demo -- --admin /absolute/path/to/suitemod-admin-0.1.0.tgz
```

The host must recheck visibility before returning each guide, step and release. Never include restricted content in a client bundle. The optional MCP adapter belongs on a server and is absent from this entry.

Pass `hasGuides` and `hasUpdates` from the host’s authorized catalog counts to omit empty destinations. A false hasGuides also hides the page help trigger. Disable the optional integration by omitting it and its routes and stopping notice delivery in the host.
