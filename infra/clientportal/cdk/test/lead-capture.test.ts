import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { describe, it, expect } from 'vitest';
import { LeadCaptureStack } from '../lib/lead-capture-stack';

describe('LeadCaptureStack', () => {
  function buildTemplate(): Template {
    const app = new App();
    const stack = new LeadCaptureStack(app, 'TestLeadCaptureStack', {});
    return Template.fromStack(stack);
  }

  it('defines the /api/send-app-link route', () => {
    const template = buildTemplate();
    const routes = template.findResources('AWS::ApiGatewayV2::Route');
    const routeKeys = Object.values(routes).map((r: any) => r.Properties?.RouteKey);
    expect(routeKeys).toContain('POST /api/send-app-link');
  });

  it('defines the /api/request-otp route', () => {
    const template = buildTemplate();
    const routes = template.findResources('AWS::ApiGatewayV2::Route');
    const routeKeys = Object.values(routes).map((r: any) => r.Properties?.RouteKey);
    expect(routeKeys).toContain('POST /api/request-otp');
  });

  // The app calls JWT routes on this API (challenge-board, team-board, family-link,
  // weight-season, customer-portal-session). Without these the browser's preflight fails.
  it('lets our own sites make signed-in GET and POST calls', () => {
    const api = Object.values(buildTemplate().findResources('AWS::ApiGatewayV2::Api'))[0] as any;
    const cors = api.Properties.CorsConfiguration;
    expect(cors.AllowMethods).toEqual(expect.arrayContaining(['GET', 'POST', 'OPTIONS']));
    expect(cors.AllowHeaders.map((h: string) => h.toLowerCase())).toEqual(expect.arrayContaining(['content-type', 'authorization']));
    expect(cors.AllowOrigins).toContain('https://app.my4mlife.com');
    expect(cors.AllowOrigins).not.toContain('*');
  });

  it('creates two Lambda functions', () => {
    const template = buildTemplate();
    template.resourceCountIs('AWS::Lambda::Function', 2);
  });

  it('grants Cognito admin permissions to RequestOtpFn', () => {
    const template = buildTemplate();
    const policies = template.findResources('AWS::IAM::Policy');
    const policyDocs = Object.values(policies).map((p: any) => JSON.stringify(p.Properties?.PolicyDocument));
    const hasCognito = policyDocs.some(
      (doc) =>
        doc.includes('cognito-idp:AdminGetUser') &&
        doc.includes('cognito-idp:AdminCreateUser') &&
        doc.includes('cognito-idp:InitiateAuth'),
    );
    expect(hasCognito).toBe(true);
  });

  it('grants dynamodb:UpdateItem on the Contact table to SendAppLinkFn only', () => {
    const template = buildTemplate();
    const policies = template.findResources('AWS::IAM::Policy');
    const withContact = Object.values(policies).filter((p: any) => {
      const d = JSON.stringify(p.Properties?.PolicyDocument);
      return d.includes('dynamodb:UpdateItem') && d.includes('table/Contact');
    });
    expect(withContact).toHaveLength(1);
    expect(JSON.stringify(withContact[0])).toContain('SendAppLinkFn');
  });
});
