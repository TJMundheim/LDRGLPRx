// What GLP stack emails add to the GLP ones. Pure text. Patient copy never names the patch supplier, a formula, a dose or a health answer.
import { blendFor } from './blends';
import { rxProduct } from './rx-products';
import { HOWTO_URL, SAFETY } from './patch-copy';
import { STACK_PATCH_SKU, stackKind, glpBaseSku, boxHasPatch } from './stacks';

/** What happened to the patch order for one box. 'none' = this box has no patch set. 'failed' = certainly not sent. 'unsure' = the send broke off. */
export type PatchStatus = 'none' | 'sent' | 'test' | 'failed' | 'unsure';
const glpName = (sku: string): string => rxProduct(glpBaseSku(sku))?.name ?? 'GLP';
const PATCH = `${blendFor(STACK_PATCH_SKU).name} Push Patch set`;

/** Subject / sentence label of a GLP-lane sku. */
export const glpLabel = (sku: string): string => (stackKind(sku) ? 'GLP stack' : 'GLP-1');

/** Patient: what is in this box, with the patch how-to and safety lines when a patch set comes with it. '' for a plain GLP. */
export function patientBox(sku: string, box: number): string {
  if (!stackKind(sku)) return '';
  const patch = boxHasPatch(sku, box);
  const items = [`${glpName(sku)}: four weeks, one dose a week`, 'Tesamorelin: four weeks, on the schedule your physician set',
    ...(patch ? [`One ${PATCH}: six patches, one a week for six weeks. It ships separately from your medication.`]
      : stackKind(sku) === 'super' ? ['No patch set this time: your last two sets cover 12 weeks.'] : [])];
  return `What is in your box\n${items.map((i) => `- ${i}`).join('\n')}\n\n` +
    (patch ? `How to use your patches, with a photo for each step: ${HOWTO_URL}\n\n${SAFETY}\n\n` : '');
}

/** Patient: the shipping sentence after the first approval of a stack. */
export const stackShipText = (sku: string): string =>
  `Your medications ship after the pharmacy fills them. We are placing the order for you now, and it goes to the shipping address you confirmed. We'll email you tracking as soon as they ship.${boxHasPatch(sku, 1) ? ' Your patch set ships separately, to the same address.' : ''}`;

const PATCH_LINE: Record<Exclude<PatchStatus, 'none'>, string> = {
  sent: `${PATCH}: order SENT to Genesis`, test: `${PATCH}: test mode, the Genesis form went to you only`, failed: `${PATCH}: NOT sent, place by hand`,
  unsure: `${PATCH}: may not have been sent. Check your copy of the Genesis email before placing it` };

/** TJ only: box contents for the pharmacy-order email. */
export const boxContents = (sku: string, box: number, patch: PatchStatus): string =>
  [`Box ${box} contents:`, `- ${glpName(sku)}`, '- Tesamorelin',
    ...(patch !== 'none' && boxHasPatch(sku, box) ? [`- ${PATCH_LINE[patch]}`] : stackKind(sku) === 'super' ? ['- No patch set in this box (two sets cover 12 weeks)'] : [])].join('\n');
