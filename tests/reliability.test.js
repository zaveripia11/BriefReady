import test from 'node:test';
import assert from 'node:assert/strict';
import { detectContradictions, evaluateReliability } from '../src/lib/reliability.js';
import { cleanAnalysis } from '../src/lib/server/analysis.js';

const baseBrief = {
  projectOverview: 'Bakery website',
  purpose: 'Attract local customers',
  pages: 'Menu, Contact',
  features: 'To be confirmed',
  contentResponsibilities: 'To be confirmed',
  deadline: 'To be confirmed',
  budget: 'To be confirmed',
  constraints: 'To be confirmed',
  acceptanceCriteria: 'To be confirmed',
  deliverables: 'To be confirmed',
};

test('detects conflicting deadlines with verbatim quotes and high severity', () => {
  const source = 'I need the bakery website to launch ASAP. Actually there is no rush, take your time.';
  const contradictions = detectContradictions(source);
  assert.equal(contradictions.length, 1);
  assert.equal(contradictions[0].topic, 'deadline');
  assert.equal(contradictions[0].severity, 'high');
  assert.match(contradictions[0].statementA.quote, /launch ASAP/i);
  assert.match(contradictions[0].statementB.quote, /no rush/i);
  assert.ok(contradictions[0].question.length > 0);
});

test('detects conflicting budgets without dropping either figure', () => {
  const source = 'My max budget is $800 for the whole site. Later we can allocate a budget of $4,500.';
  const contradictions = detectContradictions(source);
  assert.equal(contradictions.length, 1);
  assert.equal(contradictions[0].topic, 'budget');
  assert.equal(contradictions[0].severity, 'high');
  assert.match(contradictions[0].statementA.quote, /\$800/);
  assert.match(contradictions[0].statementB.quote, /\$4,500/);
});

test('detects conflicting feature requirements', () => {
  const source = 'Customers need online ordering for cakes. Keep it informational only with no checkout.';
  const contradictions = detectContradictions(source);
  assert.equal(contradictions.length, 1);
  assert.equal(contradictions[0].topic, 'features');
  assert.equal(contradictions[0].severity, 'high');
  assert.match(contradictions[0].statementA.quote, /online ordering/i);
  assert.match(contradictions[0].statementB.quote, /no checkout/i);
});

test('does not flag compatible statements or ordinary missing info as contradictions', () => {
  const source = 'I need a modern website for my bakery. Add a menu and contact page. Accept card and cash. I will send you some pictures later.';
  const contradictions = detectContradictions(source);
  assert.equal(contradictions.length, 0);
});

test('classifies verified, inferred, unverified, and conflicted requirements separately from triage priority', () => {
  const source = 'Build a menu page. Launch ASAP. No rush on the launch.';
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [
      { text: 'Menu page', quote: 'menu page' },
      { text: 'Launch ASAP', quote: 'Launch ASAP' },
      { text: 'Customer loyalty app', quote: 'loyalty app' },
    ],
    unclear: [],
    missing: [],
    vagueTerms: [],
    inferred: [{ text: 'Contact details may be needed', basis: 'Common site pattern.' }],
    recommended: [],
    brief: baseBrief,
    deliverables: [],
    clientQuestions: [],
  }, source);

  assert.equal(result.contradictions.length, 1);
  assert.equal(result.confirmed[0].reliability, 'verified');
const conflictedItem = result.unclear.find(
  (u) => u.text === 'Launch ASAP'
);
assert.ok(conflictedItem);
assert.equal(conflictedItem.reliability, 'conflicted');  assert.equal(result.inferred[0].reliability, 'inferred');

  const unverifiedItem = result.unclear.find((u) => u.text === 'Customer loyalty app');
  assert.ok(unverifiedItem);
  assert.equal(unverifiedItem.sourceVerified, false);
  assert.equal(unverifiedItem.reliability, 'unverified');
  assert.ok(['estimate', 'build', 'later'].includes(unverifiedItem.priority));
});

test('retains original conflicting statements and quotes when evaluating reliability', () => {
  const source = 'We need a single-page site. Please build 5 separate pages for menu, about, gallery, blog, and contact.';
  const contradictions = detectContradictions(source);
  assert.equal(contradictions.length, 1);
  const { statementA, statementB } = contradictions[0];
  assert.ok(source.includes(statementA.quote));
  assert.ok(source.includes(statementB.quote));

  const evaluated = evaluateReliability({
    confirmed: [{ id: 'c1', text: 'Single-page site', quote: 'single-page site', sourceVerified: true }],
    unclear: [],
    inferred: [],
    contradictions,
  });
assert.equal(evaluated.confirmed.length, 0);
assert.equal(evaluated.unclear[0].reliability, 'conflicted');  assert.equal(evaluated.reliabilitySummary.conflicted, 1);
  assert.ok(source.includes(statementA.quote));
  assert.ok(source.includes(statementB.quote));
});
