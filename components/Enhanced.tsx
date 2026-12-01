/*
 * Enhanced content
 *
 * renderBlock(): turns a parsed block into its React component.
 * EnhancedContent: the wrapper rendered for each message (and for the live
 * preview in the settings). It subscribes to the theme settings, so changing
 * the theme or a custom color updates every visible enhanced message live.
 */

import type { ParsedBlock } from "../parser";
import { parseSubtext } from "../parser/heading";
import { settings } from "../settings";
import { getIntlMessage } from "@utils/discord";
import { findCssClassesLazy } from "@webpack";
import { EditMessageStore, React, Timestamp, useStateFromStores } from "@webpack/common";

import { colorsToVars, type CustomColors, resolveColors, type ThemeName } from "../theme";
import { Blockquote } from "./Blockquote";
import { CodeBlock, getMarkupClass } from "./CodeBlock";
import { useNativeQuoteVars } from "./nativeQuoteStyle";
import { FootnoteSection } from "./Footnote";
import { Heading, Subtext } from "./Heading";
import { Hr } from "./Hr";
import { MathBlock } from "./Math";
import { MermaidBlock } from "./Mermaid";
import { makeParseState, ParseProvider } from "./ParseContext";
import { renderInline } from "./shared";
import { Table } from "./Table";
import { TaskList } from "./TaskList";

const MessageClasses = findCssClassesLazy("edited", "communicationDisabled", "isSystemMessage");

/**
 * The "(edited)" mark Discord adds at the end of an edited message. It lives inside the
 * original content, which is hidden, so it is drawn again here the way Discord does it
 * (same classes and same tooltip with the time of the edit).
 */
function EditedMark({ timestamp }: { timestamp: any; }) {
    try {
        return (
            <Timestamp timestamp={timestamp} isEdited={true} isInline={false}>
                <span className={MessageClasses.edited}>{" "}({getIntlMessage("MESSAGE_EDITED")})</span>
            </Timestamp>
        );
    } catch {
        return null;
    }
}

export function themeClass(theme: ThemeName): string {
    switch (theme) {
        case "github": return "bm-theme-github";
        case "light": return "bm-theme-light";
        // "bm-themed" = rules shared by the variable-driven themes (Neutron, Custom)
        case "neutron": return "bm-themed bm-theme-neutron";
        case "custom": return "bm-themed bm-theme-custom";
        default: return "";
    }
}

// A quote line: optional spaces, ">", then a space (or nothing). ">>> " (multi-line quote)
// and ">text" (not a quote in Discord) are left to Discord line by line.
const QUOTE_LINE = /^ *>(?: |$)/;

/**
 * A group of consecutive quote lines, drawn by Discord's own parser. Discord styles its
 * quotes (text color, padding) inside its message markup, which the plugin's text is not
 * part of: the markup class is added and the real values are copied from the original
 * message (see nativeQuoteStyle.ts), so the quote looks like a native one.
 */
function QuoteGroup({ text }: { text: string; }) {
    const ref = React.useRef<HTMLSpanElement>(null);
    const native = useNativeQuoteVars(ref, text);
    return (
        <span ref={ref} className={`bm-quote-group ${getMarkupClass()}`.trim()} style={native as React.CSSProperties | undefined}>
            {renderInline(text)}
        </span>
    );
}

/**
 * Render a text block using Discord's markdown parser for inline formatting.
 * Handles {{MATH:...}} and {{FN:...}} placeholders via shared.tsx's renderInline().
 * Preserves bold, italic, code, spoilers, emoji, mentions, etc.
 */
