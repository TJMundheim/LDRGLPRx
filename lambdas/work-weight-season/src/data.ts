/** Reads only: Users (Get + Scan, reused from the challenge board) and Adherence (Query per member). */
import type { Row } from '../../work-challenge-board/src/board';
import { metricRows } from '../../work-challenge-board/src/data';
import { WEIGH_ACTION } from './weigh';

export { getUser, usersInPeo } from '../../work-challenge-board/src/data';

/** count-weight rows dated start..end (callers pass end = today so future rows are never read). */
export const weighRows = (ids: string[], start: string, end: string): Promise<Row[]> => metricRows(ids, { start, end }, WEIGH_ACTION);
