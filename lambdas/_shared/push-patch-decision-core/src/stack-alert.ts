// TJ only: what a "something failed" alert adds when the order is a GLP stack, so he can place the box by hand. '' for anything else.
import { boxContents } from './stack-emails';
import { rxProduct } from './rx-products';
import { stackKind } from './stacks';

const HOW = 'Box number: not known. This box comes right after the newest "Box N contents" email you have for this patient, counting any box you placed by hand since.';

/** box = undefined when nothing on file says which box it is: the text then says how to find it and leaves the patch set open. */
export function whatToPlace({ sku, box, dose }: { sku: string; box?: number; dose?: string }): string {
  const kind = stackKind(sku);
  if (!kind) return '';
  // A run that failed may or may not have got the patch order out, so a box with a patch set always says to check first.
  const list = boxContents(sku, box ?? 0, 'unsure').split('\n').slice(1).filter((l) => box !== undefined || !/atch set/.test(l));
  if (kind === 'tesa') list.push('- No patch set in this box');
  else if (box === undefined) list.push('- Patch set: depends on the box number. Do not place one until you know it (boxes 1, 2, 4, 5, 7, 8 and so on have one)');
  return ['What belongs to this order:', `Product: ${rxProduct(sku)?.name ?? sku}`, box === undefined ? `${HOW}\nContents:` : `Box ${box} contents:`, ...list, `Dose on file: ${dose || 'none found, open the encounter'}`].join('\n');
}
