/**
 * Typed GraphQL operation functions for the LDRGLPRx AppSync API.
 *
 * Each function builds the document inline and delegates to the shared client.
 * Import the singleton `gql` client or pass your own via the second argument.
 */

import { gql as defaultClient, appsyncClient } from './client.js';
import type { ClientOptions } from './client.js';

// ─── Type imports (generated) ─────────────────────────────────────────────────
// Re-exported so callers import from one place.
export type {
  AppConfig,
  Tier,
  TierCatalog,
  Program,
  WeeklyContent,
  UserProfile,
  UpsertMyProfileInput,
  DiscoveryResponse,
  SubmitDiscoveryInput,
  Outcome,
  CreateOutcomeInput,
  UserProfileConnection,
  OutcomeConnection,
  AdminQueueItem,
  AdminQueueItemConnection,
  UpdateAdminQueueItemInput,
  QueueStatus,
  Event,
  EventRSVP,
  RSVPStatus,
  AdherenceEntry,
  RecordAdherenceInput,
} from './generated.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

type Client = ReturnType<typeof appsyncClient>;

function client(override?: ClientOptions): Client {
  return override ? appsyncClient(override) : defaultClient as unknown as Client;
}

// ─── AppConfig ────────────────────────────────────────────────────────────────

export async function getAppConfig(key: string, opts?: ClientOptions) {
  return client(opts)<{ getAppConfig: import('./generated.js').AppConfig | null }>({
    query: `
      query GetAppConfig($key: ID!) {
        getAppConfig(key: $key) { key valueJson updatedAt }
      }
    `,
    variables: { key },
  });
}

// ─── Tiers ────────────────────────────────────────────────────────────────────

export async function listTiers(opts?: ClientOptions) {
  return client(opts)<{ listTiers: import('./generated.js').Tier[] }>({
    query: `
      query ListTiers {
        listTiers {
          id name tagline monthlyUSD annualUSD onboardingFeeUSD oneTimePriceUSD
          kind includedProductSlugs features description idealFor updatedAt
        }
      }
    `,
  });
}

// ─── Program ──────────────────────────────────────────────────────────────────

export async function getProgram(id: string, opts?: ClientOptions) {
  return client(opts)<{ getProgram: import('./generated.js').Program | null }>({
    query: `
      query GetProgram($id: ID!) {
        getProgram(id: $id) {
          id name description updatedAt
          pillars { month pillar title summary objectives }
        }
      }
    `,
    variables: { id },
  });
}

// ─── Weekly content ───────────────────────────────────────────────────────────

export async function listWeeklyContent(
  programId: string,
  month?: import('./generated.js').ProgramMonth,
  opts?: ClientOptions,
) {
  return client(opts)<{ listWeeklyContent: import('./generated.js').WeeklyContent[] }>({
    query: `
      query ListWeeklyContent($programId: ID!, $month: ProgramMonth) {
        listWeeklyContent(programId: $programId, month: $month) {
          id programId month week pillar title bodyMarkdown updatedAt
          resources { name url }
        }
      }
    `,
    variables: { programId, month },
  });
}

// ─── UserProfile ──────────────────────────────────────────────────────────────

const PROFILE_FIELDS = `
  id primaryEmail secondaryEmail firstName lastName displayName
  dob phone tier currentMonth currentPillar createdAt updatedAt
  workbookJson workbookUpdatedAt
  hasActiveSubscription stripeCustomerId
  auditTop3 auditCompletedAt intakeAnswers
  eatingWindowStart eatingWindowEnd weeklyZoomAttestedAt weeklyZoomAttestedEventId
  bonusTargetsEnabled glpStatus weekUnlocked sex
  address { line1 line2 city region postalCode country }
  prefs { marketingOptIn smsOptIn timezone units }
`;

export async function getMyProfile(opts?: ClientOptions) {
  return client(opts)<{ getMyProfile: import('./generated.js').UserProfile }>({
    query: `query GetMyProfile { getMyProfile { ${PROFILE_FIELDS} } }`,
  });
}

/**
 * Employer tag + program track for the At Work lane. Kept OUT of PROFILE_FIELDS
 * on purpose: if the AppSync schema lacks `orgCode` this query fails alone and
 * the card just does not render — profile loading is never affected.
 */
