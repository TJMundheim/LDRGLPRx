export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  AWSDate: { input: string; output: string; }
  AWSDateTime: { input: string; output: string; }
  AWSEmail: { input: string; output: string; }
  AWSIPAddress: { input: string; output: string; }
  AWSJSON: { input: string; output: string; }
  AWSPhone: { input: string; output: string; }
  AWSTime: { input: string; output: string; }
  AWSTimestamp: { input: number; output: number; }
  AWSURL: { input: string; output: string; }
};

export type Address = {
  __typename?: 'Address';
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  line1?: Maybe<Scalars['String']['output']>;
  line2?: Maybe<Scalars['String']['output']>;
  postalCode?: Maybe<Scalars['String']['output']>;
  region?: Maybe<Scalars['String']['output']>;
};

export type AddressInput = {
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  line1?: InputMaybe<Scalars['String']['input']>;
  line2?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  region?: InputMaybe<Scalars['String']['input']>;
};

export type AdherenceEntry = {
  __typename?: 'AdherenceEntry';
  completedAt: Scalars['AWSDateTime']['output'];
  dateActionId: Scalars['String']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  userId: Scalars['ID']['output'];
  value?: Maybe<Scalars['Float']['output']>;
};

export type AdminQueueItem = {
  __typename?: 'AdminQueueItem';
  createdAt: Scalars['AWSDateTime']['output'];
  draftedAction?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  kind: QueueItemKind;
  patientId: Scalars['ID']['output'];
  patientLabel: Scalars['String']['output'];
  status: QueueStatus;
  summary: Scalars['String']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  urgency: QueueUrgency;
};

