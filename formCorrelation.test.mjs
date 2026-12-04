
import test from 'node:test';
import assert from 'node:assert/strict';

import { createFormSecurityEvent } from './extension/events/formEvents.js';
import { correlateSecurityEvents } from './extension/events/eventCorrelator.js';

const baseForm = {
  tabId: 1,
  pageUrl: 'https://example.com/login',
  action: 'https://example.com',
  method: 'POST',
  hasPasswordField: true,
  hasCreditCardField: false,
  has2FAField: false,
  hasEmailOrUserField: false,
  inputCount: 2,
  hiddenFieldCount: 0,
  hasHttpDestination: true
};

function analyze(form, loginProviders = {}) {
  const event = createFormSecurityEvent(form);

  return correlateSecurityEvents({
    tabId: form.tabId,
    url: form.pageUrl,
    domain: new URL(form.pageUrl).hostname,
    events: [event],
    loginProviders
  });
}

test('Same-origin login does not trigger cross-origin risk', () => {
  const result = analyze(baseForm);

  assert.equal(result.score, 0);
  assert.equal(result.verdict, 'SAFE');
});

test('Unapproved cross-origin login triggers dangerous verdict', () => {
  const result = analyze({
    ...baseForm,
    action: 'https://auth.example.org'
  });

  assert.equal(result.score, 88);
  assert.equal(result.verdict, 'DANGEROUS');
});

test('Approved HTTPS provider does not trigger cross-origin risk', () => {
  const result = analyze({
    ...baseForm,
    action: 'https://auth.example.org'
  }, {
    'https://example.com': ['https://auth.example.org']
  });

  assert.equal(result.score, 0);
  assert.equal(result.verdict, 'SAFE');
});

test('Provider approved for another page is not trusted', () => {
  const result = analyze({
    ...baseForm,
    action: 'https://auth.example.org'
  }, {
    'https://another.example.com': ['https://auth.example.org']
  });

  assert.equal(result.score, 88);
  assert.equal(result.verdict, 'DANGEROUS');
});

test('HTTP provider cannot be approved', () => {
  const result = analyze({
    ...baseForm,
    action: 'http://auth.example.org'
  }, {
    'https://example.com': ['http://auth.example.org']
  });

  assert.equal(result.score, 88);
  assert.equal(result.verdict, 'DANGEROUS');
});

test('Insecure same-origin form triggers high risk', () => {
  const result = analyze({
    ...baseForm,
    pageUrl: 'http://example.com/login',
    action: 'http://example.com'
  });

  assert.equal(result.score, 78);
  assert.equal(result.verdict, 'HIGH_RISK');
});

test('Dialog form does not trigger destination risk', () => {
  const result = analyze({
    ...baseForm,
    action: '',
    method: 'DIALOG',
    hasHttpDestination: false
  });

  assert.equal(result.score, 0);
  assert.equal(result.verdict, 'SAFE');
});

test('Approved provider does not authorize another port', () => {
  const result = analyze({
    ...baseForm,
    action: 'https://auth.example.org:8443'
  }, {
    'https://example.com': ['https://auth.example.org']
  });

  assert.equal(result.score, 88);
  assert.equal(result.verdict, 'DANGEROUS');
});

