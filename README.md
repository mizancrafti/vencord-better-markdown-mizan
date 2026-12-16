# BetterMarkdown

A [Vencord](https://vencord.dev/) userplugin that enhances Discord's markdown rendering with full GitHub Flavored Markdown (GFM) support, Mermaid diagrams, KaTeX math formulas, and a few extras (`-#` subtext, color swatches, native-looking code blocks).

## Features

| Feature | Syntax | Description |
|---|---|---|
| **GFM Tables** | `\| h1 \| h2 \|` | Full table rendering with alignment. Tables posted piece by piece (header, separator and rows in different messages) are completed from the previous messages |
| **Task Lists** | `- [x] Done` | Read-only checkboxes for todo items |
| **Headings** | `# H1` – `###### H6` | Discord natively renders only `#`–`###`; the plugin adds `####`–`######` and a consistent look for all six levels. Also work inside nested blockquotes |
| **Horizontal Rules** | `---`, `***`, `___` | Styled divider lines |
| **Footnotes** | `[^1]` + `[^1]: text` | Superscript references with click-to-scroll definitions |
| **Nested Blockquotes** | `> > > text` | Same look as Discord's native quote (text color, padding and bar are read from the original message, like the code blocks; when the message has no native quote of its own, e.g. it only has `>> text`, they are read from a hidden `> x` that the plugin renders with Discord's parser), with one bar color per level (gray → blurple → green → yellow → red → light blurple); each nested level sits inside its parent. Headings, `-#` subtext and code blocks work inside them |
| **Mermaid Diagrams** | `` ```mermaid `` | Flowcharts, sequence diagrams, etc. via CDN |
| **KaTeX Math** | `$E=mc^2$`, `$$...$$` | LaTeX math rendering via CDN |
| **Subtext** | `-# small text` | Discord's small, muted text — also inside nested blockquotes and enhanced messages |
| **Code blocks** | `` ```bash `` | Rendered by Discord's own renderer (highlighting, same look) and Discord's own copy button |
| **Color swatches** | `#F7F6F3` | A small filled square next to every hex color (`#RGB`, `#RRGGBB`, `#RRGGBBAA`); click it for HEX/RGB values |
| **Mentions and links** | `<@&role>`, `[text](url)` | Role, user and channel mentions resolve, and masked links render, inside every enhanced block (text, headings, tables, tasks, quotes...) |

## Screenshots

Used the theme preset `neutron / jaya abadi' for this example with my theme made using a theme editor tool that didn't require css manual programing.

![Showcase 1](screenshots/showcase-1.png)
![Showcase 2](screenshots/showcase-2.png)
![Showcase 3](screenshots/showcase-3.png)
![Showcase 4](screenshots/showcase-4.png)

## How It Works

BetterMarkdown uses Vencord's `renderMessageAccessory` API to render enhanced content as a message accessory, and hides the original text with CSS:

1. Checks raw message text for GFM/enhanced patterns (fast regex gate). Code blocks are ignored by the gate (a `# comment` or a `|` inside a ```` ```bash ```` block never triggers anything), except plain ```` ``` ```` blocks that contain a table
2. If patterns found → parses into typed blocks, renders with React components
3. Renders a per-message `<style>` rule next to the content: `#message-content-<id> { display: none }`. It is scoped by id on purpose: a generic "hide any `message-content-*` inside a message with enhanced content" rule also hid the text of messages that merely *contain* another rendered message (e.g. the MessageLinkEmbeds plugin)
   - Editing and `(edited)`: while a message is being edited the plugin draws nothing (Discord swaps the content for its edit box, and the plugin's element would stay on screen above it); when the edit ends the enhanced content returns. The `(edited)` mark Discord puts inside the original content is drawn again at the end, with Discord's own classes and tooltip.
4. Moves the enhanced block to the top of the accessories container (`order: -1`), so attachments, embeds and stickers stay *below* the text, like in the original message
5. If no patterns → does nothing (only the detection pass runs)

**Code blocks:** every ```` ``` ```` block is handed to Discord's own markdown renderer, so it looks and highlights like a native one. Because the plugin's blocks are drawn outside the element where Discord draws its own, they would miss the theme's styling (they came out black and full width), so the plugin reads the real look from the original message — which Discord still renders, hidden: the width of the native block, its background, border, padding and font — and applies it to its own blocks. This follows any theme and keeps working if Discord renames its CSS classes. The copy button is Discord's own: it comes with the block that Discord's renderer draws. Blocks inside nested blockquotes and blocks with text before the fence on the same line (`text: ```bash`) are supported too. The only exceptions: ```` ```mermaid ```` blocks become diagrams, and **plain** ```` ``` ```` blocks (no language tag) that contain a **table** are unwrapped and rendered as a table.

