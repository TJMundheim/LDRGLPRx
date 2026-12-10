import { challengeWindow } from '../../work-challenge-board/src/handler';
import * as data from './data';
import { run } from './run';

// Monday 14:00 UTC. Acts only when CHALLENGE_METRIC=texas; SEND_ENABLED must be 'true' to send (else counts-only dry run).
export const handler = () => run({
  sendEnabled: process.env.SEND_ENABLED === 'true', metric: process.env.CHALLENGE_METRIC ?? '', window: challengeWindow(),
  orgs: data.orgs, loadOrg: data.loadOrg, rows: data.rows, contact: data.contact, send: data.send, log: (l) => console.log(l),
});
