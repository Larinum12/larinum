/**
 * Service catalogue. Texts live in the dictionaries (src/i18n/*.ts -> services.items.<id>).
 * To add a service: add an id here, add texts for it in ru.ts, uz.ts and en.ts, and an icon in Icon.astro.
 */
export const serviceIds = ['web', 'video', 'decks', 'menus', 'games', 'design', 'ai'] as const;

export type ServiceId = (typeof serviceIds)[number];