**Tables split across messages:** tables are often posted in pieces (Discord's 2000 character limit, or just piece by piece). The plugin looks at the previous messages by the same author (up to 20) and completes each piece so it renders as a normal table, with the original column names and alignment:
- *rows only* → gets the header + separator of the table above;
- *a header row in one message, its `|---|---|---|` separator (and rows) in the next one* → the second message gets the header row in front;
- *a message that is only a header row, or a header + separator with no rows* → a header-only table;
- *separator + rows with no header to be found* (other author, different number of columns...) → the rows as a table without header, keeping the alignment;
- *a line cut in the middle between two messages* (the 2000 character limit cuts wherever it falls, even inside a word) → the two halves are joined. It works for the header (`| Off` + `load | Note |` → `Offload`), for the separator (`|-------` + `-|------|`) and for a row, including a last cell that was left empty in the first message and whose text starts the next one. The checks are strict (the joined line must have exactly the number of columns of the table), so ordinary messages are not touched. It also works through a chain of three or more messages.

A table is never shown with fewer columns than its data: the number of columns is the widest of the header, the separator and the rows. If a header is incomplete and can't be completed, the extra columns just get an empty header instead of hiding their cells.
Discord's existing markdown (bold, italic, code, spoilers, mentions, emoji) is fully preserved — inline formatting within enhanced blocks uses Discord's own `simple-markdown` parser. The parser is told which channel and message the text belongs to (a React context provided by `EnhancedContent`, read by every block), because Discord needs it to find the server and, from it, the roles and member names: without it a role mention shows as `@unknown-role`. The same state allows masked links (`[text](url)`), which the parser only renders when links are allowed. Consecutive quote lines (`> a`, `> b`) are handed to the parser together, so they render as one quote instead of one box per line (parsed one by one, each line became its own quote and the line break after it showed as an empty line); the group keeps `white-space: pre-wrap` so each line stays on its own line, and gets Discord's message markup class plus the real color and padding of a native quote (read from the original message), because Discord styles quotes only inside its markup. Discord only styles bold, italic, underline and strikethrough inside its own message markup, so the plugin's blocks carry their own rules for them (in headings, which are already bold, `**bold**` gets a little extra weight to stand out).

## Installation

### As a Vencord userplugin

1. Clone or copy the `betterMarkdown` folder into `src/userplugins/`:

```
src/userplugins/
└── betterMarkdown/
    ├── index.tsx          # Plugin definition + renderMessageAccessory
    ├── settings.tsx       # Plugin settings (incl. theme select + color editor)
    ├── theme.ts           # Theme names, editable color fields, color helpers
    ├── style.css          # Styles using Discord CSS custom properties
    ├── katex-loader.ts    # CDN loader for KaTeX
    ├── mermaid-loader.ts  # CDN lazy-loader for Mermaid
    ├── parser/            # Modular parsers (one per feature)
    │   ├── index.ts       # Orchestrator + fast detection
    │   ├── table.ts       # GFM tables + headerless continuation
    │   ├── taskList.ts
    │   ├── heading.ts
    │   ├── hr.ts
    │   ├── footnote.ts
    │   ├── blockquote.ts
    │   ├── math.ts        # LaTeX $...$ and $$...$$ extraction
    │   ├── mermaid.ts     # ```mermaid block extraction
    │   ├── colors.ts      # Hex color detection
    │   └── tableContinuation.ts  # Header lookup for tables split across messages
    └── components/        # React components
        ├── Table.tsx
        ├── TaskList.tsx
        ├── Heading.tsx
        ├── Hr.tsx
        ├── Footnote.tsx
        ├── Blockquote.tsx
        ├── Math.tsx       # KaTeX inline + block rendering
        ├── Mermaid.tsx    # Mermaid diagram rendering
        ├── CodeBlock.tsx  # Code blocks via Discord's parser
        ├── nativeCodeStyle.ts  # Reads width/look of Discord's native code block
        ├── Enhanced.tsx   # renderBlock() + EnhancedContent wrapper (live theme)
        ├── ThemeEditor.tsx  # Custom theme color editor + live preview
        ├── ColorSwatch.tsx  # Color square next to hex colors
        └── shared.tsx     # renderInline() via Discord's parser
```

2. Build Vencord: `pnpm build`

### For Vesktop

After building, copy the dist files into Vesktop's vencord directory:

```bash
cp dist/vencordDesktop*.js dist/vencordDesktop*.css \
   ~/Library/Application\ Support/vesktop/sessionData/vencordFiles/
```

Then restart Vesktop (Cmd+Q → reopen).

## Settings

Most features can be toggled individually in **Vencord Settings → Plugins → BetterMarkdown** (no restart required). Subtext and code blocks are always on:

- **Enable Tables** — GFM table rendering (default: on)
- **Enable Task Lists** — Checkbox rendering (default: on)
- **Enable Headings** — H1–H6 hierarchy (default: on)
- **Enable Horizontal Rules** — Styled `<hr>` (default: on)
- **Enable Footnotes** — Reference/definition footnotes (default: on)
- **Enable Nested Blockquotes** — Visual depth for `> >` (default: on)
- **Enable Math** — KaTeX formula rendering (default: on)
- **Enable Mermaid** — Diagram rendering (default: on)
- **Enable Color Swatches** — Color square next to hex colors (default: on)
- **Theme** — Discord Dark (default), Discord Light, GitHub, Neutron / Jaya Abadi, or Custom (see below)

### Themes

- **Discord Dark / Light / GitHub** — fixed looks built on Discord's own CSS variables.
- **Neutron / Jaya Abadi (mizan's theme)** — takes its colors from the variables of the Neutron Discord theme (`--themeColor1`, `--themeColor2`), so the plugin matches that theme. Mermaid diagrams are recolored too.
- **Custom** — pick "Custom" and an editor appears under the theme dropdown: a color picker + hex field for every element (the 6 heading levels, the 6 blockquote levels and background, table header/borders/rows, divider, task checkbox, footnote links, and the Mermaid diagram frame/nodes/lines/text). Hex fields accept `#rrggbb` or `#rrggbbaa` (the last two digits are the transparency, `00` = invisible). Each field has a reset button, plus "Reset all". The defaults reproduce **Discord Dark**, so you start from the normal look and change only what you want; only the colors you change are saved.

**Live preview:** with *every* theme, a preview under the dropdown shows a sample of each element (headings 1–6, nested quotes, table, divider, tasks, footnote, subtext, color swatch, code block, Mermaid diagram). With Custom it updates as you change colors, and the visible messages in the chat update too. With the other themes it's just a preview (the colors can't be edited).

