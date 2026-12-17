import { readFileSync } from 'fs';
import { join } from 'path';
import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { describe, it, expect } from 'vitest';
import { ApiStack } from '../lib/api-stack';

describe('ApiStack', () => {
  function buildTemplate(): Template {
    const app = new App();
    const stack = new ApiStack(app, 'TestApiStack', {});
    return Template.fromStack(stack);
  }

  it('creates a GraphQL API with AMAZON_COGNITO_USER_POOLS as default auth', () => {
    const template = buildTemplate();
    template.hasResourceProperties('AWS::AppSync::GraphQLApi', {
      AuthenticationType: 'AMAZON_COGNITO_USER_POOLS',
    });
  });

  it('adds AWS_IAM as an additional authentication provider', () => {
    const template = buildTemplate();
    template.hasResourceProperties('AWS::AppSync::GraphQLApi', {
      AdditionalAuthenticationProviders: [
        { AuthenticationType: 'AWS_IAM' },
      ],
    });
  });

  const resolvers = [
    { typeName: 'Query',    fieldName: 'getMyProfile' },
    { typeName: 'Mutation', fieldName: 'upsertMyProfile' },
    { typeName: 'Mutation', fieldName: 'updateSecondaryEmail' },
    { typeName: 'Query',    fieldName: 'listMyOutcomes' },
    { typeName: 'Mutation', fieldName: 'createOutcome' },
    { typeName: 'Query',    fieldName: 'getAppConfig' },
    { typeName: 'Query',    fieldName: 'adminListUsers' },
    { typeName: 'Query',    fieldName: 'adminGetProfile' },
  ];

  resolvers.forEach(({ typeName, fieldName }) => {
    it(`has a resolver for ${typeName}.${fieldName}`, () => {
      const template = buildTemplate();
      template.hasResourceProperties('AWS::AppSync::Resolver', {
        TypeName: typeName,
        FieldName: fieldName,
      });
    });
  });
});

