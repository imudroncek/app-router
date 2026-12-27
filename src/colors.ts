/**
 * Accept solid hex colors only. Other values are ignored so a malformed
 * application document cannot inject arbitrary CSS into the launcher.
 */
export function readHexColor(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const color = value.trim();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : undefined;
}

/**
 * Choose a readable black or white foreground for a validated solid hex color.
 * The relative luminance calculation uses linear sRGB values.
 * @param color Hex color in #RGB or #RRGGBB format.
 */
export function getContrastColor(color: string): string {
    let hex = color.slice(1);
    if (hex.length === 3) {
        hex = hex.split('').map(character => character + character).join('');
    }

    const [red, green, blue] = [0, 2, 4].map(position => {
        const channel = parseInt(hex.slice(position, position + 2), 16) / 255;
        return channel <= 0.04045
            ? channel / 12.92
            : Math.pow((channel + 0.055) / 1.055, 2.4);
    });

    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const blackContrast = (luminance + 0.05) / 0.05;
    const whiteContrast = 1.05 / (luminance + 0.05);
    return blackContrast >= whiteContrast ? '#000000' : '#ffffff';
}
