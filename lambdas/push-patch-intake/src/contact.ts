import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { upsertContact } from '@my4mlife/contact-upsert';
import { attributionMetadata, type Attribution } from './attribution';
import type { Heard } from './heard';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION ?? 'us-east-2' }));

/** Flat Contact.firstTouch: ref, landing, utm (joined), click, at. */
const firstTouchFields = (a: Attribution): Record<string, string> => {
  const m = attributionMetadata(a);
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k.replace(/^src_/, ''), v]));
};

/** A real number has >= 10 digits and is not all zeros (e.g. +10000000000). */
const realPhone = (p: string): string | undefined => {
  const digits = p.replace(/\D/g, '');
  return digits.length >= 10 && !/^1?0+$/.test(digits) ? p.trim() : undefined;
};

/**
 * Record the Push Patch buyer (`pre`: unpaid lead from the pre-payment form; default: paid customer) on the shared Contact list: email,
 * name and phone ONLY. DOB, sex, meds, conditions, allergies, shipping and
 * screening never reach this call. Never throws: failure must not fail the intake.
 */
export async function captureContact(a: { email: string; fullName: string; phone: string; pre?: boolean; firstTouch?: Attribution; heardFrom?: Heard }): Promise<void> {
  const [first = '', ...rest] = a.fullName.trim().split(/\s+/);
  const lastName = rest.join(' ');
  const phone = realPhone(a.phone);
  try {
    await upsertContact(ddb, {
      email: a.email,
      ...(first ? { firstName: first } : {}),
      ...(lastName ? { lastName } : {}),
      ...(phone ? { phone } : {}),
      source: a.pre ? 'push-patch-form' : 'push-patch-intake',
      tags: ['push-patch'],
      ...(a.firstTouch ? { firstTouch: firstTouchFields(a.firstTouch) } : {}),
      ...(a.heardFrom?.how || a.heardFrom?.who ? { heardFrom: { ...(a.heardFrom.how ? { how: a.heardFrom.how } : {}), ...(a.heardFrom.who ? { who: a.heardFrom.who } : {}) } } : {}), // referrer email stays in Referrals only
      stage: a.pre ? 'lead' : 'customer',
      event: { type: a.pre ? 'push-patch-form' : 'push-patch-intake' },
    });
  } catch (e) {
    console.warn('[push-patch-intake] contact upsert failed', { error: (e as Error)?.name ?? 'Error' });
  }
}
