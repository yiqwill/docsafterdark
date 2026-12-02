import {
    DarkModeOperation,
    ExtensionMode,
    LightModeOperation,
    type AccentColorOptions,
    type ExtensionData,
} from "./types";
import { addClassToHTML, removeClassFromHTML, setStyleProperty } from "./util";
import { themeClasses } from "./values";

type ThemeSettings = Pick<ExtensionData, "mode" | "dark_mode" | "light_mode">;

function clearTheme() {
    removeClassFromHTML(...Object.values(themeClasses));
}

function applyTheme({ mode, dark_mode, light_mode }: ThemeSettings) {
    if (mode === ExtensionMode.Dark) {
        switch (dark_mode.variant) {
            case DarkModeOperation.Normal:
                addClassToHTML(themeClasses.dark, themeClasses.normal);
                return;
            case DarkModeOperation.Midnight:
                addClassToHTML(themeClasses.dark, themeClasses.midnight);
                return;
        }
        throw new Error("Unknown dark mode operation: " + dark_mode.variant);
    }

    if (mode === ExtensionMode.Light) {
        if (light_mode.variant === LightModeOperation.Normal) {
            addClassToHTML(themeClasses.light, themeClasses.normal);
            return;
        }
        throw new Error("Unknown light mode operation: " + light_mode.variant);
    }

    throw new Error("Unknown extension operation: " + mode);
}

function applyAccentColor({ hue }: AccentColorOptions) {
    setStyleProperty("accentHue", hue.toString());
}

export { applyAccentColor, applyTheme, clearTheme, type ThemeSettings };