export async function getMyOrgCode(opts?: ClientOptions) {
  return client(opts)<{ getMyProfile: { orgCode?: string | null; programTrack?: string | null; familyTag?: string | null; familyKind?: string | null } }>({
    query: `query GetMyOrgCode { getMyProfile { orgCode programTrack familyTag familyKind } }`,
  });
}

/** At Work program clock start. Separate fail-alone query so a schema without it never hurts profile or track loading. */
export async function getMyWorkStart(opts?: ClientOptions) {
  return client(opts)<{ getMyProfile: { workStartedAt?: string | null } }>({
    query: `query GetMyWorkStart { getMyProfile { workStartedAt } }`,
  });
}

export async function upsertMyProfile(
  input: import('./generated.js').UpsertMyProfileInput,
  opts?: ClientOptions,
) {
  return client(opts)<{ upsertMyProfile: import('./generated.js').UserProfile }>({
    query: `
      mutation UpsertMyProfile($input: UpsertMyProfileInput!) {
        upsertMyProfile(input: $input) { ${PROFILE_FIELDS} }
      }
    `,
    variables: { input },
  });
}

export async function updateSecondaryEmail(
  secondaryEmail: string | null,
  opts?: ClientOptions,
) {
  return client(opts)<{ updateSecondaryEmail: import('./generated.js').UserProfile }>({
    query: `
      mutation UpdateSecondaryEmail($secondaryEmail: AWSEmail) {
        updateSecondaryEmail(secondaryEmail: $secondaryEmail) { ${PROFILE_FIELDS} }
      }
    `,
    variables: { secondaryEmail },
  });
}

// ─── Discovery ────────────────────────────────────────────────────────────────

export async function submitDiscovery(
  input: import('./generated.js').SubmitDiscoveryInput,
  opts?: ClientOptions,
) {
  return client(opts)<{ submitDiscovery: import('./generated.js').DiscoveryResponse }>({
    query: `
      mutation SubmitDiscovery($input: SubmitDiscoveryInput!) {
        submitDiscovery(input: $input) {
          id owner submittedAt createdAt updatedAt
          answers { questionId valueJson }
          result {
            recommendedTier tierRationale triggeredProductSlugs triggeredLabSlugs summary
            topPriorities { domain severity }
            clinicianFlags { questionId reason }
          }
        }
      }
    `,
    variables: { input },
  });
}

// ─── Outcomes ─────────────────────────────────────────────────────────────────

const OUTCOME_FIELDS = `
  id owner weekISO month week freeText submittedAt createdAt updatedAt
  scores { domain score }
`;

export async function createOutcome(
  input: import('./generated.js').CreateOutcomeInput,
  opts?: ClientOptions,
) {
  return client(opts)<{ createOutcome: import('./generated.js').Outcome }>({
    query: `
      mutation CreateOutcome($input: CreateOutcomeInput!) {
        createOutcome(input: $input) { ${OUTCOME_FIELDS} }
      }
    `,
    variables: { input },
  });
}

export async function listMyOutcomes(
  limit?: number,
  nextToken?: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ listMyOutcomes: import('./generated.js').OutcomeConnection }>({
    query: `
      query ListMyOutcomes($limit: Int, $nextToken: String) {
        listMyOutcomes(limit: $limit, nextToken: $nextToken) {
          nextToken
          items { ${OUTCOME_FIELDS} }
        }
      }
    `,
    variables: { limit, nextToken },
  });
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export async function adminListUsers(
  limit?: number,
  nextToken?: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ adminListUsers: import('./generated.js').UserProfileConnection }>({
    query: `
      query AdminListUsers($limit: Int, $nextToken: String) {
        adminListUsers(limit: $limit, nextToken: $nextToken) {
          nextToken
          items { ${PROFILE_FIELDS} }
        }
      }
    `,
    variables: { limit, nextToken },
  });
}

export async function adminGetProfile(userId: string, opts?: ClientOptions) {
  return client(opts)<{ adminGetProfile: import('./generated.js').UserProfile | null }>({
    query: `
      query AdminGetProfile($userId: ID!) {
        adminGetProfile(userId: $userId) { ${PROFILE_FIELDS} }
      }
    `,
    variables: { userId },
  });
}

// ─── Admin Queue ──────────────────────────────────────────────────────────────

const QUEUE_FIELDS = `
  id kind patientId patientLabel summary draftedAction createdAt urgency status updatedAt
`;

