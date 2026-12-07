/** Consumer-only page content renders only once the org/track lookup has resolved (undefined = pending). */
export function showConsumerPage(myOrg: { programTrack?: string | null } | null | undefined, userTrack: 'work' | 'standard'): boolean {
  return myOrg !== undefined && userTrack !== 'work';
}
