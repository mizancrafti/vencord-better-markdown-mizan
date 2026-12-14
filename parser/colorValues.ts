/*
 * Color values
 *
 * Turns a hex color (#RGB, #RRGGBB, #RRGGBBAA) into its channels and formats
 * them for the popup that opens when a color swatch is clicked.
 * Pure code (no Discord imports) so it can be tested on its own.
 */

export interface RgbaColor {
    r: number;
    g: number;
    b: number;
    /** 0 to 1 */
    a: number;
}

export function parseHexColor(value: string): RgbaColor | null {
    const m = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(value);
    if (!m) return null;

    let hex = m[1];
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");

    return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
    };
}

export function formatRgb({ r, g, b, a }: RgbaColor): string {
    if (a >= 1) return `rgb(${r}, ${g}, ${b})`;
    return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(2)})`;
}

const hex2 = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();

/** Long, uppercase form; the alpha channel only when the color isn't opaque. */
export function formatHex({ r, g, b, a }: RgbaColor): string {
    const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
    return a >= 1 ? base : base + hex2(Math.round(a * 255));
}