export type AdminQueueItemConnection = {
  __typename?: 'AdminQueueItemConnection';
  items: Array<AdminQueueItem>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type AppConfig = {
  __typename?: 'AppConfig';
  key: Scalars['ID']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  valueJson: Scalars['AWSJSON']['output'];
};

export type AssessmentRecord = {
  __typename?: 'AssessmentRecord';
  band?: Maybe<Scalars['String']['output']>;
  factorScores?: Maybe<Scalars['AWSJSON']['output']>;
  score?: Maybe<Scalars['Float']['output']>;
  source?: Maybe<Scalars['String']['output']>;
  takenAt: Scalars['AWSDateTime']['output'];
  top3?: Maybe<Scalars['AWSJSON']['output']>;
  userId: Scalars['ID']['output'];
};

export type AuditEntryAdmin = {
  __typename?: 'AuditEntryAdmin';
  action: Scalars['String']['output'];
  actor?: Maybe<Scalars['String']['output']>;
  at: Scalars['AWSDateTime']['output'];
  detail?: Maybe<Scalars['AWSJSON']['output']>;
};

export type BriefAdmin = {
  __typename?: 'BriefAdmin';
  createdAt?: Maybe<Scalars['AWSDateTime']['output']>;
  encounterId: Scalars['ID']['output'];
  json?: Maybe<Scalars['AWSJSON']['output']>;
};

export type ChargeResultAdmin = {
  __typename?: 'ChargeResultAdmin';
  amountCents?: Maybe<Scalars['Int']['output']>;
  code?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  kind?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
  status?: Maybe<Scalars['String']['output']>;
};

export type ConsentRequestResultAdmin = {
  __typename?: 'ConsentRequestResultAdmin';
  alreadySigned?: Maybe<Scalars['Boolean']['output']>;
  cardOnly?: Maybe<Scalars['Boolean']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  lane?: Maybe<Scalars['String']['output']>;
  laneLabel?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
  priceCents?: Maybe<Scalars['Int']['output']>;
  sentTo?: Maybe<Scalars['String']['output']>;
  url?: Maybe<Scalars['String']['output']>;
};

export type CreateOutcomeInput = {
  freeText?: InputMaybe<Scalars['String']['input']>;
  month: ProgramMonth;
  scores: Array<OutcomeScoreInput>;
  week: Scalars['Int']['input'];
  weekISO: Scalars['String']['input'];
};

export type DiscoveryAnswer = {
  __typename?: 'DiscoveryAnswer';
  questionId: Scalars['String']['output'];
  valueJson: Scalars['AWSJSON']['output'];
};

export type DiscoveryAnswerInput = {
  questionId: Scalars['String']['input'];
  valueJson: Scalars['AWSJSON']['input'];
};

export type DiscoveryFlag = {
  __typename?: 'DiscoveryFlag';
  questionId: Scalars['String']['output'];
  reason: Scalars['String']['output'];
};

export type DiscoveryPriority = {
  __typename?: 'DiscoveryPriority';
  domain: Scalars['String']['output'];
  severity: Scalars['Float']['output'];
};

export type DiscoveryResponse = {
  __typename?: 'DiscoveryResponse';
  answers: Array<DiscoveryAnswer>;
  createdAt: Scalars['AWSDateTime']['output'];
  id: Scalars['ID']['output'];
  owner: Scalars['ID']['output'];
  result?: Maybe<DiscoveryResult>;
  submittedAt: Scalars['AWSDateTime']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type DiscoveryResult = {
  __typename?: 'DiscoveryResult';
  clinicianFlags: Array<DiscoveryFlag>;
  recommendedTier: TierId;
  summary: Scalars['String']['output'];
  tierRationale: Scalars['String']['output'];
  topPriorities: Array<DiscoveryPriority>;
  triggeredLabSlugs: Array<Scalars['String']['output']>;
  triggeredProductSlugs: Array<Scalars['String']['output']>;
};

export type DrawingEntrant = {
  __typename?: 'DrawingEntrant';
  contactId: Scalars['ID']['output'];
  display: Scalars['String']['output'];
};

export type DrawingEvent = {
  __typename?: 'DrawingEvent';
  entrantCount: Scalars['Int']['output'];
  lastEntryAt?: Maybe<Scalars['AWSDateTime']['output']>;
  tag: Scalars['String']['output'];
};

export type EncounterAdmin = {
  __typename?: 'EncounterAdmin';
  amountCents?: Maybe<Scalars['Int']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  createdAt?: Maybe<Scalars['AWSDateTime']['output']>;
  decidedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  decidedBy?: Maybe<Scalars['String']['output']>;
  encounterId: Scalars['ID']['output'];
  genesisOrderSentAt?: Maybe<Scalars['AWSDateTime']['output']>;
  lane?: Maybe<Scalars['String']['output']>;
  laneLabel?: Maybe<Scalars['String']['output']>;
  packetKey?: Maybe<Scalars['String']['output']>;
  priceCents?: Maybe<Scalars['Int']['output']>;
  providerSentAt?: Maybe<Scalars['AWSDateTime']['output']>;
  providerSentTo?: Maybe<Scalars['String']['output']>;
  refundDueBy?: Maybe<Scalars['String']['output']>;
  refundStatus?: Maybe<Scalars['String']['output']>;
  refundedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  skuId?: Maybe<Scalars['String']['output']>;
  state: Scalars['String']['output'];
  testOrder?: Maybe<Scalars['Boolean']['output']>;
  updatedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  visitType?: Maybe<Scalars['String']['output']>;
};

export type EncounterRefundResult = {
  __typename?: 'EncounterRefundResult';
  amountCents?: Maybe<Scalars['Int']['output']>;
  code?: Maybe<Scalars['String']['output']>;
  emailSent?: Maybe<Scalars['Boolean']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
  refundId?: Maybe<Scalars['String']['output']>;
};

export type Event = {
  __typename?: 'Event';
  durationMin: Scalars['Int']['output'];
  eventId: Scalars['ID']['output'];
  joinUrl: Scalars['AWSURL']['output'];
  recordingUrl?: Maybe<Scalars['String']['output']>;
  startsAt: Scalars['AWSDateTime']['output'];
  status: Scalars['String']['output'];
  title: Scalars['String']['output'];
  type: Scalars['String']['output'];
};

export type EventRSVP = {
  __typename?: 'EventRSVP';
  contactId: Scalars['ID']['output'];
  eventId: Scalars['ID']['output'];
  rsvpedAt: Scalars['AWSDateTime']['output'];
  status: RSVPStatus;
};

export type IntakeAnswer = {
  __typename?: 'IntakeAnswer';
  questionId: Scalars['String']['output'];
  valueJson: Scalars['AWSJSON']['output'];
};

export type IntakeAnswerInput = {
  questionId: Scalars['String']['input'];
  valueJson: Scalars['AWSJSON']['input'];
};

export type IntakeForm = {
  __typename?: 'IntakeForm';
  answers: Array<IntakeAnswer>;
  createdAt: Scalars['AWSDateTime']['output'];
  id: Scalars['ID']['output'];
  owner: Scalars['ID']['output'];
  status: Scalars['String']['output'];
  submittedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  updatedAt: Scalars['AWSDateTime']['output'];
  version: Scalars['String']['output'];
};

export type MonthPillar = {
  __typename?: 'MonthPillar';
  month: ProgramMonth;
  objectives: Array<Scalars['String']['output']>;
  pillar: PillarId;
  summary?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
};

export type MonthPillarInput = {
  month: ProgramMonth;
  objectives: Array<Scalars['String']['input']>;
  pillar: PillarId;
  summary?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  chargeEncounterAdmin?: Maybe<ChargeResultAdmin>;
  createOutcome: Outcome;
  decidePushPatchAdmin?: Maybe<PushPatchDecisionResult>;
  draftPlanOfActionAdmin: PlanAdmin;
  exportClinicalPacketAdmin?: Maybe<PacketResultAdmin>;
  fulfillWorkReward?: Maybe<WorkRewardAdmin>;
  generateCoordinatorBriefAdmin: BriefAdmin;
  recordAdherence?: Maybe<AdherenceEntry>;
  refundEncounterAdmin?: Maybe<EncounterRefundResult>;
  rsvpEvent: EventRSVP;
  sendConsentRequestAdmin: ConsentRequestResultAdmin;
  sendPlanOfActionAdmin: PlanAdmin;
  sendToProviderAdmin: ProviderHandoffResultAdmin;
  submitDiscovery: DiscoveryResponse;
  updateAdminQueueItem: AdminQueueItem;
  updateEncounterStateAdmin?: Maybe<EncounterAdmin>;
  updateEventRecordingUrl?: Maybe<Event>;
  updateSecondaryEmail: UserProfile;
  upsertAppConfig: AppConfig;
  upsertMyIntakeForm: IntakeForm;
  upsertMyProfile: UserProfile;
  upsertProgram: Program;
  upsertTierCatalog: TierCatalog;
  upsertWeeklyContent: WeeklyContent;
};


export type MutationchargeEncounterAdminArgs = {
  amountCents: Scalars['Int']['input'];
  billingType: Scalars['String']['input'];
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
  interval?: InputMaybe<Scalars['String']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
};


export type MutationcreateOutcomeArgs = {
  input: CreateOutcomeInput;
};


export type MutationdecidePushPatchAdminArgs = {
  action: Scalars['String']['input'];
  contactId: Scalars['ID']['input'];
  dose?: InputMaybe<Scalars['String']['input']>;
  encounterId: Scalars['ID']['input'];
  providerId?: InputMaybe<Scalars['ID']['input']>;
  refills?: InputMaybe<Scalars['Int']['input']>;
};


export type MutationdraftPlanOfActionAdminArgs = {
  contactId: Scalars['ID']['input'];
  coordinatorNotes: Scalars['String']['input'];
  encounterId: Scalars['ID']['input'];
};


export type MutationexportClinicalPacketAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
};


export type MutationfulfillWorkRewardArgs = {
  note?: InputMaybe<Scalars['String']['input']>;
  rewardId: Scalars['ID']['input'];
};


export type MutationgenerateCoordinatorBriefAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
};


