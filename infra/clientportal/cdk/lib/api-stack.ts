import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as appsync from 'aws-cdk-lib/aws-appsync';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';

export interface ApiStackProps extends cdk.StackProps {
  userPool?: cognito.IUserPool;
  usersTable?: dynamodb.ITable;
  discoveryResponsesTable?: dynamodb.ITable;
  outcomesTable?: dynamodb.ITable;
  intakeFormsTable?: dynamodb.ITable;
  programsTable?: dynamodb.ITable;
  weeklyContentTable?: dynamodb.ITable;
  adminQueueTable?: dynamodb.ITable;
  appConfigTable?: dynamodb.ITable;
  tierCatalogTable?: dynamodb.ITable;
  contactTable?: dynamodb.ITable;
  patientRecordsTable?: dynamodb.ITable;
  eventsTable?: dynamodb.ITable;
  eventRsvpsTable?: dynamodb.ITable;
  adherenceTable?: dynamodb.ITable;
  assessmentHistoryTable?: dynamodb.ITable;
  workPointsTable?: dynamodb.ITable;
  workRewardsTable?: dynamodb.ITable;
  workOrgTable?: dynamodb.ITable;
}

const RESOLVERS_DIR = path.join(__dirname, '..', 'resolvers');
const SCHEMA_PATH = path.join(__dirname, '..', '..', 'appsync', 'schema.graphql');

const JS_RUNTIME = appsync.FunctionRuntime.JS_1_0_0;

export class ApiStack extends cdk.Stack {
  public readonly api: appsync.GraphqlApi;

