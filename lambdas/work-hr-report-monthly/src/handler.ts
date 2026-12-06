import { writeFileSync } from 'node:fs';
import { deps } from './data';
import { run } from './run';

// EventBridge monthly (rule deployed DISABLED). SEND_ENABLED must be exactly 'true' to send; otherwise dry run.
export async function handler() {
  const dir = process.env.DRY_RUN_DIR;
  return run({ ...deps, writeFile: dir ? (n, h) => writeFileSync(`${dir}/${n}`, h) : undefined }, process.env);
}
