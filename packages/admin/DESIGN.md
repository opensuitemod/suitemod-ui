# Suitemod Admin design

Choose the page layout by task. Center a single reading column with `sm-reading` and use `sm-page-heading` for a centered title. Use `sm-split` for a navigation pane beside a document. Align its leading edge with the other Admin pages. Keep the toolbar inside the same wrapper as the content. Let directories and data tables use the available workspace. Adjust the shared sizing tokens in the host theme when necessary.

Keep the shell familiar to Filament users. The host supplies the wordmark, account menu and toolbar actions. Use the shared [tokens](src/style.css) for theme colors and preserve keyboard focus, labels and readable contrast in both themes.

Keep stable links in the sidebar. Use a drawer on narrow displays. Group row actions and label form controls. Never infer access from the active route. Check desktop, phone and keyboard behavior in the consuming app.

Show the active application above resource links and in the header on narrow screens. Keep organization, period and other record scope controls in the owning application. Keep application configuration separate from switching. Use text for status, reserve color for meaningful states and keep role labels neutral. Expose sort controls on touch screens when the column headers are hidden.

Use the record name for a read-only detail link. Keep the primary workflow, optional Edit pencil and More actions menu together at the right edge of the row. Name icon controls for the record. Omit unavailable actions and confirm destructive changes with the record name. Read-only lists without record workflows need no action column.

Pair the primary action with a recognizable icon and a short label. At small widths keep a 44-pixel target, accessible name and tooltip. An action without an icon keeps its text. Icons are supplied by the host.

Use a toast for the result of the current action, the bell for personal updates and Guidance for product announcements. Use a closed envelope for unread items and an open one for read items. Label the control with the action. Keep the inbox controls above the scrolling list. Test Escape and focus return on desktop and the bottom sheet on phones. Leave security and delivery policy with the consuming application.
