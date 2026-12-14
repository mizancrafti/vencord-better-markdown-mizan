/*
 * Tests for the Custom theme fields.
 * Run with:  npx tsx --test tests/theme.test.ts
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { COLOR_FIELDS, colorsToVars, DEFAULT_COLORS, resolveColors, toOverrides } from "../theme";

test("the color popup has its own background color (opaque by default)", () => {
    const field = COLOR_FIELDS.find(f => f.key === "popupBg");
    assert.ok(field, "popupBg field missing");
    assert.equal(field.cssVar, "--bm-popup-bg");
    assert.match(field.default, /^#[0-9a-f]{6}$/i, "must be opaque: the popup floats over the chat");
});

test("old saved themes (without popupBg) get the default", () => {
    const colors = resolveColors({ heading1: "#112233" });
    assert.equal(colors.popupBg, DEFAULT_COLORS.popupBg);
    assert.equal(colors.heading1, "#112233");
});

test("popupBg reaches the CSS variables and is only saved when changed", () => {
    const vars = colorsToVars(resolveColors({ popupBg: "#102030" }));
    assert.equal(vars["--bm-popup-bg"], "#102030");
    assert.deepEqual(toOverrides(resolveColors({})), {});
    assert.deepEqual(toOverrides(resolveColors({ popupBg: "#102030" })), { popupBg: "#102030" });
});
