/*
 * Color Swatch
 *
 * Adds a small filled square after every hex color (#RRGGBB) found in the
 * text that Discord's parser returns. Works on the React tree: strings are
 * split around colors, other elements are cloned with their new children.
 *
 * Clicking the square opens a small popup above it with a big sample of the
 * color and its values (HEX and RGB). Clicking a value copies it.
 */

import { copyWithToast } from "@utils/discord";
import { React, ReactDOM } from "@webpack/common";

import { HEX_COLOR_SOURCE, isValidHexColor } from "../parser/colors";
import { formatHex, formatRgb, parseHexColor } from "../parser/colorValues";

const POPUP_WIDTH = 252;
const MARGIN = 8;

function ColorPopup({ color, anchor, swatch, onClose }: { color: string; anchor: DOMRect; swatch: React.RefObject<HTMLElement>; onClose: () => void; }) {
    const parsed = parseHexColor(color);
    const ref = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const onDown = (e: MouseEvent) => {
            const target = e.target as Node;
            // A click on the swatch itself is handled by the swatch (it toggles the popup)
            if (ref.current && !ref.current.contains(target) && !swatch.current?.contains(target)) onClose();
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        // The popup is fixed to the screen: close it if the chat moves under it
        window.addEventListener("scroll", onClose, true);
        window.addEventListener("resize", onClose);
        return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
            window.removeEventListener("scroll", onClose, true);
            window.removeEventListener("resize", onClose);
        };
    }, [onClose, swatch]);

    if (!parsed) return null;

    // Centered above the swatch, kept inside the window; below it if there is no room
    const left = Math.min(
        Math.max(MARGIN, anchor.left + anchor.width / 2 - POPUP_WIDTH / 2),
        window.innerWidth - POPUP_WIDTH - MARGIN
    );
    const above = anchor.top > 150;
    const style: React.CSSProperties = above
        ? { left, bottom: window.innerHeight - anchor.top + MARGIN }
        : { left, top: anchor.bottom + MARGIN };

    // The popup lives in <body>, outside the message: copy the theme of the message
    // (its classes and the inline colors of the Custom theme) so it follows it
    const host = swatch.current?.closest(".bm-enhanced-content") as HTMLElement | null;
    const themeClass = host
        ? [...host.classList].filter(c => c === "bm-themed" || c.startsWith("bm-theme-")).join(" ")
        : "";
    const themeVars: Record<string, string> = {};
    if (host) {
        for (let i = 0; i < host.style.length; i++) {
            const name = host.style[i];
            if (name.startsWith("--")) themeVars[name] = host.style.getPropertyValue(name);
        }
    }

    const rows: [string, string][] = [
        ["HEX", formatHex(parsed)],
        ["RGB", formatRgb(parsed)]
    ];

    return ReactDOM.createPortal(
        <div
            ref={ref}
            className={`bm-color-popup ${themeClass}`.trim()}
            style={{ ...themeVars, ...style, width: POPUP_WIDTH } as React.CSSProperties}
            role="dialog"
        >
            <div className="bm-color-popup-sample">
                <div style={{ backgroundColor: color }} />
            </div>
            {rows.map(([label, value]) => (
                <button
                    key={label}
                    type="button"
                    className="bm-color-popup-row"
                    title="Copy"
                    onClick={() => copyWithToast(value)}
                >
                    <span>{label}</span>
                    <code>{value}</code>
                </button>
            ))}
        </div>,
        document.body
    );
}

export function ColorSwatch({ color }: { color: string; }) {
    const [anchor, setAnchor] = React.useState<DOMRect | null>(null);
    const close = React.useCallback(() => setAnchor(null), []);
    const swatchRef = React.useRef<HTMLSpanElement>(null);

    const toggle = (el: HTMLElement) => setAnchor(prev => (prev ? null : el.getBoundingClientRect()));

    return (
        <>
            <span
                ref={swatchRef}
                className="bm-color-swatch"
                style={{ backgroundColor: color }}
                title={color}
                role="button"
                tabIndex={0}
                onClick={e => {
                    e.stopPropagation();
                    toggle(e.currentTarget as HTMLElement);
                }}
                onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggle(e.currentTarget as HTMLElement);
                    }
                }}
            />
            {anchor && <ColorPopup color={color} anchor={anchor} swatch={swatchRef} onClose={close} />}
        </>
    );
}

function splitHex(text: string): React.ReactNode {
    const re = new RegExp(HEX_COLOR_SOURCE, "g");
    const parts: React.ReactNode[] = [];
    let last = 0;
    let m: RegExpExecArray | null;

    while ((m = re.exec(text)) !== null) {
        if (!isValidHexColor(m[0])) continue;
        const end = m.index + m[0].length;
        parts.push(text.slice(last, end));
        parts.push(<ColorSwatch key={`bm-sw-${m.index}`} color={m[0]} />);
        last = end;
    }

    if (parts.length === 0) return text;
    if (last < text.length) parts.push(text.slice(last));
    return parts;
}

/**
 * Walk a React node tree and put a swatch after each hex color.
 * Returns the same reference when nothing changed. Links are left alone
 * (a "#fff" in a URL fragment isn't a color).
 */
export function swatchify(node: React.ReactNode): React.ReactNode {
    if (typeof node === "string") return splitHex(node);

    if (Array.isArray(node)) {
        let changed = false;
        const mapped = node.map(child => {
            const result = swatchify(child);
            if (result !== child) changed = true;
            return result;
        });
        return changed ? mapped : node;
    }

    if (React.isValidElement(node)) {
        const el = node as React.ReactElement<any>;
        if (el.type === "a") return node;

        const children = el.props?.children;
        if (children == null || typeof children === "function") return node;

        const next = swatchify(children);
        return next === children ? node : React.cloneElement(el, undefined, next);
    }

    return node;
}
