import { describe, it, expect, vi, beforeEach } from 'vitest';

const upsert = vi.fn();
vi.mock('@my4mlife/contact-upsert', () => ({ upsertContact: (...a: unknown[]) => upsert(...a) }));

import { captureFormContact } from './form-contact';

const ddb = { send: vi.fn() };
beforeEach(() => { upsert.mockReset(); upsert.mockResolvedValue(undefined); });

describe('captureFormContact', () => {
  it.each(['coaching-application', 'partner-application', 'contact', 'referral', 'request-app-homepage'])(
    'allowlisted %s with a valid email makes one lead upsert',
    async (formId) => {
      const fields = formId === 'referral' ? { referrerEmail: 'a@b.com' } : { email: 'a@b.com' };
      await captureFormContact(ddb, { formId, fields });
      expect(upsert).toHaveBeenCalledTimes(1);
      const input = upsert.mock.calls[0][1];
      expect(input).toMatchObject({ email: 'a@b.com', source: `form:${formId}`, stage: 'lead' });
      expect(input.marketingConsent).toBeUndefined();
    },
  );

  it('passes first/last name and the captains-table tag for coaching, and nothing else', async () => {
    await captureFormContact(ddb, {
      formId: 'coaching-application',
      fields: { firstName: 'Pat', lastName: 'Lee', email: 'pat@x.com', phone: '+15125550100', whyNow: 'private health text', goals: ['x'], location: 'Austin' },
    });
    const input = upsert.mock.calls[0][1];
    expect(input).toEqual({ email: 'pat@x.com', source: 'form:coaching-application', stage: 'lead', firstName: 'Pat', lastName: 'Lee', tags: ['captains-table'] });
  });

  it('partner-application: contact name split, push-patch-partner tag, no business/phone/website fields', async () => {
    await captureFormContact(ddb, { formId: 'partner-application', fields: { name: 'Dana Reyes', email: 'd@glow.com', phone: '+15125550100', businessName: 'Glow', website: 'glow.com' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'd@glow.com', source: 'form:partner-application', stage: 'lead', firstName: 'Dana', lastName: 'Reyes', tags: ['push-patch-partner'] });
  });

  it('ambassador-application: name split, ambassador tag, no city/state/phone/notes fields', async () => {
    await captureFormContact(ddb, { formId: 'ambassador-application', fields: { name: 'Robin Sample', email: 'R@x.com', phone: '+15125550100', city: 'Plano', state: 'TX', whereShare: 'gym', notes: 'n' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'r@x.com', source: 'form:ambassador-application', stage: 'lead', firstName: 'Robin', lastName: 'Sample', tags: ['ambassador'] });
  });

  it('speaking-inquiry: name split, speaking tag, no organization/notes/dates fields', async () => {
    await captureFormContact(ddb, { formId: 'speaking-inquiry', fields: { name: 'Pat Lee', email: 'Pat@Org.com', organization: 'Org', notes: 'n', preferredDates: 'May' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'pat@org.com', source: 'form:speaking-inquiry', stage: 'lead', firstName: 'Pat', lastName: 'Lee', tags: ['speaking'] });
  });

  it('work-pilot: name split, work-pilot tag, no company/employees/phone fields', async () => {
    await captureFormContact(ddb, { formId: 'work-pilot', fields: { name: 'Sam Hill', email: 'Sam@Corp.com', company: 'Corp', employees: '75', phone: '+15125550100', consent: true } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'sam@corp.com', source: 'form:work-pilot', stage: 'lead', firstName: 'Sam', lastName: 'Hill', tags: ['work-pilot'] });
  });

  for (const id of ['work-partner', 'work-talk']) {
    it(`${id}: captured as a lead with its own tag; interest/company/employees not forwarded`, async () => {
      await captureFormContact(ddb, { formId: id, fields: { name: 'Sam Hill', email: 'Sam@Corp.com', company: 'Corp', employees: '75', interest: id === 'work-talk' ? 'talk' : 'partner', consent: true } });
      expect(upsert.mock.calls[0][1]).toEqual({ email: 'sam@corp.com', source: `form:${id}`, stage: 'lead', firstName: 'Sam', lastName: 'Hill', tags: [id] });
    });
  }

  it('splits a single "name" into first and last on the first space', async () => {
    await captureFormContact(ddb, { formId: 'contact', fields: { name: 'Mary Ann van Dyke', email: 'm@x.com', message: 'hi', subject: 's' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'm@x.com', source: 'form:contact', stage: 'lead', firstName: 'Mary', lastName: 'Ann van Dyke' });
  });

  it('single-word name becomes firstName only; no tags for non-coaching forms', async () => {
    await captureFormContact(ddb, { formId: 'request-app-homepage', fields: { firstName: 'Sam', email: 's@x.com', source: 'request-app-homepage' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 's@x.com', source: 'form:request-app-homepage', stage: 'lead', firstName: 'Sam' });
  });

  it('referral captures only the submitter (referrerEmail/referrerName)', async () => {
    await captureFormContact(ddb, { formId: 'referral', fields: { referrerName: 'Ann Ray', referrerEmail: 'ann@x.com', code: 'ABC12', link: 'my4mlife.com/ref/ABC12' } });
    expect(upsert.mock.calls[0][1]).toEqual({ email: 'ann@x.com', source: 'form:referral', stage: 'lead', firstName: 'Ann', lastName: 'Ray' });
  });

  it('normalises email case/whitespace', async () => {
    await captureFormContact(ddb, { formId: 'contact', fields: { email: '  Pat@X.com ' } });
    expect(upsert.mock.calls[0][1].email).toBe('pat@x.com');
  });

  it.each([
    ['other formId', { formId: 'consult-intake', fields: { email: 'a@b.com' } }],
    ['questionnaire formId', { formId: 'glp1-questionnaire', fields: { email: 'a@b.com' } }],
    ['missing email', { formId: 'contact', fields: { name: 'x' } }],
    ['invalid email', { formId: 'contact', fields: { email: 'nope' } }],
    ['non-string email', { formId: 'contact', fields: { email: 42 } }],
    ['null fields', { formId: 'contact', fields: null }],
  ])('%s makes no call', async (_n, form) => {
    await captureFormContact(ddb, form as any);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('swallows ddb errors and logs without the email address', async () => {
    upsert.mockRejectedValue(new Error('ddb down'));
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(captureFormContact(ddb, { formId: 'contact', fields: { email: 'secret@x.com' } })).resolves.toBeUndefined();
    expect(err).toHaveBeenCalled();
    expect(JSON.stringify(err.mock.calls)).not.toContain('secret@x.com');
    err.mockRestore();
  });
});
