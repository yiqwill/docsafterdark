import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const bundle = readFileSync(
    new URL("../build/docs.bundle.js", import.meta.url),
    "utf8"
);

function boot(pathname, { marker = false, loading = false } = {}) {
    const classes = new Set();
    const style = new Map();
    const storageListeners = [];
    const messageListeners = [];
    const windowListeners = new Map();
    const documentListeners = new Map();
    const elements = new Map();
    const reads = [];
    const writes = [];
    const chrome = {
        runtime: {
            getManifest: () => ({ version: "0.0.0" }),
            getURL: (path) => `chrome-extension://fixture/${path}`,
            onMessage: { addListener: (fn) => messageListeners.push(fn) },
        },
        storage: {
            local: {
                get: (keys) =>
                    new Promise((resolve) => reads.push({ keys, resolve })),
                set: (value) => writes.push(value),
                remove: (key) => writes.push(key),
            },
            onChanged: { addListener: (fn) => storageListeners.push(fn) },
        },
    };
    const document = {
        readyState: loading ? "loading" : "complete",
        head: null,
        body: null,
        addEventListener: (type, fn) => documentListeners.set(type, fn),
        createElement: () => ({}),
        getElementById: (id) => elements.get(id) ?? null,
        querySelector(selector) {
            if (selector === ".docs-homescreen-gb-container") {
                return marker && document.readyState !== "loading" ? {} : null;
            }
            if (selector.startsWith("#")) {
                return elements.get(selector.slice(1)) ?? null;
            }
            return null;
        },
        documentElement: {
            appendChild(element) {
                elements.set(element.id, element);
                element.remove = () => elements.delete(element.id);
            },
            classList: {
                add: (...tokens) =>
                    tokens.forEach((token) => classes.add(token)),
                remove: (...tokens) =>
                    tokens.forEach((token) => classes.delete(token)),
            },
            style: {
                setProperty: (property, value) => style.set(property, value),
                removeProperty: (property) => style.delete(property),
            },
        },
    };
    const window = {
        addEventListener: (type, fn) => windowListeners.set(type, fn),
    };
    runInNewContext(bundle, {
        chrome,
        console,
        document,
        location: { pathname },
        window,
    });

    return {
        reads,
        writes,
        storageListeners,
        messageListeners,
        windowListeners,
        documentListeners,
        elements,
        classes,
        style,
    };
}

test("recognizes landing routes before the Docs homepage DOM is ready", () => {
    for (const path of ["/document/", "/document/u/0/", "/document/u/2"]) {
        const page = boot(path, { loading: true });
        assert.deepEqual(Array.from(page.reads[0].keys), [
            "mode",
            "dark_mode",
            "light_mode",
            "accent_color",
        ]);
        assert.equal(page.storageListeners.length, 1);
        assert.equal(page.messageListeners.length, 1);
    }

    assert.equal(
        boot("/document/other", { marker: true }).reads[0].keys.length,
        4
    );

    for (const path of [
        "/document/d/example/edit",
        "/document/u/0/d/example/view",
        "/document/d/e/example/pub",
    ]) {
        const page = boot(path);
        assert.ok(page.reads[0].keys.includes("version"));
        assert.ok(page.reads[0].keys.includes("invert"));
        assert.equal(page.storageListeners.length, 0);
    }
});

test("starts the editor theme before the head and body exist and respects Off", async () => {
    for (const mode of [0, 2]) {
        const page = boot("/document/u/0/d/example/edit", { loading: true });
        assert.ok(page.documentListeners.has("DOMContentLoaded"));
        assert.ok(page.reads[0].keys.includes("doc_bg"));
        assert.equal(page.elements.size, 0);
        page.reads[0].resolve({ mode });
        await setImmediate();

        if (mode === 2) {
            assert.ok(page.classes.has("DocsAfterDark_dark"));
            assert.equal(
                page.elements.get("DocsAfterDark_stylesheet").href,
                "chrome-extension://fixture/docs.bundle.css"
            );
            page.storageListeners[0]({ mode: { newValue: 0 } }, "local");
        }
        assert.equal(page.classes.size, 0);
        assert.equal(page.elements.size, 0);
        assert.deepEqual(page.writes, []);
    }
});

test("reconciles popup changes during startup and clears theme effects in Off", async () => {
    const page = boot("/document/u/0/");
    const [storage] = page.storageListeners;
    const [message] = page.messageListeners;

    storage({ dark_mode: { newValue: { variant: 1 } } }, "local");
    storage({ mode: { newValue: 1 } }, "sync");
    message({ type: "setAccentColor", color: { hue: 71 } });
    page.reads[0].resolve({
        mode: 2,
        dark_mode: { variant: 0 },
        accent_color: { hue: 225 },
    });
    await setImmediate();

    assert.deepEqual(
        page.classes,
        new Set([
            "DocsAfterDark_home",
            "DocsAfterDark_dark",
            "DocsAfterDark_midnight",
        ])
    );
    assert.equal(page.style.get("--DocsAfterDark_accentHue"), "71");

    storage(
        { mode: { newValue: 1 }, accent_color: { newValue: { hue: 127 } } },
        "local"
    );
    assert.deepEqual(
        page.classes,
        new Set([
            "DocsAfterDark_home",
            "DocsAfterDark_light",
            "DocsAfterDark_normal",
        ])
    );
    assert.equal(page.style.get("--DocsAfterDark_accentHue"), "127");

    storage({ mode: { newValue: 0 } }, "local");
    assert.equal(page.classes.size, 0);
    assert.equal(page.style.size, 0);
    assert.deepEqual(page.writes, []);
});

test("reads the latest settings when restored from the back-forward cache", async () => {
    const page = boot("/document/");
    page.reads[0].resolve({ mode: 0 });
    await setImmediate();

    page.windowListeners.get("pageshow")({ persisted: false });
    assert.equal(page.reads.length, 1);
    page.windowListeners.get("pageshow")({ persisted: true });
    page.reads[1].resolve({ mode: 2 });
    await setImmediate();
    assert.ok(page.classes.has("DocsAfterDark_home"));
    assert.ok(page.classes.has("DocsAfterDark_normal"));
    assert.deepEqual(page.writes, []);
});
