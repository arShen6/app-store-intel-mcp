import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppStoreMcpServer, getSampleAppIntel } from '../src/server.js';

test('getSampleAppIntel returns verified developer leads and pain digest without token', () => {
  const sample = getSampleAppIntel();
  assert.equal(sample.sample, true);
  assert.ok(sample.sampleDeveloperLeads.length >= 2);
  assert.equal(sample.samplePainDigest.recordType, 'pain_digest');
});

test('createAppStoreMcpServer initializes cleanly', () => {
  const srv = createAppStoreMcpServer();
  assert.ok(srv);
});
