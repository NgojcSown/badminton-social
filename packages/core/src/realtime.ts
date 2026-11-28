let counter = 0;

/**
 * Unique Realtime channel name per subscription. supabase-js returns the existing channel for a
 * repeated name, and `.on()` after `subscribe()` throws, so two subscribers to the same feed
 * (header badge + page list) must never share a name.
 */
export function uniqueChannelName(base: string): string {
  counter += 1;
  return `${base}#${counter}`;
}