  constructor(scope: Construct, id: string, props: ApiStackProps = {}) {
    super(scope, id, props);

    const userPool =
      props.userPool ??
      new cognito.UserPool(this, 'StubUserPool', {
        userPoolName: `${id}-stub-pool`,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });

    const userOwned = (key: string, name: string): dynamodb.ITable => {
      const t = new dynamodb.Table(this, `Stub${key}`, {
        tableName: `${id}-${name}`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
      t.addGlobalSecondaryIndex({
        indexName: 'byOwner',
        partitionKey: { name: 'owner', type: dynamodb.AttributeType.STRING },
        projectionType: dynamodb.ProjectionType.ALL,
      });
      return t;
    };
    const simple = (key: string, name: string, pk = 'id'): dynamodb.ITable =>
      new dynamodb.Table(this, `Stub${key}`, {
        tableName: `${id}-${name}`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: pk, type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });

    const usersTable = props.usersTable ?? userOwned('Users', 'Users');
    const discoveryTable =
      props.discoveryResponsesTable ?? userOwned('Discovery', 'DiscoveryResponses');
    const outcomesTable = props.outcomesTable ?? userOwned('Outcomes', 'Outcomes');
    const intakeTable =
      props.intakeFormsTable ?? userOwned('Intake', 'IntakeForms');
    const programsTable = props.programsTable ?? simple('Programs', 'Programs');
    const weeklyTable =
      props.weeklyContentTable ?? simple('WeeklyContent', 'WeeklyContent');
    const adminQueueTable =
      props.adminQueueTable ?? simple('AdminQueue', 'AdminQueue');
    const appConfigTable =
      props.appConfigTable ?? simple('AppConfig', 'AppConfig', 'key');
    const tierCatalogTable =
      props.tierCatalogTable ?? simple('TierCatalog', 'TierCatalog');
    const eventsTable =
      props.eventsTable ?? simple('Events', 'Events', 'eventId');
    const eventRsvpsTable =
      props.eventRsvpsTable ?? new dynamodb.Table(this, 'StubEventRsvps', {
        tableName: `${id}-EventRSVPs`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: 'eventId', type: dynamodb.AttributeType.STRING },
        sortKey: { name: 'contactId', type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
    const adherenceTable =
      props.adherenceTable ?? new dynamodb.Table(this, 'StubAdherence', {
        tableName: `${id}-Adherence`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
        sortKey: { name: 'dateActionId', type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });

    const stubWork = (key: string, name: string, pk: string, sk?: string): dynamodb.ITable =>
      new dynamodb.Table(this, `Stub${key}`, {
        tableName: `${id}-${name}`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: pk, type: dynamodb.AttributeType.STRING },
        ...(sk ? { sortKey: { name: sk, type: dynamodb.AttributeType.STRING } } : {}),
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
    const assessmentHistoryTable =
      props.assessmentHistoryTable ?? stubWork('AssessmentHistory', 'AssessmentHistory', 'userId', 'takenAt');
    const workPointsTable =
      props.workPointsTable ?? stubWork('WorkPoints', 'WorkPoints', 'userId', 'eventKey');
    const workRewardsTable =
      props.workRewardsTable ?? stubWork('WorkRewards', 'WorkRewards', 'rewardId');
    const workOrgTable = props.workOrgTable ?? stubWork('WorkOrg', 'WorkOrg', 'orgCode');

    this.api = new appsync.GraphqlApi(this, 'Api', {
      name: 'clientportal-api',
      definition: appsync.Definition.fromFile(SCHEMA_PATH),
      authorizationConfig: {
        defaultAuthorization: {
          authorizationType: appsync.AuthorizationType.USER_POOL,
          userPoolConfig: { userPool },
        },
        additionalAuthorizationModes: [
          { authorizationType: appsync.AuthorizationType.IAM },
        ],
      },
      xrayEnabled: false,
      logConfig: {
        // ERROR-only + no verbose content: capture failures without writing
        // patient PHI (request/response payloads) into CloudWatch. Bump to ALL
        // + excludeVerboseContent:false temporarily when actively debugging.
        fieldLogLevel: appsync.FieldLogLevel.ERROR,
        excludeVerboseContent: true,
      },
    });

    const dsUsers = this.api.addDynamoDbDataSource('UsersDS', usersTable);
    const dsOutcomes = this.api.addDynamoDbDataSource('OutcomesDS', outcomesTable);
    const dsAppConfig = this.api.addDynamoDbDataSource('AppConfigDS', appConfigTable);
    const dsPrograms = this.api.addDynamoDbDataSource('ProgramsDS', programsTable);
    const dsWeekly = this.api.addDynamoDbDataSource('WeeklyDS', weeklyTable);
    const dsTierCatalog = this.api.addDynamoDbDataSource('TierCatalogDS', tierCatalogTable);
    this.api.addDynamoDbDataSource('DiscoveryDS', discoveryTable);
    this.api.addDynamoDbDataSource('IntakeDS', intakeTable);
    this.api.addDynamoDbDataSource('AdminQueueDS', adminQueueTable);
    const contactTable =
      props.contactTable ??
      new dynamodb.Table(this, 'StubContact', {
        tableName: `${id}-Contact`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: 'contactId', type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
    const dsContact = this.api.addDynamoDbDataSource('ContactDS', contactTable);

    const patientRecordsTable =
      props.patientRecordsTable ??
      new dynamodb.Table(this, 'StubPatientRecords', {
        tableName: `${id}-PatientRecords`,
        billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
        partitionKey: { name: 'contactId', type: dynamodb.AttributeType.STRING },
        sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });
    const dsPatientRecords = this.api.addDynamoDbDataSource('PatientRecordsDS', patientRecordsTable);

    const dsEvents = this.api.addDynamoDbDataSource('EventsDS', eventsTable);
    const dsEventRsvps = this.api.addDynamoDbDataSource('EventRsvpsDS', eventRsvpsTable);
    const dsAdherence = this.api.addDynamoDbDataSource('AdherenceDS', adherenceTable);
    const dsAssessmentHistory = this.api.addDynamoDbDataSource('AssessmentHistoryDS', assessmentHistoryTable);
    const dsWorkPoints = this.api.addDynamoDbDataSource('WorkPointsDS', workPointsTable);
    const dsWorkRewards = this.api.addDynamoDbDataSource('WorkRewardsDS', workRewardsTable);
    const dsWorkOrg = this.api.addDynamoDbDataSource('WorkOrgDS', workOrgTable);

    const code = (file: string) =>
      appsync.Code.fromAsset(path.join(RESOLVERS_DIR, file));

    // getMyProfile pipeline (auto-create on missing)
    const getFn = new appsync.AppsyncFunction(this, 'GetProfileFn', {
      api: this.api,
      dataSource: dsUsers,
      name: 'getProfileFn',
      runtime: JS_RUNTIME,
      code: code('getMyProfile.get.js'),
    });
    const createFn = new appsync.AppsyncFunction(this, 'CreateProfileFn', {
      api: this.api,
      dataSource: dsUsers,
      name: 'createProfileFn',
      runtime: JS_RUNTIME,
      code: code('getMyProfile.create.js'),
    });
    new appsync.Resolver(this, 'GetMyProfileResolver', {
      api: this.api,
      typeName: 'Query',
      fieldName: 'getMyProfile',
      runtime: JS_RUNTIME,
      code: code('getMyProfile.pipeline.js'),
      pipelineConfig: [getFn, createFn],
    });

    const unitResolver = (
      idStr: string,
      typeName: string,
      fieldName: string,
      ds: appsync.DynamoDbDataSource,
      file: string,
    ) =>
      new appsync.Resolver(this, idStr, {
        api: this.api,
        typeName,
        fieldName,
        dataSource: ds,
        runtime: JS_RUNTIME,
        code: code(file),
      });

    // upsertMyProfile — pipeline: ensure the prefs map exists (and read the prior smsOptIn), then
    // MERGE incoming prefs keys one by one so saving SMS settings never erases other prefs.
    const upsertPrefsFn = new appsync.AppsyncFunction(this, 'UpsertProfilePrefsFn', {
      api: this.api, dataSource: dsUsers, name: 'upsertProfilePrefsFn', runtime: JS_RUNTIME, code: code('upsertMyProfile.prefs.js'),
    });
    const upsertMergeFn = new appsync.AppsyncFunction(this, 'UpsertProfileMergeFn', {
      api: this.api, dataSource: dsUsers, name: 'upsertProfileMergeFn', runtime: JS_RUNTIME, code: code('upsertMyProfile.js'),
    });
    new appsync.Resolver(this, 'UpsertProfileResolver', {
      api: this.api, typeName: 'Mutation', fieldName: 'upsertMyProfile', runtime: JS_RUNTIME,
      code: code('getMyProfile.pipeline.js'), pipelineConfig: [upsertPrefsFn, upsertMergeFn],
    });
    unitResolver('UpdateSecondaryEmailResolver', 'Mutation', 'updateSecondaryEmail', dsUsers, 'updateSecondaryEmail.js');
    unitResolver('ListMyOutcomesResolver', 'Query', 'listMyOutcomes', dsOutcomes, 'listMyOutcomes.js');
    unitResolver('CreateOutcomeResolver', 'Mutation', 'createOutcome', dsOutcomes, 'createOutcome.js');
    unitResolver('GetAppConfigResolver', 'Query', 'getAppConfig', dsAppConfig, 'getAppConfig.js');
    unitResolver('AdminListUsersResolver', 'Query', 'adminListUsers', dsUsers, 'adminListUsers.js');
    unitResolver('AdminGetProfileResolver', 'Query', 'adminGetProfile', dsUsers, 'adminGetProfile.js');
    unitResolver('UpsertProgramResolver', 'Mutation', 'upsertProgram', dsPrograms, 'upsertProgram.js');
    unitResolver('UpsertWeeklyContentResolver', 'Mutation', 'upsertWeeklyContent', dsWeekly, 'upsertWeeklyContent.js');
    unitResolver('UpsertTierCatalogResolver', 'Mutation', 'upsertTierCatalog', dsTierCatalog, 'upsertTierCatalog.js');
    unitResolver('UpsertAppConfigResolver', 'Mutation', 'upsertAppConfig', dsAppConfig, 'upsertAppConfig.js');
    unitResolver('UpcomingEventsResolver', 'Query', 'upcomingEvents', dsEvents, 'upcomingEvents.js');
    unitResolver('RsvpEventResolver', 'Mutation', 'rsvpEvent', dsEventRsvps, 'rsvpEvent.js');
    unitResolver('ListProtegesResolver', 'Query', 'listProteges', dsContact, 'listProteges.js');
    unitResolver('DrawingEventsResolver', 'Query', 'drawingEvents', dsContact, 'drawingEvents.js');
    unitResolver('DrawingEntrantsResolver', 'Query', 'drawingEntrants', dsContact, 'drawingEntrants.js');
    unitResolver('ListEventsAdminResolver', 'Query', 'listEventsAdmin', dsEvents, 'listEventsAdmin.js');
    unitResolver('UpdateEventRecordingUrlResolver', 'Mutation', 'updateEventRecordingUrl', dsEvents, 'updateEventRecordingUrl.js');
    unitResolver('RecordAdherenceResolver', 'Mutation', 'recordAdherence', dsAdherence, 'recordAdherence.js');
    unitResolver('ListMyAdherenceResolver', 'Query', 'listMyAdherence', dsAdherence, 'listMyAdherence.js');
    unitResolver('ListMyAssessmentsResolver', 'Query', 'listMyAssessments', dsAssessmentHistory, 'listMyAssessments.js');
    unitResolver('ListMyWorkPointsResolver', 'Query', 'listMyWorkPoints', dsWorkPoints, 'listMyWorkPoints.js');
    unitResolver('ListMyWorkRewardsResolver', 'Query', 'listMyWorkRewards', dsWorkRewards, 'listMyWorkRewards.js');
    // getMyWorkRewardPlan — pipeline: the caller's Users row (orgCode) then the WorkOrg reward plan.
    const planUserFn = new appsync.AppsyncFunction(this, 'WorkPlanUserFn', {
      api: this.api, dataSource: dsUsers, name: 'workPlanUserFn', runtime: JS_RUNTIME, code: code('getMyWorkRewardPlan.user.js'),
    });
    const planOrgFn = new appsync.AppsyncFunction(this, 'WorkPlanOrgFn', {
      api: this.api, dataSource: dsWorkOrg, name: 'workPlanOrgFn', runtime: JS_RUNTIME, code: code('getMyWorkRewardPlan.org.js'),
    });
    new appsync.Resolver(this, 'GetMyWorkRewardPlanResolver', {
      api: this.api, typeName: 'Query', fieldName: 'getMyWorkRewardPlan', runtime: JS_RUNTIME,
      code: code('getMyWorkRewardPlan.pipeline.js'), pipelineConfig: [planUserFn, planOrgFn],
    });
    unitResolver('ListWorkRewardQueueResolver', 'Query', 'listWorkRewardQueue', dsWorkRewards, 'listWorkRewardQueue.js');
    unitResolver('FulfillWorkRewardResolver', 'Mutation', 'fulfillWorkReward', dsWorkRewards, 'fulfillWorkReward.js');
    unitResolver('ListPatientRecordsAdminResolver', 'Query', 'listPatientRecordsAdmin', dsPatientRecords, 'listPatientRecordsAdmin.js');
    unitResolver('ListPatientRecordsAdminPageResolver', 'Query', 'listPatientRecordsAdminPage', dsPatientRecords, 'listPatientRecordsAdminPage.js');
    unitResolver('GetPatientRecordAdminResolver', 'Query', 'getPatientRecordAdmin', dsPatientRecords, 'getPatientRecordAdmin.js');
    // updateEncounterStateAdmin — pipeline: fetch the record's consents first
    // (APPSYNC_JS unit resolvers can only touch one item), then gate the
    // sent-to-provider transition on both HIPAA consents being signed.
    const getRecordConsentsFn = new appsync.AppsyncFunction(this, 'GetRecordConsentsFn', {
      api: this.api,
      dataSource: dsPatientRecords,
      name: 'getRecordConsentsFn',
      runtime: JS_RUNTIME,
      code: code('getRecordConsents.js'),
    });
    const updateEncounterStateFn = new appsync.AppsyncFunction(this, 'UpdateEncounterStateFn', {
      api: this.api,
      dataSource: dsPatientRecords,
      name: 'updateEncounterStateFn',
      runtime: JS_RUNTIME,
      code: code('updateEncounterStateAdmin.js'),
    });
    new appsync.Resolver(this, 'UpdateEncounterStateAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'updateEncounterStateAdmin',
      runtime: JS_RUNTIME,
      code: code('updateEncounterStateAdmin.pipeline.js'),
      pipelineConfig: [getRecordConsentsFn, updateEncounterStateFn],
    });

    // ─── ChargeEncounterAdmin — Lambda data source ────────────────────────────
    const chargeFn = lambda.Function.fromFunctionName(this, 'ChargeOnApprovalFn', 'my4mlife-charge-on-approval');
    const dsCharge = this.api.addLambdaDataSource('ChargeOnApprovalDS', chargeFn);
    new appsync.Resolver(this, 'ChargeEncounterAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'chargeEncounterAdmin',
      dataSource: dsCharge,
      runtime: JS_RUNTIME,
      code: code('chargeEncounterAdmin.js'),
    });

    // ─── ExportClinicalPacketAdmin — Lambda data source ───────────────────────
    const exportPacketFn = lambda.Function.fromFunctionName(this, 'ExportPacketFn', 'my4mlife-export-clinical-packet');
    const dsExportPacket = this.api.addLambdaDataSource('ExportClinicalPacketDS', exportPacketFn);
    new appsync.Resolver(this, 'ExportClinicalPacketAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'exportClinicalPacketAdmin',
      dataSource: dsExportPacket,
      runtime: JS_RUNTIME,
      code: code('exportClinicalPacketAdmin.js'),
    });

    // ─── GenerateCoordinatorBriefAdmin — Lambda data source ───────────────────
    const coordinatorBriefFn = lambda.Function.fromFunctionName(this, 'CoordinatorBriefFn', 'my4mlife-coordinator-brief');
    const dsCoordinatorBrief = this.api.addLambdaDataSource('CoordinatorBriefDS', coordinatorBriefFn);
    new appsync.Resolver(this, 'GenerateCoordinatorBriefAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'generateCoordinatorBriefAdmin',
      dataSource: dsCoordinatorBrief,
      runtime: JS_RUNTIME,
      code: code('generateCoordinatorBriefAdmin.js'),
    });

    // ─── DraftPlanOfActionAdmin / SendPlanOfActionAdmin — Lambda data source ──
    const planOfActionFn = lambda.Function.fromFunctionName(this, 'PlanOfActionFn', 'my4mlife-plan-of-action');
    const dsPlanOfAction = this.api.addLambdaDataSource('PlanOfActionDS', planOfActionFn);
    new appsync.Resolver(this, 'DraftPlanOfActionAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'draftPlanOfActionAdmin',
      dataSource: dsPlanOfAction,
      runtime: JS_RUNTIME,
      code: code('draftPlanOfActionAdmin.js'),
    });
    new appsync.Resolver(this, 'SendPlanOfActionAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'sendPlanOfActionAdmin',
      dataSource: dsPlanOfAction,
      runtime: JS_RUNTIME,
      code: code('sendPlanOfActionAdmin.js'),
    });

    // ─── SendConsentRequestAdmin — Lambda data source ─────────────────────────
    const consentRequestFn = lambda.Function.fromFunctionName(this, 'ConsentRequestFn', 'my4mlife-consent-request');
    const dsConsentRequest = this.api.addLambdaDataSource('ConsentRequestDS', consentRequestFn);
    new appsync.Resolver(this, 'SendConsentRequestAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'sendConsentRequestAdmin',
      dataSource: dsConsentRequest,
      runtime: JS_RUNTIME,
      code: code('sendConsentRequestAdmin.js'),
    });

    // ─── SendToProviderAdmin — Lambda data source ─────────────────────────────
    const providerHandoffFn = lambda.Function.fromFunctionName(this, 'ProviderHandoffFn', 'my4mlife-provider-handoff');
    const dsProviderHandoff = this.api.addLambdaDataSource('ProviderHandoffDS', providerHandoffFn);
    new appsync.Resolver(this, 'SendToProviderAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'sendToProviderAdmin',
      dataSource: dsProviderHandoff,
      runtime: JS_RUNTIME,
      code: code('sendToProviderAdmin.js'),
    });

    // ─── RefundEncounterAdmin — Lambda data source (admin-approved Push Patch refund) ─
    const refundEncounterFn = lambda.Function.fromFunctionName(this, 'RefundEncounterFn', 'my4mlife-refund-encounter-admin');
    const dsRefundEncounter = this.api.addLambdaDataSource('RefundEncounterDS', refundEncounterFn);
    new appsync.Resolver(this, 'RefundEncounterAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'refundEncounterAdmin',
      dataSource: dsRefundEncounter,
      runtime: JS_RUNTIME,
      code: code('refundEncounterAdmin.js'),
    });

    // ─── DecidePushPatchAdmin — Lambda data source (admin Approve/Decline of a paid Push Patch order) ─
    const decidePushPatchFn = lambda.Function.fromFunctionName(this, 'DecidePushPatchFn', 'my4mlife-push-patch-decide-admin');
    const dsDecidePushPatch = this.api.addLambdaDataSource('DecidePushPatchDS', decidePushPatchFn);
    new appsync.Resolver(this, 'DecidePushPatchAdminResolver', {
      api: this.api,
      typeName: 'Mutation',
      fieldName: 'decidePushPatchAdmin',
      dataSource: dsDecidePushPatch,
      runtime: JS_RUNTIME,
      code: code('decidePushPatchAdmin.js'),
    });
    new appsync.Resolver(this, 'PushPatchProvidersResolver', {
      api: this.api,
      typeName: 'Query',
      fieldName: 'pushPatchProviders',
      dataSource: dsDecidePushPatch,
      runtime: JS_RUNTIME,
      code: code('pushPatchProviders.js'),
    });

    new cdk.CfnOutput(this, 'graphqlUrl', { value: this.api.graphqlUrl });
    new cdk.CfnOutput(this, 'apiId', { value: this.api.apiId });
  }
}
