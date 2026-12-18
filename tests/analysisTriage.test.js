import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThinkingConfig, cleanAnalysis } from '../src/lib/server/analysis.js';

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

test('preserves triage priority and priorityReason across unclear, missing, and vagueTerms', () => {
  const source = 'I need a modern bakery website with a menu and contact page. I will send photos later.';
  const result = cleanAnalysis({
    summary: 'Draft review ready.',
    confirmed: [{ text: 'Menu and contact page', quote: 'menu and contact page' }],
    unclear: [{
      text: 'Photo delivery timing',
      quote: 'send photos later',
      reason: 'No exact date is given for photo handoff.',
      question: 'When will you send the bakery photos?',
      priority: 'later',
      priorityReason: 'Layout and build can start with placeholders before final photos arrive.',
    }],
    missing: [{
      field: 'Budget range',
      whyItMatters: 'Determines scope and level of customisation.',
      question: 'What budget range are you working within?',
      priority: 'estimate',
      priorityReason: 'Cannot size the proposal or recommend an approach without a budget range.',
    }],
    vagueTerms: [{
      term: 'modern',
      quote: 'modern',
      why: 'Visual style expectations vary widely.',
      question: 'Can you share 2-3 websites whose style you like?',
      priority: 'build',
      priorityReason: 'Needed to establish visual direction before design and build begin.',
    }],
    brief: baseBrief,
    deliverables: ['Menu page', 'Contact page'],
    clientQuestions: [],
  }, source);

  assert.equal(result.unclear[0].priority, 'later');
  assert.match(result.unclear[0].priorityReason, /placeholders/);
  assert.equal(result.missing[0].priority, 'estimate');
  assert.match(result.missing[0].priorityReason, /proposal/);
  assert.equal(result.vagueTerms[0].priority, 'build');
  assert.match(result.vagueTerms[0].priorityReason, /visual direction/);
  assert.equal(result.clientQuestions.length, 3);
});

test('Quote-Lock failures infer priority from project impact instead of forcing build', () => {
  const source = 'I need a website for my bakery.';
  const result = cleanAnalysis({
    summary: 'Draft review ready.',
    confirmed: [
      { text: 'Online store with checkout and payment integration', quote: 'online store with checkout' },
      { text: 'Client will supply final product photos later', quote: 'supply final product photos later' },
      { text: 'Custom brand colour palette', quote: 'custom brand colour palette' },
    ],
    unclear: [],
    missing: [],
    vagueTerms: [],
    brief: baseBrief,
    deliverables: [],
    clientQuestions: [],
  }, source);

  assert.equal(result.confirmed.length, 0);
  assert.equal(result.unclear.length, 3);
  assert.equal(result.unclear[0].sourceVerified, false);
  assert.equal(result.unclear[0].priority, 'estimate');
  assert.equal(result.unclear[1].priority, 'later');
  assert.equal(result.unclear[2].priority, 'build');
  result.unclear.forEach((item) => {
    assert.ok(item.priorityReason.length > 0);
    assert.ok(item.question.length > 0);
  });
});

test('deduplicates merged questions across missing, unclear, and vagueTerms', () => {
  const source = 'Make it modern and launch ASAP.';
  const result = cleanAnalysis({
    summary: 'Draft review ready.',
    confirmed: [],
    unclear: [{
      text: 'Target launch timing',
      quote: 'ASAP',
      reason: 'ASAP is subjective.',
      question: 'What is your target launch date?',
      priority: 'estimate',
      priorityReason: 'Timeline urgency affects resourcing and quote.',
    }],
    missing: [{
      field: 'Deadline',
      whyItMatters: 'Affects scheduling.',
      question: 'What is your target launch date?',
      priority: 'estimate',
      priorityReason: 'Needed to estimate delivery schedule.',
    }],
    vagueTerms: [{
      term: 'modern',
      quote: 'modern',
      why: 'Subjective aesthetic term.',
      question: 'Which reference sites feel modern to you?',
      priority: 'build',
      priorityReason: 'Guides design direction before implementation.',
    }],
    brief: baseBrief,
    deliverables: [],
    clientQuestions: [],
  }, source);

  assert.equal(result.clientQuestions.length, 2);
});

test('selects model-appropriate thinkingConfig', () => {
  assert.deepEqual(buildThinkingConfig('gemini-3.8-flash'), { thinkingConfig: { thinkingLevel: 'LOW' } });
  assert.deepEqual(buildThinkingConfig('gemini-2.5-flash'), { thinkingConfig: { thinkingBudget: 0 } });
  assert.deepEqual(buildThinkingConfig('gemini-2.5-pro'), {});
  assert.deepEqual(buildThinkingConfig('custom-model'), {});
});

test('separates facts from inferred/recommended items and keeps Quote-Lock strict', () => {
  const source = 'I need a website for my bakery with a menu and contact page. I will send pictures later.';
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [
      { text: 'Menu and contact page', quote: 'menu and contact page' },
      { text: 'Mobile-responsive layout', quote: 'mobile responsive' },
    ],
    unclear: [],
    missing: [
      {
        field: 'Product photos',
        whyItMatters: 'Needed before launch.',
        question: 'When will you send the photos?',
        priority: 'build',
        priorityReason: 'Build can use placeholders.',
      },
    ],
    vagueTerms: [],
    inferred: [{ text: 'Contact page includes an inquiry form', basis: 'Common pattern for bakery sites.' }],
    recommended: [{ text: 'Mobile-responsive layout', reason: 'Most local bakery visitors browse on phones.' }],
    brief: { ...baseBrief, acceptanceCriteria: 'To be confirmed' },
    deliverables: ['Menu page', 'Contact page'],
    suggestedAcceptanceCriteria: [
      'Menu displays agreed products and prices.',
      'Contact information works.',
      'Website functions on mobile devices.',
    ],
    clientQuestions: [],
  }, source);

  assert.equal(result.confirmed.length, 1);
  assert.equal(result.confirmed[0].text, 'Menu and contact page');
  assert.equal(result.unclear.some((item) => item.text === 'Mobile-responsive layout' && item.sourceVerified === false), true);
  assert.equal(result.inferred.length, 1);
  assert.equal(result.recommended.length, 1);
  assert.equal(result.missing[0].priority, 'later');
  assert.equal(result.brief.acceptanceCriteria, 'To be confirmed');
  assert.equal(result.suggestedAcceptanceCriteria.length, 3);
});

test('derives inferred, recommended, and suggestedAcceptanceCriteria locally when omitted by Gemini', () => {
  const source = 'I need a modern website for my bakery. Add a menu and contact page. I will send you some pictures later.';
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [{ text: 'Menu and contact page', quote: 'menu and contact page' }],
    unclear: [],
    missing: [],
    vagueTerms: [],
    brief: { ...baseBrief, acceptanceCriteria: 'To be confirmed' },
    deliverables: ['Menu page', 'Contact page'],
    clientQuestions: [],
  }, source);

  assert.ok(result.inferred.some((item) => /contact page/i.test(item.text)));
  assert.ok(result.inferred.some((item) => /placeholder imagery/i.test(item.text)));
  assert.ok(result.recommended.some((item) => /mobile-responsive/i.test(item.text)));
  assert.ok(result.suggestedAcceptanceCriteria.some((item) => /menu displays/i.test(item)));
  assert.ok(result.suggestedAcceptanceCriteria.some((item) => /desktop and mobile/i.test(item)));
});
