# Suitemod Admin release notes

## 0.1.0

Initial React administration components for modular applications.

- Connect the Help Center, page tours, search and release notes through the optional `@suitemod/admin/guidance` entry.
- Show action feedback with `Toast` and personal alerts with `NotificationCenter`. Closed envelopes indicate unread items. Opening an unread title triggers a read update. Return the save promise to persist the change before same-tab navigation.
- Compose registered pages, switch applications and find pages from the keyboard.
- Present local or server-paged tables and group actions on the right. Primary icons keep their labels on desktop and use named touch targets on narrow screens.
- Open an inspector, return focus after closing it and switch themes with a browser preference.
- Install the compiled ES modules, type declarations and Tailwind stylesheet as a tarball.

Use React 19, React DOM 19 and Tailwind CSS 4. The verification environment uses Node.js 24 and npm. The library ships no backend, routing implementation or permission store.

Use `resourceDestinations` to derive finder links from the same page registry. Install Suitemod Guidance separately to use the optional `@suitemod/admin/guidance` entry.

For early source consumers, use the public package entry and stylesheet. Remove direct Tailwind scans of the source checkout. Rebuild linked checkouts after edits. Choose valid stable module IDs and nonempty resource labels. Supply a positive integer page size. The library performs no data migration.

To roll back a trial, restore the previous dependency manifest, lock and stylesheet imports, reinstall with the restored lock and rebuild your application.