Neutron and Custom share the same `--bm-*` CSS variables (see the end of `style.css`), so adding a new variable-driven theme only means defining those variables.

## Syntax Examples

### Tables

```
| Name | Role | Status |
|:-----|:----:|-------:|
| Alice | Dev | Active |
| Bob | PM | Away |
```

Alignment: `:---` left, `:---:` center, `---:` right.

Long tables get cut into several messages (Discord's 2000 character limit). Only the first message has the header, the next ones are just rows:

```
| Alice | Dev | Active |
| Bob | PM | Away |
```

These continuations are rendered as normal tables: the header and alignment are recovered from the previous message(s) by the same author. If the header can't be found, they render as a headerless table.

A table can also be posted with the header and the separator in different messages:

```
(message 1)   | Thing 1 | Thing 2 | Thing 3 |
(message 2)   |:---|:---:|---:|
              | a | b | c |
```

Message 1 is a header-only table (a message that is just one row of cells, with at least two columns); message 2 gets the header of message 1 and renders as the whole table. The separator must have the same number of columns as the header and at least three dashes per cell (`|---|---|---|`, `|:---|---:|`...).

A line can also be cut in the middle (it happens when a long table goes over the 2000 character limit):

```
(message 1)   | Model | Size | VRAM | Off
(message 2)   load | Note |
              |-------|------|------|---------|------|
              | Qwen2.5 | 14B | 9 GB | 0 GB | Best |
```

Message 2 renders as one table with the header `Model | Size | VRAM | Offload | Note`. If the cut falls on a space, Discord trims it, so the two halves are joined without it.

A table inside a plain ```` ``` ```` block is rendered as a table too.

### Task Lists

```
- [x] Write parser
- [x] Build components
- [ ] Test in Discord
- [ ] Ship it
```

### Mermaid Diagrams

````
```mermaid
graph LR
    A[Start] --> B{Decision}
    B -->|Yes| C[Do it]
    B -->|No| D[Skip]
```
````

### Math (KaTeX)

Inline: `$E = mc^2$`

Block:
```
$$
\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}
$$
```

### Footnotes

```
This claim needs a source[^1].

[^1]: Journal of Computer Science, 2024
```

### Nested Blockquotes

```
> Top level
> > Nested response
> > > Even deeper
```

### Subtext

```
-# Small muted text
> > -# Also works inside nested blockquotes
```

### Headings and code inside nested blockquotes

````
> > # Heading inside a nested quote
> > ```bash
> > echo "code block inside a quote"
> > ```
````

### Color swatches

```
Palette: #F7F6F3 background, #173F66 titles, #4A91C8 lines
```

Each hex color gets a small square filled with that color. Colors inside code blocks and links are left alone. Values made only of digits count too (`#000`, `#123`), so an issue number like `#123` also gets a square.