describe('refundEncounterAdmin wiring', () => {
  // Checked against the .ts source: the committed api-stack.js is a stale tsc artifact; `cdk deploy` runs the .ts via ts-node.
  it('is wired in api-stack.ts to my4mlife-refund-encounter-admin', () => {
    const src = readFileSync(join(__dirname, '../lib/api-stack.ts'), 'utf8');
    expect(src).toMatch(/fromFunctionName\(this, 'RefundEncounterFn', 'my4mlife-refund-encounter-admin'\)/);
    expect(src).toMatch(/fieldName: 'refundEncounterAdmin'/);
    expect(src).toMatch(/code\('refundEncounterAdmin\.js'\)/);
  });

  it('declares an Admins-only mutation + result type in the schema', () => {
    const schema = readFileSync(join(__dirname, '../../appsync/schema.graphql'), 'utf8');
    expect(schema).toMatch(/refundEncounterAdmin\(contactId: ID!, encounterId: ID!\): EncounterRefundResult\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    expect(schema).toMatch(/type EncounterRefundResult \{/);
  });

  it('resolver rejects non-admins before invoking the Lambda', () => {
    const src = readFileSync(join(__dirname, '../resolvers/refundEncounterAdmin.js'), 'utf8');
    expect(src).toMatch(/if \(!isAdmin\(ctx\)\) util\.unauthorized\(\)/);
    expect(src).toMatch(/operation: 'Invoke'/);
  });
});

describe('decidePushPatchAdmin wiring', () => {
  const read = (rel: string) => readFileSync(join(__dirname, rel), 'utf8');

  it('is wired in api-stack.ts to my4mlife-push-patch-decide-admin', () => {
    const src = read('../lib/api-stack.ts');
    expect(src).toMatch(/fromFunctionName\(this, 'DecidePushPatchFn', 'my4mlife-push-patch-decide-admin'\)/);
    expect(src).toMatch(/fieldName: 'decidePushPatchAdmin'/);
    expect(src).toMatch(/code\('decidePushPatchAdmin\.js'\)/);
  });

  it('declares an Admins-only mutation + result type in the schema', () => {
    const schema = read('../../appsync/schema.graphql');
    expect(schema).toMatch(/decidePushPatchAdmin\(contactId: ID!, encounterId: ID!, action: String!, providerId: ID, refills: Int, dose: String\): PushPatchDecisionResult\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    expect(schema).toMatch(/type PushPatchDecisionResult \{/);
  });

  it('exposes the decision fields on EncounterAdmin and maps them in getPatientRecordAdmin', () => {
    const schema = read('../../appsync/schema.graphql');
    const enc = schema.slice(schema.indexOf('type EncounterAdmin {'), schema.indexOf('type BriefAdmin'));
    for (const f of ['genesisOrderSentAt: AWSDateTime', 'decidedAt: AWSDateTime', 'decidedBy: String', 'testOrder: Boolean', 'skuId: String']) expect(enc).toContain(f);
    const res = read('../resolvers/getPatientRecordAdmin.js');
    for (const f of ['genesisOrderSentAt', 'decidedAt', 'decidedBy', 'testOrder']) expect(res).toMatch(new RegExp(`${f}: item\\.${f}`));
    expect(res).toMatch(/skuId: item\.sku \?/);
  });

  it('resolver rejects non-admins before invoking the Lambda', () => {
    const src = read('../resolvers/decidePushPatchAdmin.js');
    expect(src).toMatch(/if \(!isAdmin\(ctx\)\) util\.unauthorized\(\)/);
    expect(src).toMatch(/operation: 'Invoke'/);
  });
});

describe('pushPatchProviders wiring', () => {
  const read = (rel: string) => readFileSync(join(__dirname, rel), 'utf8');

  it('is wired in api-stack.ts on the same decide-admin Lambda data source', () => {
    const src = read('../lib/api-stack.ts');
    expect(src).toMatch(/typeName: 'Query',\s+fieldName: 'pushPatchProviders',\s+dataSource: dsDecidePushPatch/);
    expect(src).toMatch(/code\('pushPatchProviders\.js'\)/);
  });

  it('declares an Admins-only query returning PushPatchProvider without an inbox', () => {
    const schema = read('../../appsync/schema.graphql');
    expect(schema).toMatch(/pushPatchProviders: \[PushPatchProvider!\]!\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    const t = schema.slice(schema.indexOf('type PushPatchProvider {'));
    const body = t.slice(0, t.indexOf('}'));
    for (const f of ['id: ID!', 'name: String!', 'credentials: String!', 'default: Boolean!']) expect(body).toContain(f);
    expect(body).not.toMatch(/inbox/i);
  });

  it('resolver rejects non-admins before invoking the Lambda', () => {
    const src = read('../resolvers/pushPatchProviders.js');
    expect(src).toMatch(/if \(!isAdmin\(ctx\)\) util\.unauthorized\(\)/);
    expect(src).toMatch(/operation: 'Invoke'/);
  });
});

describe('push patch resolvers forward fieldName to the shared Lambda', () => {
  it.each(['decidePushPatchAdmin.js', 'pushPatchProviders.js'])('%s payload carries ctx.info.fieldName', (f) => {
    const src = readFileSync(join(__dirname, '../resolvers', f), 'utf8');
    expect(src).toMatch(/payload: \{[^}]*fieldName: ctx\.info\.fieldName[^}]*\}/);
  });
});

describe('recordAdherence allow-list (My counts)', () => {
  const src = readFileSync(join(__dirname, '../resolvers/recordAdherence.js'), 'utf8');
  for (const id of ['count-steps', 'count-chews', 'count-water', 'count-sleep', '10k-steps']) {
    it(`allows ${id}`, () => {
      expect(src).toContain(`'${id}': true`);
    });
  }
});

describe('recordAdherence allow-list (At Work weight season)', () => {
  const src = readFileSync(join(__dirname, '../resolvers/recordAdherence.js'), 'utf8');
  it('allows the weekly weigh-in id the app writes (counts.ts WEIGH_IN_FIELD)', () => {
    const counts = readFileSync(join(__dirname, '../../../../apps/clientportal/src/lib/counts.ts'), 'utf8');
    expect(counts).toMatch(/WEIGH_IN_FIELD[^=]*=\s*\{[^}]*actionId:\s*'count-weight'/);
    expect(src).toContain(`'count-weight': true`);
  });
});

describe('recordAdherence allow-list (year-round steps)', () => {
  const src = readFileSync(join(__dirname, '../resolvers/recordAdherence.js'), 'utf8');
  const content = readFileSync(join(__dirname, '../../../../apps/clientportal/src/lib/content/yearSteps.ts'), 'utf8');
  const ids = [...content.matchAll(/actionId:\s*'(step-[a-z0-9-]+)'/g)].map((m) => m[1]);
  it('finds the step action ids in the content file', () => {
    expect(ids.length).toBeGreaterThan(0);
  });
  for (const id of ids) {
    it(`allows ${id}`, () => {
      expect(src).toContain(`'${id}': true`);
    });
  }
});

describe('recordAdherence allow-list (My4MLife at Work employee on-ramp)', () => {
  const src = readFileSync(join(__dirname, '../resolvers/recordAdherence.js'), 'utf8');
  // Read inside `it` so a missing WORK_MOVES fails only these tests, not the whole file.
  // Ids may repeat across Moves (e.g. 'morning-routine' 3 times), so these are entries, not unique ids.
  const extractIds = (name: string): string[] => {
    const program = readFileSync(join(__dirname, '../../../../apps/clientportal/src/lib/program.ts'), 'utf8');
    const start = program.indexOf(`export const ${name}`);
    if (start < 0) throw new Error(`${name} not found in program.ts`);
    const end = program.indexOf('];', start);
    if (end < 0) throw new Error(`${name} array literal has no closing ];`);
    const block = program.slice(start, end);
    return [...block.matchAll(/actionId:\s*'([^']+)'/g)].map((m) => m[1]);
  };
  it('WORK_MOVES in program.ts has exactly 12 actionId entries', () => {
    expect(extractIds('WORK_MOVES')).toHaveLength(12);
  });
  it('every WORK_MOVES actionId is in ALLOWED_ACTIONS', () => {
    for (const id of extractIds('WORK_MOVES')) {
      expect(src).toContain(`'${id}': true`);
    }
  });
  it('WORK_BRIDGE in program.ts has exactly 6 actionId entries', () => {
    expect(extractIds('WORK_BRIDGE')).toHaveLength(6);
  });
  it('every WORK_BRIDGE actionId is in ALLOWED_ACTIONS', () => {
    for (const id of extractIds('WORK_BRIDGE')) {
      expect(src).toContain(`'${id}': true`);
    }
  });
  for (const id of ['count-overnight', 'count-drinks', 'cys-light', 'cys-3-hours']) {
    it(`allows dashboard action ${id}`, () => {
      expect(src).toContain(`'${id}': true`);
    });
  }
});

describe('drawing admin queries schema', () => {
  // Checked against the .ts source (committed api-stack.js is stale; cdk runs the .ts via ts-node).
  it('are wired in api-stack.ts to the Contact data source', () => {
    const src = readFileSync(join(__dirname, '../lib/api-stack.ts'), 'utf8');
    expect(src).toMatch(/'Query', 'drawingEvents', dsContact, 'drawingEvents\.js'/);
    expect(src).toMatch(/'Query', 'drawingEntrants', dsContact, 'drawingEntrants\.js'/);
  });

  it('are Admins-only and expose no email/phone fields', () => {
    const schema = readFileSync(join(__dirname, '../../appsync/schema.graphql'), 'utf8');
    expect(schema).toMatch(/drawingEvents: \[DrawingEvent!\]!\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    expect(schema).toMatch(/drawingEntrants\(tag: String!\): \[DrawingEntrant!\]!\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    const t = schema.match(/type DrawingEntrant \{[^}]*\}/)![0];
    expect(t).not.toMatch(/email|phone/i);
  });
});

describe('At Work app additions: schema batch (P3)', () => {
  const read = (rel: string) => readFileSync(join(__dirname, rel), 'utf8');
  const schema = read('../../appsync/schema.graphql');
  const block = (name: string) => {
    const m = schema.match(new RegExp(`(?:type|input) ${name}\\b[^{]*\\{([^}]*)\\}`));
    return m ? m[1] : '';
  };

  it('declares the new types', () => {
    for (const t of ['AssessmentRecord', 'WorkPointEvent', 'WorkRewardMine', 'WorkRewardAdmin', 'WorkRewardAdminConnection']) {
      expect(schema).toMatch(new RegExp(`type ${t}\\b`));
    }
  });

  it('declares the employee reads with no userId argument', () => {
    for (const q of ['listMyAssessments', 'listMyWorkPoints', 'listMyWorkRewards']) {
      const line = schema.match(new RegExp(`^\\s*${q}\\(?([^\\n]*)`, 'm'));
      expect(line, q).not.toBeNull();
      expect(line![1]).not.toMatch(/userId/i);
    }
  });

  it('puts the reward queue operations behind the Admins group', () => {
    expect(schema).toMatch(/listWorkRewardQueue\([^)]*\): WorkRewardAdminConnection!\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
    expect(schema).toMatch(/fulfillWorkReward\([^)]*\): WorkRewardAdmin\s+@aws_auth\(cognito_groups: \["Admins"\]\)/);
  });

  it('never exposes admin-only fields on the employee reward type', () => {
    const mine = block('WorkRewardMine');
    expect(mine).toContain('rewardLabel');
    for (const f of ['deliverTo', 'firstName', 'fulfilledBy', 'note', 'userId', 'orgCode']) {
      expect(mine).not.toContain(f);
    }
  });

  it('adds SMS prefs to UserPrefs and UserPrefsInput', () => {
    expect(block('UserPrefs')).toContain('smsOptInAt: AWSDateTime');
    expect(block('UserPrefs')).toContain('smsReminderHour: Int');
    expect(block('UserPrefs')).toContain('smsConsentVersion: String');
    expect(block('UserPrefsInput')).toContain('smsReminderHour: Int');
    expect(block('UserPrefsInput')).toContain('smsConsentVersion: String');
    // smsOptInAt is stamped by the server, never accepted from the client.
    expect(block('UserPrefsInput')).not.toContain('smsOptInAt');
  });

  it('adds familyTag, familyKind and peo-free work fields to UserProfile only (not the input)', () => {
    const profile = block('UserProfile');
    expect(profile).toContain('familyTag: String');
    expect(profile).toContain('familyKind: String');
    const input = block('UpsertMyProfileInput');
    for (const f of ['familyTag', 'familyKind', 'orgCode', 'programTrack', 'peoId']) {
      expect(input).not.toContain(f);
    }
  });

  // Checked against the .ts source: the committed api-stack.js is a stale tsc artifact (see refundEncounterAdmin above).
  const wired = [
    ['Query', 'listMyAssessments'], ['Query', 'listMyWorkPoints'], ['Query', 'listMyWorkRewards'],
    ['Query', 'listWorkRewardQueue'], ['Mutation', 'fulfillWorkReward'],
  ];
  wired.forEach(([typeName, fieldName]) => {
    it(`api-stack.ts wires ${typeName}.${fieldName}`, () => {
      const src = read('../lib/api-stack.ts');
      expect(src).toMatch(new RegExp(`'${typeName}', '${fieldName}', ds\\w+, '${fieldName}\\.js'`));
    });
  });

  it('employee read resolvers key on ctx.identity.sub only', () => {
    for (const f of ['listMyAssessments', 'listMyWorkPoints', 'listMyWorkRewards']) {
      const src = read(`../resolvers/${f}.js`);
      expect(src, f).toContain('ctx.identity.sub');
      expect(src, f).not.toMatch(/ctx\.args\.userId|ctx\.arguments\.userId/);
    }
  });

  it('admin resolvers check isAdmin before touching the table', () => {
    for (const f of ['listWorkRewardQueue', 'fulfillWorkReward']) {
      const src = read(`../resolvers/${f}.js`);
      expect(src, f).toMatch(/function isAdmin\(ctx\)/);
      expect(src, f).toMatch(/if \(!isAdmin\(ctx\)\) util\.unauthorized\(\)/);
    }
  });

  it('upsertMyProfile stamps smsOptInAt server-side', () => {
    const src = read('../resolvers/upsertMyProfile.js');
    expect(src).toContain('smsOptInAt');
    expect(src).toContain('util.time.nowISO8601()');
  });

  describe('upsertMyProfile prefs merge', () => {
    const load = async () => {
      const src = read('../resolvers/upsertMyProfile.js')
        .replace("import { util } from '@aws-appsync/utils';", 'const util = globalThis.__util;');
      return (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))) as any;
    };
    const run = async (prefs: any, prev?: boolean) => {
      (globalThis as any).__util = {
        time: { nowISO8601: () => 'NOW' },
        dynamodb: { toMapValues: (o: any) => o },
        error: (msg: string, type: string) => { throw Object.assign(new Error(msg), { errorType: type }); },
      };
      const m = await load();
      return m.request({ identity: { sub: 's', claims: { email: 'e@x.co' } }, args: { input: { prefs } }, stash: { prevSmsOptIn: prev } }).update;
    };

    it('sets individual prefs.* paths instead of replacing the map', async () => {
      const u = await run({ smsOptIn: true, smsReminderHour: 9 }, false);
      expect(u.expression).toContain('#prefs.#p_smsOptIn = :p_smsOptIn');
      expect(u.expression).toContain('#prefs.#p_smsReminderHour = :p_smsReminderHour');
      expect(u.expression).not.toMatch(/SET [^,]*#prefs = /);
      expect(u.expressionNames['#prefs']).toBe('prefs');
    });

    it('stamps smsOptInAt only when smsOptIn flips to true', async () => {
      const flip = await run({ smsOptIn: true }, false);
      expect(flip.expression).toContain('#prefs.#smsOptInAt = :smsOptInAt');
      const already = await run({ smsOptIn: true }, true);
      expect(already.expression).not.toContain(':smsOptInAt');
    });

    it('removes smsOptInAt when smsOptIn is false and never accepts a client stamp', async () => {
      const off = await run({ smsOptIn: false, smsOptInAt: 'FORGED' }, true);
      expect(off.expression).toContain('REMOVE #prefs.#smsOptInAt');
      expect(JSON.stringify(off.expressionValues)).not.toContain('FORGED');
    });

    it('declares #prefs only when a prefs path is used (DynamoDB rejects unused names)', async () => {
      const u = await run({}, false);
      expect(u.expressionNames['#prefs']).toBeUndefined();
      expect(u.expression).not.toContain('#prefs');
    });

    describe('board prefs (showOnBoard, boardName)', () => {
      it('passes showOnBoard booleans through as a prefs path', async () => {
        const on = await run({ showOnBoard: true }, false);
        expect(on.expression).toContain('#prefs.#p_showOnBoard = :p_showOnBoard');
        expect(on.expressionValues[':p_showOnBoard']).toBe(true);
        const off = await run({ showOnBoard: false }, false);
        expect(off.expressionValues[':p_showOnBoard']).toBe(false);
      });

      it('ignores a non-boolean showOnBoard', async () => {
        for (const bad of ['yes', 1, {}, []]) {
          const u = await run({ showOnBoard: bad }, false);
          expect(u.expression).not.toContain('showOnBoard');
          expect(u.expressionValues[':p_showOnBoard']).toBeUndefined();
        }
      });

      it('sanitizes boardName: trim, collapse spaces, letters/space/. \'- only, max 24', async () => {
        const val = async (n: any) => (await run({ boardName: n }, false)).expressionValues[':p_boardName'];
        expect(await val('  Mary  Jo!! ')).toBe('Mary Jo');
        expect(await val('a'.repeat(30))).toBe('a'.repeat(24));
        expect(await val('<b>')).toBe('b');
        expect(await val("Mary J. O'Neil-Smith")).toBe("Mary J. O'Neil-Smith");
      });

      it('leaves boardName unset when it sanitizes to empty', async () => {
        for (const n of ['', '   ', '!!!', '123']) {
          const u = await run({ boardName: n }, false);
          expect(u.expression).not.toContain('boardName');
          expect(u.expressionValues[':p_boardName']).toBeUndefined();
        }
      });

      describe('rude-word filter on boardName', () => {
        const attempt = async (n: string) => {
          try { await run({ showOnBoard: true, boardName: n }, false); return null; } catch (e: any) { return e; }
        };
        it('rejects profanity and slurs, incl. spaced/dotted/mixed-case evasions', async () => {
          for (const bad of ['Fuck', 'F u c k', 's.h.i.t', 'BiTcH', 'Big Cunt', 'n-i-g-g-a', 'Ass', 'a.s.s hole', 'Hot Tits', 'Nazi', 'Piss Off', 'Wanker Bob', 'Mr Penis', 'Jizz', 'Dildo Dan', 'Slutty', 'Retard']) {
            const e = await attempt(bad);
            expect(e, bad).not.toBeNull();
            expect(e.message).toBe('Please choose a different name for the board.');
            expect(e.errorType).toBe('BoardNameNotAllowed');
          }
        });
        it('does not reject innocent names (no Scunthorpe problem)', async () => {
          for (const ok of ['Cassandra', 'Dick', 'Dick Van', 'Hancock', 'Scunthorpe', 'Essex', 'Glasser', 'Matsushita', 'Assunta', 'Butterfield', 'Wang', 'Cockburn', 'Hitchcock', 'Titus', 'Sussex', 'Bassett', 'Analise', 'Dickens', 'Kuntz', 'Weiner', 'Mary Jo', "O'Neil-Smith", 'Shelly', 'Hellen', 'Sam P.']) {
            expect(await attempt(ok), ok).toBeNull();
          }
        });
        it('writes nothing when blocked', async () => {
          const e = await attempt('Fuck');
          expect(e).not.toBeNull();
        });
      });

      it('leaves unrelated prefs untouched alongside the board prefs', async () => {
        const u = await run({ smsOptIn: true, smsReminderHour: 9, showOnBoard: true, boardName: 'Mary' }, false);
        expect(u.expression).toContain('#prefs.#p_smsOptIn = :p_smsOptIn');
        expect(u.expression).toContain('#prefs.#p_smsReminderHour = :p_smsReminderHour');
        expect(u.expressionValues[':p_smsReminderHour']).toBe(9);
        expect(u.expression).toContain('#prefs.#smsOptInAt = :smsOptInAt');
      });
    });

    it('uses no statement the APPSYNC_JS runtime rejects (continue, while, try, throw)', () => {
      for (const f of ['upsertMyProfile.js', 'upsertMyProfile.prefs.js', 'getMyWorkRewardPlan.user.js', 'getMyWorkRewardPlan.org.js',
        'listMyAssessments.js', 'listMyWorkPoints.js', 'listMyWorkRewards.js', 'listWorkRewardQueue.js', 'fulfillWorkReward.js']) {
        const src = read(`../resolvers/${f}`).replace(/\/\/.*$/gm, '');
        expect(src, f).not.toMatch(/\bcontinue\b|\bwhile\s*\(|\btry\s*\{|\bthrow\b/);
      }
    });

    it('is wired as a pipeline that first ensures the prefs map exists', () => {
      const stack = read('../lib/api-stack.ts');
      expect(stack).toContain("code('upsertMyProfile.prefs.js')");
      expect(read('../resolvers/upsertMyProfile.prefs.js')).toContain('if_not_exists(#prefs');
    });
  });

  describe('getMyWorkRewardPlan', () => {
    it('is a cognito Query returning WorkRewardPlan', () => {
      const schema = read('../../appsync/schema.graphql');
      expect(schema).toMatch(/getMyWorkRewardPlan: WorkRewardPlan @aws_cognito_user_pools/);
    });
    it('has a pipeline resolver and a WorkOrg data source', () => {
      // Source check: the committed api-stack.js is a stale tsc artifact (see refundEncounterAdmin wiring).
      const stack = read('../lib/api-stack.ts');
      expect(stack).toMatch(/fieldName: 'getMyWorkRewardPlan'/);
      expect(stack).toContain("pipelineConfig: [planUserFn, planOrgFn]");
      expect(stack).toContain("addDynamoDbDataSource('WorkOrgDS'");
      expect(read('../lib/data-stack.ts')).toContain('fromTableName(this, "WorkOrg", "WorkOrg")');
    });
    it('reads only the caller\'s org and exposes no per-member fields', () => {
      const u = read('../resolvers/getMyWorkRewardPlan.user.js');
      expect(u).toContain('ctx.identity.sub');
      expect(u).toMatch(/familyTag/);
      const o = read('../resolvers/getMyWorkRewardPlan.org.js');
      expect(o).toContain('ctx.stash.orgCode');
      expect(o).not.toMatch(/deliverTo|email|phone/);
    });
  });

  it('imports the new tables by name in data-stack.ts', () => {
    const src = read('../lib/data-stack.ts');
    for (const t of ['AssessmentHistory', 'WorkPoints']) {
      expect(src).toContain(`fromTableName(this, "${t}", "${t}")`);
    }
    expect(src).toMatch(/fromTableAttributes\(this, "WorkRewards", \{\s*tableName: "WorkRewards",\s*grantIndexPermissions: true/);
  });

  it('the WorkRewards data source may query the byUser / byStatus GSIs', async () => {
    // Import the .ts sources explicitly: the committed lib/*.js files are stale tsc artifacts.
    const { ApiStack: ApiStackTs } = await import('../lib/api-stack.ts');
    const { DataStack } = await import('../lib/data-stack.ts');
    const app = new App();
    const data = new DataStack(app, 'TestDataStackGsi');
    const t = Template.fromStack(new ApiStackTs(app, 'TestApiStackGsi', { workRewardsTable: data.workRewardsTable }));
    const policies = JSON.stringify(t.findResources('AWS::IAM::Policy'));
    expect(policies).toMatch(/table\/WorkRewards\/index\/\*/);
  });

  it('recordAdherence allows the symptom vitals and the work Move tap', () => {
    const src = read('../resolvers/recordAdherence.js');
    for (const id of ['measure-hot-flashes', 'measure-night-wakes', 'work-move-done']) expect(src).toContain(`'${id}': true`);
  });

  it('recordAdherence allows lesson-01 to lesson-18 and nothing past it', () => {
    const src = read('../resolvers/recordAdherence.js');
    for (let i = 1; i <= 18; i++) {
      expect(src).toContain(`'lesson-${String(i).padStart(2, '0')}': true`);
    }
    expect(src).not.toContain("'lesson-19'");
    expect(src).not.toContain("'lesson-00'");
  });
});
