import { describe, it, expect } from 'vitest';
import { dfwStatus, deliveryLine, normalizeZip } from './dfw-zip';

describe('dfw-zip', () => {
  it.each(['75001', '75101', '75201', '75301', '76001', '76101', '76201', '76034', '75034-1234', '750341234', ' 76034 '])('%s is DFW', (z) => expect(dfwStatus(z)).toBe('dfw'));
  it.each(['78701', '77001', '75401', '74999', '76301', '90210'])('%s is outside', (z) => expect(dfwStatus(z)).toBe('outside'));
  it.each([undefined, null, '', '7503', '750345', 'abcde', '75034-12', '75034-12345', 12345.5])('%s is invalid', (z) => expect(dfwStatus(z)).toBe('invalid'));
  it('normalizes ZIP+4', () => expect(normalizeZip('76034-0001')).toBe('76034'));
  it('delivery lines', () => {
    expect(deliveryLine('76034')).toBe('DFW: pharmacy-filled syringes, home delivery');
    expect(deliveryLine('78701')).toBe('Outside DFW: standard shipping');
    expect(deliveryLine(undefined)).toBe('Check the address: no valid ZIP');
  });
});
