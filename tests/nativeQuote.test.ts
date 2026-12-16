/*
 * Tests for where the native quote style is read from.
 * Run with:  npx tsx --test tests/nativeQuote.test.ts
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { pickNativeBlockquote } from "../components/quoteSource";

// Minimal stand-ins for DOM nodes: pickNativeBlockquote only calls querySelector
const node = (selectors: Record<string, unknown>) => ({
    querySelector: (sel: string) => selectors[sel] ?? null
}) as unknown as ParentNode;

const fromMessage = { id: "from the original message" };
const fromProbe = { id: "from the probe" };

test("uses the quote of the original message when it has one", () => {
    const original = node({ blockquote: fromMessage });
    const wrapper = node({ ".bm-quote-probe blockquote": fromProbe });
    assert.equal(pickNativeBlockquote(original, wrapper), fromMessage);
});

test("message with only '>> text' (Discord draws no quote): falls back to the probe", () => {
    const original = node({});
    const wrapper = node({ ".bm-quote-probe blockquote": fromProbe });
    assert.equal(pickNativeBlockquote(original, wrapper), fromProbe);
});

test("no original message at all (settings preview): falls back to the probe", () => {
    const wrapper = node({ ".bm-quote-probe blockquote": fromProbe });
    assert.equal(pickNativeBlockquote(null, wrapper), fromProbe);
});

test("nothing found: null (the CSS fallback look is used)", () => {
    assert.equal(pickNativeBlockquote(null, node({})), null);
});
