// The one dose rule for approving a GLP-lane order: undefined = fine, else why it cannot be approved yet.
import { stackKind, stackDoseOk } from './stacks';

export const doseProblem = (sku: string, dose: string | undefined): string | undefined =>
  stackKind(sku)
    ? (dose && stackDoseOk(sku, dose) ? undefined : 'A stack needs both doses to be approved: the weekly GLP dose and the tesamorelin dose and schedule.')
    : (dose ? undefined : 'A dose is required to approve a GLP-1 order.');
