# The Hueloop connector for Claude

Lets Claude, in the **Claude desktop app**, put Hueloop backgrounds into After Effects comps and
Premiere Pro sequences and change them: "put a slow dark-blue background under Main title in our
brand colors", "make the outro's background warmer and calmer". People download it as
**hueloop.app/downloads/hueloop-claude.mcpb** (from the Plugins page, also inside the After Effects
zip) and double-click it: Claude installs it as an extension. It needs the Hueloop panel open in
After Effects or Premiere Pro (`integrations/after-effects`, the same panel), which does the work.
The panel connects once from each app it is open in; the connector keeps one panel per app and
sends each call to the app it names (`app`), or the only one open.

- `manifest.json`: the extension's description for Claude (an MCP bundle, manifest version 0.3).
- `server/index.js`: the MCP server Claude runs with its own Node. No packages: MCP is JSON-RPC
  over stdin/stdout, and the panel connects to it over a WebSocket on this computer only
  (`ws://127.0.0.1:47613/hueloop`; a connection from a website, which would carry its address as
  its Origin, is turned away). Each tool call goes to the panel, and its answer back to Claude.
  The panel sends its own list of tools when it connects (they are defined in
  `integrations/after-effects/live/panel.js`, which loads from the site), and Claude is told the
  list changed: new tools and better descriptions arrive with a deploy, without a new connector.
  The list here is what Claude sees until the panel connects.
- `icon.png`: the Hueloop icon.

`node tools/pack-downloads.mjs` makes the `.mcpb` (a zip of this folder, without this README);
`node tools/test-connector.mjs` checks the server without Claude or After Effects (CI runs both).

## The tools

| Tool | What it does |
| --- | --- |
| `hueloop_status` | The panel is open; the project, the open comp, the design in the panel, the plan and what's left today. |
| `hueloop_list_comps` | The comps (size, frame rate, length) and the Hueloop layers in each. |
| `hueloop_find_backgrounds` | Search the presets by words; ids, names, tags, Pro, colors. |
| `hueloop_background_options` | A design's own settings (names, ranges, values), its colors and the color looks. |
| `hueloop_add_background` | Into a comp (by name, or the open one) or a new comp, as the bottom looping layer. From a preset, words (`describe`, AI) or the panel's design; then `change` (AI), `colors` (hex list or a color look), `loop_seconds`, `settings` by name. Returns the layer and the For Claude brief (colors, text color). |
| `hueloop_change_background` | The same changes on a Hueloop layer already in a comp (by name or number; else the selected or only one): its footage is replaced, the layer keeps its transforms. |

The panel does what the person could do by hand, with the same plan: renders count as exports
(5 a day free; one made before is put in again without rendering or counting), `describe` and
`change` use AI designs (1 a day free), and a sign-in or a limit is reported back to Claude in
plain words. Large comps get a quick version at once, swapped for full quality when it's ready.

## Try it

- Claude desktop app: **Settings → Extensions → Install extension…** and pick
  `downloads/hueloop-claude.mcpb` (or double-click it).
- Claude Code: `claude mcp add hueloop -- node /path/to/integrations/claude/server/index.js`.
- Then open After Effects with the Hueloop panel, and ask Claude.