**Click the square** to open a small popup above it with a big sample of the color (over a checkerboard, so transparency is visible) and its values: `HEX` and `RGB` (`rgba()` when the color has an alpha channel). Clicking a value copies it. The popup follows the theme of its message (GitHub and Light are light, Neutron uses its background color, and the Custom theme has a *Color swatch → Popup background* color in the editor; keep it opaque, the popup floats over the chat). It closes by clicking outside, with Escape or when the chat scrolls. The conversion code is in `parser/colorValues.ts`, covered by `tests/` (`npx tsx --test tests/*.test.ts`).

## Technical Notes

### Architecture

```
Message ──→ renderMessageAccessory(props)
               │
               ▼
         hasGfmPatterns(text, flags)
               │
          false │ true
               │   │
     (no-op)   │   ▼
               │ parseMessage(text, flags) → ParsedBlock[]
               │   │
               │   ▼
               │ EnhancedContent (React, re-renders live when the theme changes)
               │   ├── Table / TaskList / Heading / Hr
               │   ├── Footnote / Blockquote
               │   ├── Math (KaTeX CDN) / Mermaid (CDN)
               │   ├── CodeBlock (Discord's renderer)
               │   └── Text blocks via renderInline() (+ subtext, color swatches)
               │   │
               │   ▼
               │ per-message <style>:
               │   #message-content-<id> { display: none }
               │ (+ order: -1 so attachments stay below the text)
               │
               ▼
         Enhanced Message (or nothing)
```

### Performance

- **Detection is O(n)** on message length — simple regex tests
- **Parsing only runs** when GFM patterns are detected
- Messages without GFM syntax only pay for the detection pass
- KaTeX is preloaded at plugin start; Mermaid is lazy-loaded on first use

### Dependencies

- **KaTeX** — loaded from jsDelivr CDN (`katex@0.16.21`)
- **Mermaid** — lazy-loaded from jsDelivr CDN (`mermaid@11`)
- No bundled heavy dependencies

### Styling

The Discord Dark, Light and GitHub themes use Discord's custom properties for a native look-and-feel (the Neutron and Custom themes use the plugin's own `--bm-*` variables, see Themes):
- `--background-secondary`, `--background-tertiary`
- `--text-normal`, `--text-muted`
- `--interactive-active`, `--brand-500`

Class prefix: `bm-` (e.g. `bm-table`, `bm-heading-2`)

### Limitations

- Enhanced rendering is client-side only — other users see raw markdown
- Code blocks are left to Discord's renderer; only plain `` ``` `` blocks (no language) containing a table are unwrapped. A table inside `` ```md `` stays as code
- Standard tables require the separator row (`|---|---|`)
- Tables split across messages: the header is only found in previous messages by the same author (up to 20 back, and they must be loaded). Otherwise the fragment renders as a headerless table. A header row posted alone is only recognized when it is the **whole** message (a row at the end of a longer message isn't), and when the separator arrives in the next message it must have the same number of columns. A line cut between two messages is only joined when the result has exactly the number of columns of the table, and when the cut falls on a space Discord has already removed it (`Offload a RAM` cut after `Offload` becomes `Offloada RAM`). The first message of a cut header (`| Model | Size | Off`) stays as plain text, since it isn't a table yet. If two cuts fall inside the same line (a message shorter than one line) the line isn't rebuilt
- Messages with hex colors are re-rendered by the plugin (like messages with tables), so some details may differ slightly from Discord's native rendering (mentions and links are resolved through Discord's own parser, but a role Discord doesn't have loaded still shows as unknown, as it does natively). Masked links `[text](url)` are always rendered in enhanced messages, whoever wrote them. A word like `#bed` counts as a color (3-digit values only need one letter a–f)
- Subtext (`-#`) is only recognized at the start of a line
- The width and look of the plugin's code blocks are read from the original message, which is shown for an instant (no paint) to measure it. If Discord changes the ids `message-content-*` / `message-accessories-*`, the blocks fall back to a generic look
- Finding the header of a split table relies on Discord's message store, located by its `getMessages` / `getMessage` functions; a Discord update can break that (the fragments then render headerless)
- The Custom theme editor needs a recent Vencord (`OptionType.COMPONENT` / `CUSTOM` and `settings.use`). The live preview of the Light and GitHub themes is drawn over your current Discord background
- Mermaid and KaTeX require internet access for CDN loading

### Graceful Degradation

- If a parser fails, the original content is preserved (try/catch)
- If the per-message hide rule doesn't match, both original and enhanced content show
- If the original message can't be found, code blocks use a generic look instead of the theme's
- If CDN loading fails, math/diagrams render as raw text

## License

MIT
