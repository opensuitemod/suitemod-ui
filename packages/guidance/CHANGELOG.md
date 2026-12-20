# Suitemod Guidance release notes

## 0.1.0

- Add on-page help, searchable articles, checklists and release notes to React 19 applications.
- Guide readers across fields and screens with explicit transitions, required input and pause or resume controls.
- Check authored workflows and expose visible articles through an optional read-only MCP adapter.

Guidance uses ES modules. Include the stylesheet explicitly. Admin and the MCP SDK are optional. The library requires no database migration. To roll back a trial, remove the mounted tools, routes and any notification jobs you added. Restore the previous manifest, lockfile and styles, reinstall and rebuild. Preserve authored guides and delivery records.
