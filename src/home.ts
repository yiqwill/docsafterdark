import {
    applyAccentColor,
    applyTheme,
    clearTheme,
    type ThemeSettings,
} from "./theme";
import { ExtensionMode, type ExtensionData } from "./types";
import {
    addClassToHTML,
    getStorage,
    registerMessageListener,
    registerStorageListener,
    removeClassFromHTML,
} from "./util";
import { defaultExtensionData, STYLE_PROPERTY_PREFIX } from "./values";

type HomeSettings = ThemeSettings & Pick<ExtensionData, "accent_color">;

const homeClass = "home";
const keyboardNavigationClass = "homeKeyboardNavigation";
const defaults: HomeSettings = {
    mode: defaultExtensionData.mode,
    dark_mode: defaultExtensionData.dark_mode,
    light_mode: defaultExtensionData.light_mode,
    accent_color: defaultExtensionData.accent_color,
};

export async function initializeHomepage() {
    let settings = { ...defaults };
    let pending: Partial<HomeSettings> | undefined;

    function render() {
        clearTheme();

        if (settings.mode !== ExtensionMode.Dark) {
            removeClassFromHTML(keyboardNavigationClass);
        }

        if (settings.mode === ExtensionMode.Off) {
            removeClassFromHTML(homeClass);
            document.documentElement.style.removeProperty(
                STYLE_PROPERTY_PREFIX + "accentHue"
            );
            return;
        }

        applyTheme(settings);
        applyAccentColor(settings.accent_color);
        addClassToHTML(homeClass);
    }

    function update(changes: Partial<HomeSettings>) {
        if (pending) {
            Object.assign(pending, changes);
            return;
        }

        Object.assign(settings, changes);
        render();
    }

    async function readSettings() {
        if (pending) {
            return;
        }

        // Storage events and the popup preview can arrive before the read
        // completes. Apply them in arrival order over the startup snapshot.
        const updates: Partial<HomeSettings> = {};
        pending = updates;
        try {
            const saved = await getStorage<Partial<HomeSettings>>(
                "mode",
                "dark_mode",
                "light_mode",
                "accent_color"
            );
            settings = { ...defaults, ...saved, ...updates };
        } finally {
            pending = undefined;
        }
        render();
    }

    registerStorageListener((changes, area) => {
        if (area !== "local") {
            return;
        }

        const themeChanges: Partial<HomeSettings> = {};
        if (changes.mode) {
            themeChanges.mode = changes.mode.newValue ?? defaults.mode;
        }
        if (changes.dark_mode) {
            themeChanges.dark_mode =
                changes.dark_mode.newValue ?? defaults.dark_mode;
        }
        if (changes.light_mode) {
            themeChanges.light_mode =
                changes.light_mode.newValue ?? defaults.light_mode;
        }
        if (changes.accent_color) {
            themeChanges.accent_color =
                changes.accent_color.newValue ?? defaults.accent_color;
        }

        if (Object.keys(themeChanges).length) {
            update(themeChanges);
        }
    });

    registerMessageListener((message) => {
        if (message.type === "setAccentColor") {
            update({ accent_color: message.color });
        }
    });

    // Docs focuses its Recent listbox on load. Chrome matches :focus-visible
    // for that focus as well as for Tab, so track actual keyboard navigation.
    window.addEventListener(
        "keydown",
        (event) => {
            if (event.key === "Tab" && settings.mode === ExtensionMode.Dark) {
                addClassToHTML(keyboardNavigationClass);
            }
        },
        true
    );
    window.addEventListener(
        "pointerdown",
        () => removeClassFromHTML(keyboardNavigationClass),
        true
    );

    window.addEventListener("pageshow", (event) => {
        if (event.persisted) {
            removeClassFromHTML(keyboardNavigationClass);
            void readSettings();
        }
    });
    await readSettings();
}
