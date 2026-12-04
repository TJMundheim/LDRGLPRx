# audit-complete Lambda

`POST /api/audit-complete` is called by the MindSpan assessment when a person finishes.
Contact-write rules: `docs/plan/contact-schema-spec.md`.

## Request (JSON)

`email` (required; `contactId` is derived from it server-side), `firstName`, `phone`, `sex`
(`female`|`male`), `scores`, `top3`, `breakdown`, `totalScore`, `band`, `consent`, `src`
(campaign tag; also `?src=`), and optional `org` (company code, see below).

## What it writes

- **Contact** (marketing list, never scores or answers): via `upsertContact` (source, firstName, phone,
  tags = top-3 category slugs, stage `protege`, `protege` flag, `assessment-complete` event); first
  consent record (`consent`, `consentedAt`, `aiCommsConsent`, `protegeConsent`) set once.
- **Cognito user** (created if missing, no invite email) and **Users** profile: `auditTop3`,
  `intakeAnswers` (both JSON strings; scores live here), `auditCompletedAt`, `consent`, `consentedAt`, `sex`.
- Fires `coordinator-brief`, the welcome/results email (`email-sender`), and an SQS nurture message
  (`NURTURE_QUEUE_URL`, 900s delay).

## Company tag (My4MLife at Work)

A body `org` that matches `src/orgs.ts` (re-validated `^[a-z0-9-]{2,32}$`, lowercased) adds the Contact tag
`org:<code>` and SETs `orgCode` + `peoId` on both Contact and Users (plain SET: changing employers
re-tags). Unknown/invalid values are ignored silently. The tag is never an access gate: employees own
their account and keep it after leaving the company.

## Env vars

`CONTACT_TABLE` (default `Contact`), `AWS_REGION` (default `us-east-2`), `NURTURE_QUEUE_URL`, plus the
user-pool, Users table, and function-name vars read at the top of `src/handler.ts`.