export type MutationrecordAdherenceArgs = {
  input: RecordAdherenceInput;
};


export type MutationrefundEncounterAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
};


export type MutationrsvpEventArgs = {
  eventId: Scalars['ID']['input'];
  status: RSVPStatus;
};


export type MutationsendConsentRequestAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
  lane?: InputMaybe<Scalars['String']['input']>;
  priceCents?: InputMaybe<Scalars['Int']['input']>;
};


export type MutationsendPlanOfActionAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
  planJson: Scalars['AWSJSON']['input'];
};


export type MutationsendToProviderAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
};


export type MutationsubmitDiscoveryArgs = {
  input: SubmitDiscoveryInput;
};


export type MutationupdateAdminQueueItemArgs = {
  input: UpdateAdminQueueItemInput;
};


export type MutationupdateEncounterStateAdminArgs = {
  contactId: Scalars['ID']['input'];
  encounterId: Scalars['ID']['input'];
  toState: Scalars['String']['input'];
};


export type MutationupdateEventRecordingUrlArgs = {
  eventId: Scalars['ID']['input'];
  recordingUrl: Scalars['String']['input'];
};


export type MutationupdateSecondaryEmailArgs = {
  secondaryEmail?: InputMaybe<Scalars['AWSEmail']['input']>;
};