export async function adminListQueue(
  limit?: number,
  nextToken?: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ adminListQueue: import('./generated.js').AdminQueueItemConnection }>({
    query: `
      query AdminListQueue($limit: Int, $nextToken: String) {
        adminListQueue(limit: $limit, nextToken: $nextToken) {
          nextToken
          items { ${QUEUE_FIELDS} }
        }
      }
    `,
    variables: { limit, nextToken },
  });
}

export async function updateAdminQueueItem(
  input: import('./generated.js').UpdateAdminQueueItemInput,
  opts?: ClientOptions,
) {
  return client(opts)<{ updateAdminQueueItem: import('./generated.js').AdminQueueItem }>({
    query: `
      mutation UpdateAdminQueueItem($input: UpdateAdminQueueItemInput!) {
        updateAdminQueueItem(input: $input) { ${QUEUE_FIELDS} }
      }
    `,
    variables: { input },
  });
}

// ─── Proteges ─────────────────────────────────────────────────────────────────

export interface Protege {
  contactId: string;
  email: string;
  firstName: string | null;
  phone: string | null;
  createdAt: string;
  daysAsProtege: number;
  /** At Work group label; null for the consumer cohort. */
  workGroup?: string | null;
}

export interface ProtegesPage {
  items: Protege[];
  nextToken?: string | null;
}

export async function listProteges(
  limit?: number,
  nextToken?: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ listProteges: ProtegesPage }>({
    query: `
      query ListProteges($limit: Int, $nextToken: String) {
        listProteges(limit: $limit, nextToken: $nextToken) {
          nextToken
          items { contactId email firstName phone createdAt daysAsProtege workGroup }
        }
      }
    `,
    variables: { limit, nextToken },
  });
}

export async function adminListOutcomes(
  userId?: string,
  limit?: number,
  nextToken?: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ adminListOutcomes: import('./generated.js').OutcomeConnection }>({
    query: `
      query AdminListOutcomes($userId: ID, $limit: Int, $nextToken: String) {
        adminListOutcomes(userId: $userId, limit: $limit, nextToken: $nextToken) {
          nextToken
          items { ${OUTCOME_FIELDS} }
        }
      }
    `,
    variables: { userId, limit, nextToken },
  });
}

// ─── Events ───────────────────────────────────────────────────────────────────

export async function upcomingEvents(limit?: number, opts?: ClientOptions) {
  return client(opts)<{ upcomingEvents: import('./generated.js').Event[] }>({
    query: `
      query UpcomingEvents($limit: Int) {
        upcomingEvents(limit: $limit) {
          eventId type title startsAt durationMin joinUrl status
        }
      }
    `,
    variables: { limit },
  });
}

export interface AdminEvent {
  eventId: string;
  type: string;
  title: string;
  startsAt: string;
  durationMin: number;
  joinUrl: string;
  status: string;
  recordingUrl?: string | null;
}

export async function listEventsAdmin(limit?: number, opts?: ClientOptions) {
  return client(opts)<{ listEventsAdmin: AdminEvent[] }>({
    query: `
      query ListEventsAdmin($limit: Int) {
        listEventsAdmin(limit: $limit) {
          eventId type title startsAt durationMin joinUrl status recordingUrl
        }
      }
    `,
    variables: { limit },
  });
}

export async function updateEventRecordingUrl(
  args: { eventId: string; recordingUrl: string },
  opts?: ClientOptions,
) {
  return client(opts)<{ updateEventRecordingUrl: AdminEvent | null }>({
    query: `
      mutation UpdateEventRecordingUrl($eventId: ID!, $recordingUrl: String!) {
        updateEventRecordingUrl(eventId: $eventId, recordingUrl: $recordingUrl) {
          eventId type title startsAt durationMin joinUrl status recordingUrl
        }
      }
    `,
    variables: args,
  });
}

// ─── EMR — PatientRecord / Encounter ─────────────────────────────────────────

/** Parse an AWSJSON scalar that AppSync returns as a JSON string (or leave objects untouched). */
function parseAwsJson(value: unknown): unknown {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
}

