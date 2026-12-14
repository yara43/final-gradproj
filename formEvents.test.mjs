
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFormSecurityEvent } from './extension/events/formEvents.js';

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

test('Same-origin login form', () => {
  const event = createFormSecurityEvent(baseForm);

  assert.equal(event.type, 'CREDENTIAL_FORM_DETECTED');
  assert.equal(event.severity, 'LOW');
  assert.equal(event.actionIsCrossOrigin, false);
});

test('Cross-origin credential form', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    action: 'https://external.example.org'
  });

  assert.equal(event.type, 'CROSS_ORIGIN_FORM_ACTION');
  assert.equal(event.severity, 'CRITICAL');
  assert.equal(event.actionIsCrossOrigin, true);
});

test('Insecure HTTP destination', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    pageUrl: 'http://example.com/login',
    action: 'http://example.com'
  });

  assert.equal(event.type, 'INSECURE_FORM_DETECTED');
  assert.equal(event.severity, 'HIGH');
  assert.equal(event.actionIsInsecure, true);
});

test('Credit card form', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    hasPasswordField: false,
    hasCreditCardField: true
  });

  assert.equal(event.type, 'PAYMENT_FORM_DETECTED');
  assert.equal(event.formType, 'PAYMENT');
});

test('Two-factor authentication form', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    hasPasswordField: false,
    has2FAField: true
  });

  assert.equal(event.type, 'VERIFICATION_CODE_FORM_DETECTED');
  assert.equal(event.formType, 'VERIFICATION_2FA');
});

test('Dialog form without HTTP destination', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    method: 'DIALOG',
    action: '',
    hasHttpDestination: false
  });

  assert.equal(event.actionIsCrossOrigin, false);
  assert.equal(event.actionIsInsecure, false);
  assert.equal(event.actionUrl, '');
});

test('Different subdomain is a different origin', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    action: 'https://auth.example.com'
  });

  assert.equal(event.actionIsCrossOrigin, true);
});

test('Hidden field count is preserved', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    hiddenFieldCount: 7
  });

  assert.equal(event.hiddenFieldCount, 7);
});

test('Destination path and query are not stored', () => {
  const event = createFormSecurityEvent({
    ...baseForm,
    action: 'https://example.com/login?test=123'
  });

  assert.equal(event.actionUrl, 'https://example.com');
});