export type MutationupsertAppConfigArgs = {
  input: UpsertAppConfigInput;
};


export type MutationupsertMyIntakeFormArgs = {
  input: UpsertIntakeFormInput;
};


export type MutationupsertMyProfileArgs = {
  input: UpsertMyProfileInput;
};


export type MutationupsertProgramArgs = {
  input: UpsertProgramInput;
};


export type MutationupsertTierCatalogArgs = {
  input: UpsertTierCatalogInput;
};


export type MutationupsertWeeklyContentArgs = {
  input: UpsertWeeklyContentInput;
};

export type Outcome = {
  __typename?: 'Outcome';
  createdAt: Scalars['AWSDateTime']['output'];
  freeText?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  month: ProgramMonth;
  owner: Scalars['ID']['output'];
  scores: Array<OutcomeScore>;
  submittedAt: Scalars['AWSDateTime']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  week: Scalars['Int']['output'];
  weekISO: Scalars['String']['output'];
};

export type OutcomeConnection = {
  __typename?: 'OutcomeConnection';
  items: Array<Outcome>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type OutcomeScore = {
  __typename?: 'OutcomeScore';
  domain: Scalars['String']['output'];
  score: Scalars['Int']['output'];
};

export type OutcomeScoreInput = {
  domain: Scalars['String']['input'];
  score: Scalars['Int']['input'];
};

export type PacketResultAdmin = {
  __typename?: 'PacketResultAdmin';
  error?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
  summaryUrl?: Maybe<Scalars['String']['output']>;
};

export type PatientRecordAdmin = {
  __typename?: 'PatientRecordAdmin';
  audit: Array<AuditEntryAdmin>;
  briefs: Array<BriefAdmin>;
  cardOnFile?: Maybe<Scalars['AWSJSON']['output']>;
  consents?: Maybe<Scalars['AWSJSON']['output']>;
  contactId: Scalars['ID']['output'];
  createdAt?: Maybe<Scalars['AWSDateTime']['output']>;
  demographics?: Maybe<Scalars['AWSJSON']['output']>;
  encounters: Array<EncounterAdmin>;
  history?: Maybe<Scalars['AWSJSON']['output']>;
  plans: Array<PlanAdmin>;
  screeningAnswers?: Maybe<Scalars['AWSJSON']['output']>;
  updatedAt?: Maybe<Scalars['AWSDateTime']['output']>;
};

export type PatientRecordAdminConnection = {
  __typename?: 'PatientRecordAdminConnection';
  items: Array<PatientRecordAdmin>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type PatientRecordAdminPage = {
  __typename?: 'PatientRecordAdminPage';
  items: Array<PatientRecordAdmin>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type PillarId =
  | 'mind'
  | 'mitigate'
  | 'motivate'
  | 'muscle';

export type PlanAdmin = {
  __typename?: 'PlanAdmin';
  createdAt?: Maybe<Scalars['AWSDateTime']['output']>;
  encounterId: Scalars['ID']['output'];
  json?: Maybe<Scalars['AWSJSON']['output']>;
  sentAt?: Maybe<Scalars['AWSDateTime']['output']>;
  state: Scalars['String']['output'];
};

export type Program = {
  __typename?: 'Program';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  pillars: Array<MonthPillar>;
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type ProgramMonth =
  | 'M1'
  | 'M2'
  | 'M3'
  | 'M4'
  | 'MAINTENANCE';

export type Protege = {
  __typename?: 'Protege';
  contactId: Scalars['ID']['output'];
  createdAt: Scalars['String']['output'];
  daysAsProtege: Scalars['Int']['output'];
  email: Scalars['String']['output'];
  firstName?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
};

export type ProtegesPage = {
  __typename?: 'ProtegesPage';
  items: Array<Protege>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type ProviderHandoffResultAdmin = {
  __typename?: 'ProviderHandoffResultAdmin';
  error?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
  packetUrl?: Maybe<Scalars['String']['output']>;
  sentTo?: Maybe<Scalars['String']['output']>;
};

export type PushPatchDecisionResult = {
  __typename?: 'PushPatchDecisionResult';
  code?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  mailOk?: Maybe<Scalars['Boolean']['output']>;
  ok: Scalars['Boolean']['output'];
  state?: Maybe<Scalars['String']['output']>;
};

export type PushPatchProvider = {
  __typename?: 'PushPatchProvider';
  credentials: Scalars['String']['output'];
  default: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
};

export type Query = {
  __typename?: 'Query';
  adminGetProfile?: Maybe<UserProfile>;
  adminListOutcomes: OutcomeConnection;
  adminListQueue: AdminQueueItemConnection;
  adminListUsers: UserProfileConnection;
  drawingEntrants: Array<DrawingEntrant>;
  drawingEvents: Array<DrawingEvent>;
  getAppConfig?: Maybe<AppConfig>;
  getMyDiscoveryResponse?: Maybe<DiscoveryResponse>;
  getMyIntakeForm?: Maybe<IntakeForm>;
  getMyProfile: UserProfile;
  getMyWorkRewardPlan?: Maybe<WorkRewardPlan>;
  getPatientRecordAdmin?: Maybe<PatientRecordAdmin>;
  getProgram?: Maybe<Program>;
  getTierCatalog?: Maybe<TierCatalog>;
  listEventsAdmin: Array<Event>;
  listMyAdherence: Array<AdherenceEntry>;
  listMyAssessments: Array<AssessmentRecord>;
  listMyOutcomes: OutcomeConnection;
  listMyWorkPoints: Array<WorkPointEvent>;
  listMyWorkRewards: Array<WorkRewardMine>;
  listPatientRecordsAdmin: Array<PatientRecordAdmin>;
  listPatientRecordsAdminPage: PatientRecordAdminPage;
  listProteges: ProtegesPage;
  listTiers: Array<Tier>;
  listWeeklyContent: Array<WeeklyContent>;
  listWorkRewardQueue: WorkRewardAdminConnection;
  pushPatchProviders: Array<PushPatchProvider>;
  upcomingEvents: Array<Event>;
};


export type QueryadminGetProfileArgs = {
  userId: Scalars['ID']['input'];
};


export type QueryadminListOutcomesArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
  userId?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryadminListQueueArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<QueueStatus>;
};


export type QueryadminListUsersArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
};


export type QuerydrawingEntrantsArgs = {
  tag: Scalars['String']['input'];
};


export type QuerygetAppConfigArgs = {
  key: Scalars['ID']['input'];
};


export type QuerygetPatientRecordAdminArgs = {
  contactId: Scalars['ID']['input'];
};


export type QuerygetProgramArgs = {
  id: Scalars['ID']['input'];
};


export type QuerygetTierCatalogArgs = {
  id: Scalars['ID']['input'];
};


export type QuerylistEventsAdminArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QuerylistMyAdherenceArgs = {
  dateFrom: Scalars['AWSDate']['input'];
  dateTo: Scalars['AWSDate']['input'];
};


export type QuerylistMyAssessmentsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QuerylistMyOutcomesArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
};


export type QuerylistMyWorkPointsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QuerylistPatientRecordsAdminArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QuerylistPatientRecordsAdminPageArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
};


export type QuerylistProtegesArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
};


