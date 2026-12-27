/** The appearance selected by the user. System follows the device preference. */
export type ThemePreference = 'system' | 'light' | 'dark';

/** Ignore unknown or outdated storage values. */
export function parseThemePreference(value: unknown): ThemePreference {
    return value === 'light' || value === 'dark' ? value : 'system';
}