export interface EncounterAdmin {
  encounterId: string;
  category: string;
  state: string;
  visitType: string;
  /** Treatment lane chosen by the coordinator when consent forms were sent. */
  lane?: string | null;
  laneLabel?: string | null;
  priceCents?: number | null;
  /** Stamped by sendToProviderAdmin when the packet is emailed to the provider. */
  providerSentTo?: string | null;
  providerSentAt?: string | null;
  packetKey?: string | null;
  /** Amount paid (cents), when recorded on the encounter. Used for the refund confirm text. */
  amountCents?: number | null;
  /** Push Patch decline flow: 'pending' | 'processing' | 'refunded'. */
  refundStatus?: string | null;
  /** YYYY-MM-DD: the date the patient was promised their refund by. */
  refundDueBy?: string | null;
  refundedAt?: string | null;
  /** Push Patch: when the order email went out to the pharmacy (or the TJ-only action-needed email). */
  genesisOrderSentAt?: string | null;
  /** Push Patch: when the Approve/Decline decision was recorded. */
  decidedAt?: string | null;
  /** Push Patch: 'physician-link' or 'admin:<username>'. */
  decidedBy?: string | null;
  /** Push Patch: placed at the $2 test price. */
  testOrder?: boolean | null;
  /** GLP-1 product (glp1-sema | glp1-tirzep | glp1-reta); from the encounter's sku. */
  skuId?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A generated coordinator pre-call brief for one encounter. `json` is a Brief (see patientBrief.ts). */
export interface BriefAdmin {
  encounterId: string;
  json: string;
  createdAt: string;
}

/** A drafted/sent plan-of-action for one encounter. `json` is a Plan (see patientBrief.ts). */
export interface PlanAdmin {
  encounterId: string;
  state: string;
  json: string;
  createdAt: string;
  sentAt?: string | null;
}

export interface PatientRecordAdmin {
  contactId: string;
  demographics: unknown;
  history?: unknown;
  screeningAnswers?: unknown;
  consents?: unknown;
  cardOnFile?: unknown;
  encounters?: EncounterAdmin[];
  briefs?: BriefAdmin[];
  plans?: PlanAdmin[];
  audit?: unknown[];
  createdAt: string;
  updatedAt: string;
}

/** Parse all AWSJSON blob fields on a raw PatientRecordAdmin response. */
function parsePatientRecord(raw: PatientRecordAdmin): PatientRecordAdmin {
  return {
    ...raw,
    demographics: parseAwsJson(raw.demographics),
    history: parseAwsJson(raw.history),
    screeningAnswers: parseAwsJson(raw.screeningAnswers),
    consents: parseAwsJson(raw.consents),
    cardOnFile: parseAwsJson(raw.cardOnFile),
    briefs: Array.isArray(raw.briefs) ? raw.briefs : [],
    plans: Array.isArray(raw.plans) ? raw.plans : [],
    audit: Array.isArray(raw.audit)
      ? raw.audit.map((e: any) => ({ ...e, detail: parseAwsJson(e?.detail) }))
      : raw.audit,
  };
}

const ENCOUNTER_FIELDS = `encounterId category state visitType lane laneLabel priceCents providerSentTo providerSentAt packetKey amountCents refundStatus refundDueBy refundedAt genesisOrderSentAt decidedAt decidedBy testOrder skuId createdAt updatedAt`;
const BRIEF_FIELDS = `encounterId json createdAt`;
const PLAN_FIELDS = `encounterId state json createdAt sentAt`;

const PATIENT_RECORD_FIELDS = `
  contactId demographics history screeningAnswers consents cardOnFile
  encounters { ${ENCOUNTER_FIELDS} }
  briefs { ${BRIEF_FIELDS} }
  plans { ${PLAN_FIELDS} }
  audit { at action detail actor }
  createdAt updatedAt
`;

export async function listPatientRecordsAdmin(
  limit?: number,
  opts?: ClientOptions,
): Promise<{ listPatientRecordsAdmin: PatientRecordAdmin[] }> {
  const raw = await client(opts)<{ listPatientRecordsAdmin: PatientRecordAdmin[] }>({
    query: `
      query ListPatientRecordsAdmin($limit: Int) {
        listPatientRecordsAdmin(limit: $limit) { ${PATIENT_RECORD_FIELDS} }
      }
    `,
    variables: { limit },
  });
  return { listPatientRecordsAdmin: raw.listPatientRecordsAdmin.map(parsePatientRecord) };
}

const MAX_ADMIN_PAGES = 20;

/**
 * Every patient record, paged. The server scan applies its page limit BEFORE the
 * sk='record' filter, so a single page can omit records; loop on nextToken until
 * it is null (capped at MAX_ADMIN_PAGES as a runaway guard).
 */
export async function listPatientRecordsAdminAll(opts?: ClientOptions): Promise<PatientRecordAdmin[]> {
  const out: PatientRecordAdmin[] = [];
  let nextToken: string | null = null;
  for (let i = 0; i < MAX_ADMIN_PAGES; i++) {
    const raw: { listPatientRecordsAdminPage: { items: PatientRecordAdmin[]; nextToken: string | null } } =
      await client(opts)({
        query: `
          query ListPatientRecordsAdminPage($nextToken: String) {
            listPatientRecordsAdminPage(nextToken: $nextToken) {
              items { ${PATIENT_RECORD_FIELDS} }
              nextToken
            }
          }
        `,
        variables: { nextToken },
      });
    const page = raw.listPatientRecordsAdminPage;
    out.push(...(page.items ?? []).map(parsePatientRecord));
    nextToken = page.nextToken ?? null;
    if (!nextToken) break;
  }
  return out;
}

export async function getPatientRecordAdmin(
  contactId: string,
  opts?: ClientOptions,
): Promise<{ getPatientRecordAdmin: PatientRecordAdmin | null }> {
  const raw = await client(opts)<{ getPatientRecordAdmin: PatientRecordAdmin | null }>({
    query: `
      query GetPatientRecordAdmin($contactId: ID!) {
        getPatientRecordAdmin(contactId: $contactId) { ${PATIENT_RECORD_FIELDS} }
      }
    `,
    variables: { contactId },
  });
  return {
    getPatientRecordAdmin: raw.getPatientRecordAdmin
      ? parsePatientRecord(raw.getPatientRecordAdmin)
      : null,
  };
}

export async function updateEncounterStateAdmin(
  input: { contactId: string; encounterId: string; toState: string },
  opts?: ClientOptions,
): Promise<{ updateEncounterStateAdmin: EncounterAdmin | null }> {
  return client(opts)<{ updateEncounterStateAdmin: EncounterAdmin | null }>({
    query: `
      mutation UpdateEncounterStateAdmin($contactId: ID!, $encounterId: ID!, $toState: String!) {
        updateEncounterStateAdmin(contactId: $contactId, encounterId: $encounterId, toState: $toState) { ${ENCOUNTER_FIELDS} }
      }
    `,
    variables: { contactId: input.contactId, encounterId: input.encounterId, toState: input.toState },
  });
}

// ─── ChargeEncounterAdmin ─────────────────────────────────────────────────────

export type ChargeResultAdmin = {
  ok: boolean;
  kind?: string;
  id?: string;
  status?: string;
  amountCents?: number;
  error?: string;
  code?: string;
};

export async function chargeEncounterAdmin(
  input: { contactId: string; encounterId: string; amountCents: number; billingType: string; interval?: string; label?: string },
  opts?: ClientOptions,
): Promise<{ chargeEncounterAdmin: ChargeResultAdmin }> {
  return client(opts)<{ chargeEncounterAdmin: ChargeResultAdmin }>({
    query: `
      mutation ChargeEncounterAdmin($contactId: ID!, $encounterId: ID!, $amountCents: Int!, $billingType: String!, $interval: String, $label: String) {
        chargeEncounterAdmin(contactId: $contactId, encounterId: $encounterId, amountCents: $amountCents, billingType: $billingType, interval: $interval, label: $label) {
          ok kind id status amountCents error code
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
      amountCents: input.amountCents,
      billingType: input.billingType,
      interval: input.interval,
      label: input.label,
    },
  });
}

// ─── RefundEncounterAdmin ─────────────────────────────────────────────────────

export type EncounterRefundResult = {
  ok: boolean;
  refundId?: string;
  amountCents?: number;
  emailSent?: boolean;
  error?: string;
  code?: string;
};

export async function refundEncounterAdmin(
  input: { contactId: string; encounterId: string },
  opts?: ClientOptions,
): Promise<{ refundEncounterAdmin: EncounterRefundResult }> {
  return client(opts)<{ refundEncounterAdmin: EncounterRefundResult }>({
    query: `
      mutation RefundEncounterAdmin($contactId: ID!, $encounterId: ID!) {
        refundEncounterAdmin(contactId: $contactId, encounterId: $encounterId) {
          ok refundId amountCents emailSent error code
        }
      }
    `,
    variables: { contactId: input.contactId, encounterId: input.encounterId },
  });
}

// ─── DecidePushPatchAdmin ─────────────────────────────────────────────────────

export type PushPatchDecisionResult = {
  ok: boolean;
  state?: string | null;
  /** false = the decision is recorded but a patient/pharmacy email failed to send. */
  mailOk?: boolean | null;
  code?: string | null;
  error?: string | null;
};

export async function decidePushPatchAdmin(
  input: { contactId: string; encounterId: string; action: 'approve' | 'decline'; providerId?: string; refills?: number; dose?: string },
  opts?: ClientOptions,
): Promise<{ decidePushPatchAdmin: PushPatchDecisionResult }> {
  return client(opts)<{ decidePushPatchAdmin: PushPatchDecisionResult }>({
    query: `
      mutation DecidePushPatchAdmin($contactId: ID!, $encounterId: ID!, $action: String!, $providerId: ID, $refills: Int, $dose: String) {
        decidePushPatchAdmin(contactId: $contactId, encounterId: $encounterId, action: $action, providerId: $providerId, refills: $refills, dose: $dose) {
          ok state mailOk code error
        }
      }
    `,
    variables: {
      contactId: input.contactId, encounterId: input.encounterId, action: input.action,
      ...(input.providerId ? { providerId: input.providerId } : {}),
      ...(typeof input.refills === 'number' ? { refills: input.refills } : {}),
      ...(input.dose ? { dose: input.dose } : {}),
    },
  });
}

// ─── PushPatchProviders ───────────────────────────────────────────────────────

export type PushPatchProvider = {
  id: string;
  name: string;
  credentials: string;
  default: boolean;
};

export async function listPushPatchProviders(
  opts?: ClientOptions,
): Promise<{ pushPatchProviders: PushPatchProvider[] }> {
  return client(opts)<{ pushPatchProviders: PushPatchProvider[] }>({
    query: `
      query PushPatchProviders {
        pushPatchProviders { id name credentials default }
      }
    `,
  });
}

// ─── Talk drawing (admin) ─────────────────────────────────────────────────────
export interface DrawingEvent { tag: string; entrantCount: number; lastEntryAt?: string | null }
export interface DrawingEntrant { contactId: string; display: string }

export async function listDrawingEvents(opts?: ClientOptions) {
  return client(opts)<{ drawingEvents: DrawingEvent[] }>({
    query: `
      query DrawingEvents {
        drawingEvents { tag entrantCount lastEntryAt }
      }
    `,
  });
}

export async function listDrawingEntrants(tag: string, opts?: ClientOptions) {
  return client(opts)<{ drawingEntrants: DrawingEntrant[] }>({
    query: `
      query DrawingEntrants($tag: String!) {
        drawingEntrants(tag: $tag) { contactId display }
      }
    `,
    variables: { tag },
  });
}

// ─── ExportClinicalPacketAdmin ────────────────────────────────────────────────

export type PacketResultAdmin = {
  ok: boolean;
  summaryUrl?: string;
  error?: string;
};

export async function exportClinicalPacketAdmin(
  input: { contactId: string; encounterId: string },
  opts?: ClientOptions,
): Promise<{ exportClinicalPacketAdmin: PacketResultAdmin }> {
  return client(opts)<{ exportClinicalPacketAdmin: PacketResultAdmin }>({
    query: `
      mutation ExportClinicalPacketAdmin($contactId: ID!, $encounterId: ID!) {
        exportClinicalPacketAdmin(contactId: $contactId, encounterId: $encounterId) {
          ok summaryUrl error
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
    },
  });
}

// ─── SendConsentRequestAdmin ───────────────────────────────────────────────────

export type ConsentRequestResultAdmin = {
  ok: boolean;
  url?: string;
  sentTo?: string;
  lane?: string;
  laneLabel?: string;
  priceCents?: number;
  error?: string;
  alreadySigned?: boolean;
  cardOnly?: boolean;
};

export async function sendConsentRequestAdmin(
  input: { contactId: string; encounterId: string; lane?: string; priceCents?: number },
  opts?: ClientOptions,
): Promise<{ sendConsentRequestAdmin: ConsentRequestResultAdmin }> {
  return client(opts)<{ sendConsentRequestAdmin: ConsentRequestResultAdmin }>({
    query: `
      mutation SendConsentRequestAdmin($contactId: ID!, $encounterId: ID!, $lane: String, $priceCents: Int) {
        sendConsentRequestAdmin(contactId: $contactId, encounterId: $encounterId, lane: $lane, priceCents: $priceCents) {
          ok url sentTo lane laneLabel priceCents error alreadySigned cardOnly
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
      lane: input.lane ?? null,
      priceCents: input.priceCents ?? null,
    },
  });
}

// ─── SendToProviderAdmin ──────────────────────────────────────────────────────

export type ProviderHandoffResultAdmin = {
  ok: boolean;
  sentTo?: string;
  packetUrl?: string;
  error?: string;
};

export async function sendToProviderAdmin(
  input: { contactId: string; encounterId: string },
  opts?: ClientOptions,
): Promise<{ sendToProviderAdmin: ProviderHandoffResultAdmin }> {
  return client(opts)<{ sendToProviderAdmin: ProviderHandoffResultAdmin }>({
    query: `
      mutation SendToProviderAdmin($contactId: ID!, $encounterId: ID!) {
        sendToProviderAdmin(contactId: $contactId, encounterId: $encounterId) {
          ok sentTo packetUrl error
        }
      }
    `,
    variables: { contactId: input.contactId, encounterId: input.encounterId },
  });
}

// ─── Coordinator briefs + plans of action ─────────────────────────────────────

export async function generateCoordinatorBriefAdmin(
  input: { contactId: string; encounterId: string },
  opts?: ClientOptions,
): Promise<{ generateCoordinatorBriefAdmin: BriefAdmin }> {
  return client(opts)<{ generateCoordinatorBriefAdmin: BriefAdmin }>({
    query: `
      mutation GenerateCoordinatorBriefAdmin($contactId: ID!, $encounterId: ID!) {
        generateCoordinatorBriefAdmin(contactId: $contactId, encounterId: $encounterId) {
          ${BRIEF_FIELDS}
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
    },
  });
}

export async function draftPlanOfActionAdmin(
  input: { contactId: string; encounterId: string; coordinatorNotes: string },
  opts?: ClientOptions,
): Promise<{ draftPlanOfActionAdmin: PlanAdmin }> {
  return client(opts)<{ draftPlanOfActionAdmin: PlanAdmin }>({
    query: `
      mutation DraftPlanOfActionAdmin($contactId: ID!, $encounterId: ID!, $coordinatorNotes: String!) {
        draftPlanOfActionAdmin(contactId: $contactId, encounterId: $encounterId, coordinatorNotes: $coordinatorNotes) {
          ${PLAN_FIELDS}
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
      coordinatorNotes: input.coordinatorNotes,
    },
  });
}

export async function sendPlanOfActionAdmin(
  input: { contactId: string; encounterId: string; planJson: string },
  opts?: ClientOptions,
): Promise<{ sendPlanOfActionAdmin: PlanAdmin }> {
  return client(opts)<{ sendPlanOfActionAdmin: PlanAdmin }>({
    query: `
      mutation SendPlanOfActionAdmin($contactId: ID!, $encounterId: ID!, $planJson: AWSJSON!) {
        sendPlanOfActionAdmin(contactId: $contactId, encounterId: $encounterId, planJson: $planJson) {
          ${PLAN_FIELDS}
        }
      }
    `,
    variables: {
      contactId: input.contactId,
      encounterId: input.encounterId,
      planJson: input.planJson,
    },
  });
}

// ─── Adherence ────────────────────────────────────────────────────────────────

const ADHERENCE_FIELDS = `userId dateActionId completedAt value notes`;

export async function recordAdherence(
  input: import('./generated.js').RecordAdherenceInput,
  opts?: ClientOptions,
) {
  return client(opts)<{ recordAdherence: import('./generated.js').AdherenceEntry | null }>({
    query: `
      mutation RecordAdherence($input: RecordAdherenceInput!) {
        recordAdherence(input: $input) { ${ADHERENCE_FIELDS} }
      }
    `,
    variables: { input },
  });
}

export async function listMyAdherence(
  dateFrom: string,
  dateTo: string,
  opts?: ClientOptions,
) {
  return client(opts)<{ listMyAdherence: import('./generated.js').AdherenceEntry[] }>({
    query: `
      query ListMyAdherence($dateFrom: AWSDate!, $dateTo: AWSDate!) {
        listMyAdherence(dateFrom: $dateFrom, dateTo: $dateTo) { ${ADHERENCE_FIELDS} }
      }
    `,
    variables: { dateFrom, dateTo },
  });
}

export async function rsvpEvent(
  eventId: string,
  status: import('./generated.js').RSVPStatus,
  opts?: ClientOptions,
) {
  return client(opts)<{ rsvpEvent: import('./generated.js').EventRSVP }>({
    query: `
      mutation RsvpEvent($eventId: ID!, $status: RSVPStatus!) {
        rsvpEvent(eventId: $eventId, status: $status) {
          eventId contactId rsvpedAt status
        }
      }
    `,
    variables: { eventId, status },
  });
}

// ─── My4MLife at Work (employee app additions) ───────────────────────────────
// All new client calls live here (P9/P10). Each feature card fetches its own data.

export async function listMyAssessments(limit?: number, opts?: ClientOptions) {
  return client(opts)<{ listMyAssessments: import('./generated.js').AssessmentRecord[] }>({
    query: `
      query ListMyAssessments($limit: Int) {
        listMyAssessments(limit: $limit) { userId takenAt score band top3 factorScores source }
      }
    `,
    variables: { limit },
  });
}

export async function listMyWorkPoints(limit?: number, opts?: ClientOptions) {
  return client(opts)<{ listMyWorkPoints: import('./generated.js').WorkPointEvent[] }>({
    query: `
      query ListMyWorkPoints($limit: Int) {
        listMyWorkPoints(limit: $limit) { userId eventKey kind points earnedAt orgCode }
      }
    `,
    variables: { limit },
  });
}

export async function listMyWorkRewards(opts?: ClientOptions) {
  return client(opts)<{ listMyWorkRewards: import('./generated.js').WorkRewardMine[] }>({
    query: `
      query ListMyWorkRewards {
        listMyWorkRewards { rewardId milestoneKey rewardLabel status earnedAt fulfilledAt }
      }
    `,
  });
}

export async function getMyWorkRewardPlan(opts?: ClientOptions) {
  return client(opts)<{ getMyWorkRewardPlan: import('./generated.js').WorkRewardPlan | null }>({
    query: `
      query GetMyWorkRewardPlan {
        getMyWorkRewardPlan { active perMemberCap startsAt endsAt milestones { key kind threshold rewardLabel } }
      }
    `,
  });
}

const WORK_REWARD_ADMIN_FIELDS = `rewardId userId orgCode milestoneKey rewardLabel status earnedAt deliverTo firstName fulfilledAt fulfilledBy note`;

export async function listWorkRewardQueue(
  args: { status?: string; limit?: number; nextToken?: string } = {},
  opts?: ClientOptions,
) {
  return client(opts)<{ listWorkRewardQueue: import('./generated.js').WorkRewardAdminConnection }>({
    query: `
      query ListWorkRewardQueue($status: String, $limit: Int, $nextToken: String) {
        listWorkRewardQueue(status: $status, limit: $limit, nextToken: $nextToken) {
          items { ${WORK_REWARD_ADMIN_FIELDS} }
          nextToken
        }
      }
    `,
    variables: args,
  });
}

export async function fulfillWorkReward(rewardId: string, note?: string, opts?: ClientOptions) {
  return client(opts)<{ fulfillWorkReward: import('./generated.js').WorkRewardAdmin | null }>({
    query: `
      mutation FulfillWorkReward($rewardId: ID!, $note: String) {
        fulfillWorkReward(rewardId: $rewardId, note: $note) { ${WORK_REWARD_ADMIN_FIELDS} }
      }
    `,
    variables: { rewardId, note },
  });
}

/** Text-reminder prefs. Fetched alone (not in PROFILE_FIELDS) so a schema gap never breaks profile loading. */
export async function getMySmsPrefs(opts?: ClientOptions) {
  return client(opts)<{ getMyProfile: { phone?: string | null; prefs?: { smsOptIn?: boolean | null; smsOptInAt?: string | null; smsReminderHour?: number | null; smsConsentVersion?: string | null; timezone?: string | null } | null } }>({
    query: `query GetMySmsPrefs { getMyProfile { phone prefs { smsOptIn smsOptInAt smsReminderHour smsConsentVersion timezone } } }`,
  });
}

/** Challenge-board name prefs. Fetched alone (not in PROFILE_FIELDS) so a schema gap never breaks profile loading. */
export async function getMyBoardPrefs(opts?: ClientOptions) {
  return client(opts)<{ getMyProfile: { firstName?: string | null; familyTag?: string | null; prefs?: { showOnBoard?: boolean | null; boardName?: string | null } | null } }>({
    query: `query GetMyBoardPrefs { getMyProfile { firstName familyTag prefs { showOnBoard boardName } } }`,
  });
}