export type QuerylistWeeklyContentArgs = {
  month?: InputMaybe<ProgramMonth>;
  programId: Scalars['ID']['input'];
};


export type QuerylistWorkRewardQueueArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  nextToken?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};


export type QueryupcomingEventsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type QueueItemKind =
  | 'clinician_escalation'
  | 'intake_review'
  | 'lab_result_review'
  | 'outcome_flag'
  | 'protocol_check'
  | 'rx_approval';

export type QueueStatus =
  | 'deferred'
  | 'in_progress'
  | 'pending'
  | 'resolved';

export type QueueUrgency =
  | 'routine'
  | 'soon'
  | 'urgent';

export type RSVPStatus =
  | 'MAYBE'
  | 'NO'
  | 'YES';

export type RecordAdherenceInput = {
  actionId: Scalars['String']['input'];
  completed: Scalars['Boolean']['input'];
  date: Scalars['AWSDate']['input'];
  notes?: InputMaybe<Scalars['String']['input']>;
  value?: InputMaybe<Scalars['Float']['input']>;
};

export type Resource = {
  __typename?: 'Resource';
  name: Scalars['String']['output'];
  url: Scalars['AWSURL']['output'];
};

export type ResourceInput = {
  name: Scalars['String']['input'];
  url: Scalars['AWSURL']['input'];
};

