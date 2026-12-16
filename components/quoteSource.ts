/*
 * Where the native quote style is read from (pure code, no Discord imports).
 *
 * 1. The quote of the original message, which Discord still renders hidden.
 * 2. Not every message has one: Discord doesn't draw ">> text" as a quote, so
 *    a message with only nested quotes has none. Then the probe is used: a
 *    hidden "> x" that the plugin renders itself with Discord's parser.
 */

export const QUOTE_PROBE_CLASS = "bm-quote-probe";

export function pickNativeBlockquote(original: ParentNode | null, wrapper: ParentNode): HTMLElement | null {
    return (original?.querySelector("blockquote") as HTMLElement | null)
        ?? (wrapper.querySelector(`.${QUOTE_PROBE_CLASS} blockquote`) as HTMLElement | null);
}