export function renderTextBlock(text: string, key: number): React.ReactNode {
    const lines = text.split("\n");
    const out: React.ReactNode[] = [];

    for (let i = 0; i < lines.length; i++) {
        // Consecutive quote lines ("> a", "> b") are ONE quote. Parsed line by line,
        // each came out as its own quote box, and the <br> after a block showed as an
        // empty line: they looked separated by blank lines. Parse the whole group at once.
        // The parser keeps the "\n" between the lines as text: .bm-quote-group gives it
        // white-space: pre-wrap, otherwise the lines collapse into a single one.
        if (QUOTE_LINE.test(lines[i])) {
            let end = i;
            while (end + 1 < lines.length && QUOTE_LINE.test(lines[end + 1])) end++;
            out.push(<QuoteGroup key={i} text={lines.slice(i, end + 1).join("\n")} />);
            i = end; // the quote is a block: no <br> after it
            continue;
        }

        const subtext = parseSubtext(lines[i]);
        if (subtext) {
            out.push(<Subtext key={i} text={subtext} />);
            continue;
        }

        out.push(
            <span key={i}>
                {renderInline(lines[i])}
                {i < lines.length - 1 && <br />}
            </span>
        );
    }

    return <span key={key} className="bm-text-block">{out}</span>;
}

/**
 * Render a single parsed block as a React component.
 */
export function renderBlock(
    block: ParsedBlock,
    key: number,
    theme: ThemeName,
    colors: CustomColors
): React.ReactNode {
    switch (block.type) {
        case "table":
            return <Table key={key} data={block.content} />;
        case "taskList":
            return <TaskList key={key} data={block.content} />;
        case "heading":
            return <Heading key={key} data={block.content} />;
        case "hr":
            return <Hr key={key} />;
        case "footnoteSection":
            return <FootnoteSection key={key} data={block.content} />;
        case "blockquote":
            return <Blockquote key={key} data={block.content} />;
        case "mathBlock":
            return <MathBlock key={key} latex={block.content.latex} />;
        case "mermaidBlock":
            return <MermaidBlock key={key} code={block.content.code} theme={theme} colors={colors} />;
        case "codeBlock":
            return <CodeBlock key={key} raw={block.content.raw} />;
        case "text":
            return renderTextBlock(block.content, key);
        default:
            return null;
    }
}

/**
 * `message` gives Discord's parser the channel and message the text belongs to, so role,
 * user and channel mentions resolve and links render (see ParseContext.tsx).
 */
export function EnhancedContent({ blocks, messageId, message }: { blocks: ParsedBlock[]; messageId?: string; message?: any; }) {
    // Re-render when the theme or the custom colors change
    const s = settings.use(["theme", "customColors"]);
    const theme = (s.theme ?? "dark") as ThemeName;
    const colors = resolveColors(s.customColors);
    const parseState = React.useMemo(() => makeParseState(message), [message?.id, message?.channel_id]);

    // Hide ONLY this message's own original content, by id. A global
    // ":has(.bm-enhanced-content) [id^=message-content-]" rule also hid the
    // text of messages that merely CONTAIN another rendered message
    // (e.g. MessageLinkEmbeds), since the embedded one is nested inside.
    const safeId = messageId ? String(messageId).replace(/[^\w-]/g, "") : null;

    // While the message is being edited, Discord swaps its content for the edit box. The
    // plugin's rendering is a separate element and would stay on screen, so draw nothing:
    // when the edit ends, the enhanced content comes back (with the new text).
    const editing = useStateFromStores(
        [EditMessageStore],
        () => !!message && EditMessageStore.isEditing(message.channel_id, message.id)
    );
    if (editing) return null;

    return (
        <div
            className={`bm-enhanced-content ${themeClass(theme)}`.trim()}
            style={theme === "custom" ? colorsToVars(colors) as React.CSSProperties : undefined}
            data-bm-message-id={messageId}
        >
            {safeId && <style>{`#message-content-${safeId}{display:none}`}</style>}
            <ParseProvider value={parseState}>
                {blocks.map((block, i) => renderBlock(block, i, theme, colors))}
            </ParseProvider>
            {message?.editedTimestamp && <EditedMark timestamp={message.editedTimestamp} />}
        </div>
    );
}
