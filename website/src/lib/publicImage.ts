import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Build-time check for optional photos. Returns the public URL path only when the
 * file exists under website/public; otherwise null, so callers render nothing.
 */
export function publicImage(path: string, root: string = join(process.cwd(), 'public')): string | null {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return existsSync(join(root, clean)) ? clean : null;
}