export type SubmitDiscoveryInput = {
  answers: Array<DiscoveryAnswerInput>;
};

export type Tier = {
  __typename?: 'Tier';
  annualUSD?: Maybe<Scalars['Int']['output']>;
  description: Scalars['String']['output'];
  features: Array<Scalars['String']['output']>;
  id: TierId;
  idealFor: Array<Scalars['String']['output']>;
  includedProductSlugs: Array<Scalars['String']['output']>;
  kind?: Maybe<Scalars['String']['output']>;
  monthlyUSD?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  onboardingFeeUSD?: Maybe<Scalars['Int']['output']>;
  oneTimePriceUSD?: Maybe<Scalars['Int']['output']>;
  tagline: Scalars['String']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type TierCatalog = {
  __typename?: 'TierCatalog';
  id: Scalars['ID']['output'];
  tiers: Array<Tier>;
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type TierId =
  | 'concierge'
  | 'foundation'
  | 'longevity'
  | 'optimization';

export type TierInput = {
  annualUSD?: InputMaybe<Scalars['Int']['input']>;
  description: Scalars['String']['input'];
  features: Array<Scalars['String']['input']>;
  id: TierId;
  idealFor: Array<Scalars['String']['input']>;
  includedProductSlugs: Array<Scalars['String']['input']>;
  kind?: InputMaybe<Scalars['String']['input']>;
  monthlyUSD?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  onboardingFeeUSD?: InputMaybe<Scalars['Int']['input']>;
  oneTimePriceUSD?: InputMaybe<Scalars['Int']['input']>;
  tagline: Scalars['String']['input'];
};

export type UpdateAdminQueueItemInput = {
  draftedAction?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  status?: InputMaybe<QueueStatus>;
  urgency?: InputMaybe<QueueUrgency>;
};

export type UpsertAppConfigInput = {
  key: Scalars['ID']['input'];
  valueJson: Scalars['AWSJSON']['input'];
};

export type UpsertIntakeFormInput = {
  answers: Array<IntakeAnswerInput>;
  status: Scalars['String']['input'];
  version: Scalars['String']['input'];
};

export type UpsertMyProfileInput = {
  address?: InputMaybe<AddressInput>;
  auditCompletedAt?: InputMaybe<Scalars['AWSDateTime']['input']>;
  auditTop3?: InputMaybe<Scalars['AWSJSON']['input']>;
  bonusTargetsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  currentMonth?: InputMaybe<ProgramMonth>;
  currentPillar?: InputMaybe<PillarId>;
  displayName?: InputMaybe<Scalars['String']['input']>;
  dob?: InputMaybe<Scalars['AWSDate']['input']>;
  eatingWindowEnd?: InputMaybe<Scalars['String']['input']>;
  eatingWindowStart?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  glpStatus?: InputMaybe<Scalars['String']['input']>;
  hasActiveSubscription?: InputMaybe<Scalars['Boolean']['input']>;
  intakeAnswers?: InputMaybe<Scalars['AWSJSON']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['AWSPhone']['input']>;
  prefs?: InputMaybe<UserPrefsInput>;
  stripeCustomerId?: InputMaybe<Scalars['String']['input']>;
  tier?: InputMaybe<TierId>;
  weekUnlocked?: InputMaybe<Scalars['Int']['input']>;
  weeklyZoomAttestedAt?: InputMaybe<Scalars['AWSDateTime']['input']>;
  weeklyZoomAttestedEventId?: InputMaybe<Scalars['ID']['input']>;
  workbookJson?: InputMaybe<Scalars['AWSJSON']['input']>;
  workbookUpdatedAt?: InputMaybe<Scalars['AWSDateTime']['input']>;
};

export type UpsertProgramInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  name: Scalars['String']['input'];
  pillars: Array<MonthPillarInput>;
};

export type UpsertTierCatalogInput = {
  id: Scalars['ID']['input'];
  tiers: Array<TierInput>;
};

export type UpsertWeeklyContentInput = {
  bodyMarkdown: Scalars['String']['input'];
  id: Scalars['ID']['input'];
  month: ProgramMonth;
  pillar: PillarId;
  programId: Scalars['ID']['input'];
  resources?: InputMaybe<Array<ResourceInput>>;
  title: Scalars['String']['input'];
  week: Scalars['Int']['input'];
};

export type UserPrefs = {
  __typename?: 'UserPrefs';
  boardName?: Maybe<Scalars['String']['output']>;
  marketingOptIn?: Maybe<Scalars['Boolean']['output']>;
  smsConsentVersion?: Maybe<Scalars['String']['output']>;
  smsOptIn?: Maybe<Scalars['Boolean']['output']>;
  smsOptInAt?: Maybe<Scalars['AWSDateTime']['output']>;
  showOnBoard?: Maybe<Scalars['Boolean']['output']>;
  smsReminderHour?: Maybe<Scalars['Int']['output']>;
  timezone?: Maybe<Scalars['String']['output']>;
  units?: Maybe<Scalars['String']['output']>;
};

export type UserPrefsInput = {
  boardName?: InputMaybe<Scalars['String']['input']>;
  marketingOptIn?: InputMaybe<Scalars['Boolean']['input']>;
  smsConsentVersion?: InputMaybe<Scalars['String']['input']>;
  showOnBoard?: InputMaybe<Scalars['Boolean']['input']>;
  smsOptIn?: InputMaybe<Scalars['Boolean']['input']>;
  smsReminderHour?: InputMaybe<Scalars['Int']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
  units?: InputMaybe<Scalars['String']['input']>;
};

export type UserProfile = {
  __typename?: 'UserProfile';
  address?: Maybe<Address>;
  auditCompletedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  auditTop3?: Maybe<Scalars['AWSJSON']['output']>;
  bonusTargetsEnabled?: Maybe<Scalars['Boolean']['output']>;
  createdAt: Scalars['AWSDateTime']['output'];
  currentMonth?: Maybe<ProgramMonth>;
  currentPillar?: Maybe<PillarId>;
  displayName?: Maybe<Scalars['String']['output']>;
  dob?: Maybe<Scalars['AWSDate']['output']>;
  eatingWindowEnd?: Maybe<Scalars['String']['output']>;
  eatingWindowStart?: Maybe<Scalars['String']['output']>;
  familyKind?: Maybe<Scalars['String']['output']>;
  familyTag?: Maybe<Scalars['String']['output']>;
  firstName?: Maybe<Scalars['String']['output']>;
  glpStatus?: Maybe<Scalars['String']['output']>;
  hasActiveSubscription?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  intakeAnswers?: Maybe<Scalars['AWSJSON']['output']>;
  lastName?: Maybe<Scalars['String']['output']>;
  orgCode?: Maybe<Scalars['String']['output']>;
  phone?: Maybe<Scalars['String']['output']>;
  workStartedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  prefs?: Maybe<UserPrefs>;
  primaryEmail: Scalars['AWSEmail']['output'];
  programTrack?: Maybe<Scalars['String']['output']>;
  secondaryEmail?: Maybe<Scalars['AWSEmail']['output']>;
  sex?: Maybe<Scalars['String']['output']>;
  stripeCustomerId?: Maybe<Scalars['String']['output']>;
  tier?: Maybe<TierId>;
  updatedAt: Scalars['AWSDateTime']['output'];
  weekUnlocked?: Maybe<Scalars['Int']['output']>;
  weeklyZoomAttestedAt?: Maybe<Scalars['AWSDateTime']['output']>;
  weeklyZoomAttestedEventId?: Maybe<Scalars['ID']['output']>;
  workbookJson?: Maybe<Scalars['AWSJSON']['output']>;
  workbookUpdatedAt?: Maybe<Scalars['AWSDateTime']['output']>;
};

export type UserProfileConnection = {
  __typename?: 'UserProfileConnection';
  items: Array<UserProfile>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type WeeklyContent = {
  __typename?: 'WeeklyContent';
  bodyMarkdown: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  month: ProgramMonth;
  pillar: PillarId;
  programId: Scalars['ID']['output'];
  resources?: Maybe<Array<Resource>>;
  title: Scalars['String']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  week: Scalars['Int']['output'];
};

export type WorkPointEvent = {
  __typename?: 'WorkPointEvent';
  earnedAt: Scalars['AWSDateTime']['output'];
  eventKey: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  orgCode?: Maybe<Scalars['String']['output']>;
  points: Scalars['Int']['output'];
  userId: Scalars['ID']['output'];
};

export type WorkRewardAdmin = {
  __typename?: 'WorkRewardAdmin';
  deliverTo?: Maybe<Scalars['String']['output']>;
  earnedAt: Scalars['AWSDateTime']['output'];
  firstName?: Maybe<Scalars['String']['output']>;
  fulfilledAt?: Maybe<Scalars['AWSDateTime']['output']>;
  fulfilledBy?: Maybe<Scalars['String']['output']>;
  milestoneKey: Scalars['String']['output'];
  note?: Maybe<Scalars['String']['output']>;
  orgCode: Scalars['String']['output'];
  rewardId: Scalars['ID']['output'];
  rewardLabel: Scalars['String']['output'];
  status: Scalars['String']['output'];
  userId: Scalars['ID']['output'];
};

export type WorkRewardAdminConnection = {
  __typename?: 'WorkRewardAdminConnection';
  items: Array<WorkRewardAdmin>;
  nextToken?: Maybe<Scalars['String']['output']>;
};

export type WorkRewardMine = {
  __typename?: 'WorkRewardMine';
  earnedAt: Scalars['AWSDateTime']['output'];
  fulfilledAt?: Maybe<Scalars['AWSDateTime']['output']>;
  milestoneKey: Scalars['String']['output'];
  rewardId: Scalars['ID']['output'];
  rewardLabel: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type WorkRewardPlan = {
  __typename?: 'WorkRewardPlan';
  active: Scalars['Boolean']['output'];
  endsAt?: Maybe<Scalars['String']['output']>;
  milestones: Array<WorkRewardPlanMilestone>;
  perMemberCap?: Maybe<Scalars['Int']['output']>;
  startsAt?: Maybe<Scalars['String']['output']>;
};

export type WorkRewardPlanMilestone = {
  __typename?: 'WorkRewardPlanMilestone';
  key: Scalars['String']['output'];
  kind: Scalars['String']['output'];
  rewardLabel: Scalars['String']['output'];
  threshold: Scalars['Int']['output'];
};
