/*
 * Tests for the color helpers (pure code, no Discord needed).
 * Run with:  npx tsx --test tests/colors.test.ts
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { detectHexColor, HEX_COLOR_SOURCE, isValidHexColor } from "../parser/colors";
import { formatHex, formatRgb, parseHexColor } from "../parser/colorValues";

const matches = (text: string) => [...text.matchAll(new RegExp(HEX_COLOR_SOURCE, "g"))]
    .map(m => m[0])
    .filter(isValidHexColor);

test("colors made only of digits are detected too (#000, #123, #123456)", () => {
    assert.deepEqual(matches("negro #000 y gris #123 y #123456"), ["#000", "#123", "#123456"]);
    assert.equal(detectHexColor("#000"), true);
    assert.equal(detectHexColor("#12345678"), true);
});

test("colors with letters still work", () => {
    assert.deepEqual(matches("#fff #FF8800 #ff880080 #abc"), ["#fff", "#FF8800", "#ff880080", "#abc"]);
});

test("wrong lengths and false positives are not colors", () => {
    assert.equal(detectHexColor("#12"), false);
    assert.equal(detectHexColor("#1234"), false);
    assert.equal(detectHexColor("#12345"), false);
    assert.equal(detectHexColor("#abcg"), false);
    assert.equal(detectHexColor("issue#123"), false);
    assert.equal(detectHexColor("&#123;"), false);
    assert.equal(detectHexColor("https://x.com/#fff"), false);
    assert.equal(detectHexColor("## 123"), false);
    assert.equal(detectHexColor("sin colores"), false);
});

test("parseHexColor: #RGB, #RRGGBB and #RRGGBBAA", () => {
    assert.deepEqual(parseHexColor("#f00"), { r: 255, g: 0, b: 0, a: 1 });
    assert.deepEqual(parseHexColor("#123"), { r: 17, g: 34, b: 51, a: 1 });
    assert.deepEqual(parseHexColor("#FF8800"), { r: 255, g: 136, b: 0, a: 1 });
    assert.deepEqual(parseHexColor("#000"), { r: 0, g: 0, b: 0, a: 1 });

    const withAlpha = parseHexColor("#ff880080")!;
    assert.equal(withAlpha.r, 255);
    assert.equal(withAlpha.g, 136);
    assert.equal(withAlpha.b, 0);
    assert.ok(Math.abs(withAlpha.a - 128 / 255) < 1e-9);
});

test("parseHexColor rejects anything that is not a hex color", () => {
    assert.equal(parseHexColor("#12"), null);
    assert.equal(parseHexColor("#12345"), null);
    assert.equal(parseHexColor("ff0000"), null);
    assert.equal(parseHexColor("#gggggg"), null);
});

test("formatRgb: rgb() without alpha, rgba() with it", () => {
    assert.equal(formatRgb({ r: 255, g: 136, b: 0, a: 1 }), "rgb(255, 136, 0)");
    assert.equal(formatRgb(parseHexColor("#ff880080")!), "rgba(255, 136, 0, 0.5)");
    assert.equal(formatRgb(parseHexColor("#00000000")!), "rgba(0, 0, 0, 0)");
});

test("formatHex: always long and uppercase, alpha only when not opaque", () => {
    assert.equal(formatHex(parseHexColor("#f80")!), "#FF8800");
    assert.equal(formatHex(parseHexColor("#123456")!), "#123456");
    assert.equal(formatHex(parseHexColor("#ff880080")!), "#FF880080");
});
