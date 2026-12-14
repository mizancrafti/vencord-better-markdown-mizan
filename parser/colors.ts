/*
 * Hex Color Detection
 *
 * Matches #RGB, #RRGGBB and #RRGGBBAA. To avoid false positives:
 *  - not preceded by a word character, "&", "/" or "#" (HTML entities,
 *    URL fragments, "##")
 *  - not followed by a word character (so #F7F6F3a isn't a color)
 *
 * Values made only of digits (#000, #123, #123456) are colors too. The side
 * effect: an issue number like "#123" also gets a swatch.
 */

export const HEX_COLOR_SOURCE =
    "(?<![\\w&/#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?!\\w)";

/** Extra filter for matches of HEX_COLOR_SOURCE (every match is valid for now). */
export function isValidHexColor(_value: string): boolean {
    return true;
}

export function detectHexColor(text: string): boolean {
    const re = new RegExp(HEX_COLOR_SOURCE, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
        if (isValidHexColor(m[0])) return true;
    }
    return false;
}
