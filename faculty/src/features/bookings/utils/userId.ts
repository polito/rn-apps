/** University ID number without the user-type prefix, e.g. d012345 → 012345. */
export const stripIdPrefix = (id: string) => id.trim().replace(/^[a-z]+/i, '');
