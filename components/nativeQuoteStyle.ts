/*
 * Native quote style
 *
 * A "> quote" drawn by the plugin lives outside the element where Discord draws
 * its own quotes, so it missed their look (text color, padding, bar). As with
 * code blocks (nativeCodeStyle.ts), the real values are read from the original
 * message, which Discord still renders hidden: the computed style of its
 * <blockquote>, of the box around it and of the bar (divider) next to it.
 * Returns CSS variables; style.css falls back to its own values without them.
 */

import { useEffect, useState } from "@webpack/common";

import { findOriginalContent } from "./nativeCodeStyle";
import { pickNativeBlockquote } from "./quoteSource";

export type QuoteVars = Record<string, string>;

const px = (v: string) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

export function readNativeQuoteVars(el: HTMLElement): QuoteVars | null {
    const original = findOriginalContent(el);
    const bq = pickNativeBlockquote(original, el);
    if (!bq) return null;

    // Computed (not used) values are available even while display: none
    const cs = getComputedStyle(bq);
    const vars: QuoteVars = {
        "--bm-q-color": cs.color,
        "--bm-q-pt": cs.paddingTop,
        "--bm-q-pr": cs.paddingRight,
        "--bm-q-pb": cs.paddingBottom,
        "--bm-q-pl": cs.paddingLeft,
        "--bm-q-font": cs.fontSize,
    };
    // "normal" can't be copied as a length; it just means the browser default
    if (cs.lineHeight && cs.lineHeight !== "normal") vars["--bm-q-line"] = cs.lineHeight;
    if (cs.opacity && cs.opacity !== "1") vars["--bm-q-opacity"] = cs.opacity;

    // The box around the quote and the bar (Discord: container > divider + blockquote)
    const box = bq.parentElement;
    if (box && box !== original && box !== el) {
        const bs = getComputedStyle(box);
        vars["--bm-q-cpt"] = bs.paddingTop;
        vars["--bm-q-cpb"] = bs.paddingBottom;
        vars["--bm-q-mt"] = bs.marginTop;
        vars["--bm-q-mb"] = bs.marginBottom;
    }

    const divider = bq.previousElementSibling as HTMLElement | null;
    if (divider) {
        const ds = getComputedStyle(divider);
        const width = px(ds.width) || px(ds.borderLeftWidth);
        if (width > 0) vars["--bm-q-bar-w"] = `${width}px`;
        if (ds.borderTopLeftRadius) vars["--bm-q-bar-r"] = ds.borderTopLeftRadius;
    }

    return vars;
}

/** Keeps the native quote look in sync (and re-reads it when the chat is resized). */
export function useNativeQuoteVars(ref: { current: HTMLElement | null; }, dep: string): QuoteVars | null {
    const [vars, setVars] = useState<QuoteVars | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        let last = "";
        const sync = () => {
            try {
                const next = readNativeQuoteVars(el);
                const key = JSON.stringify(next);
                if (key !== last) {
                    last = key;
                    setVars(next);
                }
            } catch {
                // Keep the fallback look
            }
        };

        sync();
        const container = el.closest('[id^="message-accessories-"]') ?? el.parentElement;
        if (!container || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(sync);
        observer.observe(container);
        return () => observer.disconnect();
    }, [dep]);

    return vars;
}
