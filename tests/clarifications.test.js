import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClarificationResponsesText,
  countAnsweredQuestions,
  formatAnswerText,
  getAnswerStatus,
} from '../src/lib/clarifications.js';
import { cleanAnalysis, inferAnswerType } from '../src/lib/server/analysis.js';

const priorityLabel = {
  estimate: 'Blocks estimate',
  build: 'Blocks build',
  later: 'Can safely wait',
};

test('classifies empty short-text as unanswered and Not decided yet as undecided', () => {
  assert.equal(getAnswerStatus(''), 'unanswered');
  assert.equal(getAnswerStatus('   '), 'unanswered');
  assert.equal(formatAnswerText('   '), '[Unanswered]');

  assert.equal(getAnswerStatus('Not decided yet'), 'undecided');
  assert.equal(formatAnswerText('Not decided yet'), 'Not decided yet');

  assert.equal(getAnswerStatus('  Yes  '), 'answered');
  assert.equal(formatAnswerText('  Yes  '), 'Yes');
});

test('counts answered, undecided, and unanswered questions accurately', () => {
  const questions = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }];
  const summary = countAnsweredQuestions(questions, {
    q1: 'Yes',
    q2: 'Not decided yet',
    q3: '   ',
  });
  assert.deepEqual(summary, { answered: 1, undecided: 1, unanswered: 2, total: 4 });
});

test('builds client-ready responses grouped by priority and marks unanswered items', () => {
  const questions = [
    { id: 'q3', question: 'When will you send photos?', priority: 'later' },
    { id: 'q1', question: 'Do you need online ordering?', priority: 'estimate' },
    { id: 'q2', question: 'Which contact method should appear?', priority: 'build' },
  ];
  const text = buildClarificationResponsesText(questions, {
    q1: 'No',
    q2: 'Not decided yet',
    q3: '   ',
  }, priorityLabel);

  const estimateIndex = text.indexOf('BLOCKS ESTIMATE');
  const buildIndex = text.indexOf('BLOCKS BUILD');
  const laterIndex = text.indexOf('CAN SAFELY WAIT');

  assert.ok(estimateIndex !== -1 && buildIndex !== -1 && laterIndex !== -1);
  assert.ok(estimateIndex < buildIndex && buildIndex < laterIndex);
  assert.match(text, /Answer: No/);
  assert.match(text, /Answer: Not decided yet/);
  assert.match(text, /Answer: \[Unanswered\]/);
});

test('handles empty clarification question list gracefully', () => {
  assert.equal(buildClarificationResponsesText([], {}, priorityLabel), 'No clarification questions.');
});

test('normalizes choice options and falls back to short_text when no suitable options exist', () => {
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [],
    unclear: [],
    missing: [],
    vagueTerms: [],
    brief: {},
    deliverables: [],
    clientQuestions: [
      {
        question: 'Which pages should be included?',
        priority: 'estimate',
        reason: 'Page count drives the quote.',
        answerType: 'choice',
        options: ['Menu + Contact', 'Full multi-page site', 'Not decided yet'],
      },
      {
        question: 'What is your target launch date?',
        priority: 'estimate',
        reason: 'Timeline affects scheduling.',
        answerType: 'choice',
        options: ['Only one option'],
      },
    ],
  }, 'Need a bakery website.');

  assert.equal(result.clientQuestions[0].answerType, 'choice');
  assert.deepEqual(result.clientQuestions[0].options, ['Menu + Contact', 'Full multi-page site', 'Not decided yet']);
  assert.equal(result.clientQuestions[1].answerType, 'short_text');
  assert.deepEqual(result.clientQuestions[1].options, []);
});

test('deduplicates semantically similar questions across sources while keeping distinct ones', () => {
  const source = 'I need a modern, premium bakery website. I will send photos later.';
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [],
    unclear: [{
      text: 'Photo delivery timing',
      quote: 'send photos later',
      reason: 'No exact date provided.',
      question: 'When will you send the bakery photos?',
      priority: 'later',
      priorityReason: 'Build can begin with placeholders.',
    }],
    missing: [{
      field: 'Budget',
      whyItMatters: 'Shapes scope.',
      question: 'Do you have a target budget or price range in mind?',
      priority: 'estimate',
      priorityReason: 'Cannot size proposal without budget.',
    }],
    vagueTerms: [
      {
        term: 'modern',
        quote: 'modern',
        why: 'Subjective style.',
        question: 'Could you share 2-3 modern websites you like as references?',
        priority: 'build',
        priorityReason: 'Guides visual direction.',
      },
      {
        term: 'premium',
        quote: 'premium',
        why: 'Subjective quality expectation.',
        question: 'What does a premium look and feel mean to you?',
        priority: 'build',
        priorityReason: 'Aligns design expectations.',
      },
    ],
    brief: {},
    deliverables: [],
    clientQuestions: [
      {
        question: 'What is your budget range for this website?',
        priority: 'estimate',
        reason: 'Needed to scope the quote.',
        answerType: 'short_text',
        options: [],
      },
      {
        question: 'How would you prefer to handle payments?',
        priority: 'estimate',
        reason: 'Determines checkout integration.',
        answerType: 'choice',
        options: ['Card / Stripe', 'PayPal', 'Bank transfer'],
      },
    ],
  }, source);

  const budgetQuestions = result.clientQuestions.filter((q) => q.question.toLowerCase().includes('budget'));
  assert.equal(budgetQuestions.length, 1);
  assert.equal(result.clientQuestions.length, 4);
  assert.equal(result.clientQuestions[0].priority, 'estimate');
  assert.equal(result.clientQuestions[result.clientQuestions.length - 1].priority, 'later');
});

test('assigns short_text to open-ended questions and yes_no only to genuinely binary questions', () => {
  assert.equal(inferAnswerType('Can you tell me your budget range?'), 'short_text');
  assert.equal(inferAnswerType('Do you have a specific budget in mind?'), 'short_text');
  assert.equal(inferAnswerType('Could you list any additional pages you need?'), 'short_text');
  assert.equal(inferAnswerType('Could you share 2-3 premium websites you like?'), 'short_text');
  assert.equal(inferAnswerType('What does modern design mean for your brand?'), 'short_text');
  assert.equal(inferAnswerType('Who will write the website copy and supply the photos?'), 'short_text');
  assert.equal(inferAnswerType('Will you provide all the text and photos yourself?'), 'yes_no');

  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [],
    unclear: [],
    missing: [],
    vagueTerms: [],
    brief: {},
    deliverables: [],
    clientQuestions: [
      {
        question: 'Could you share 2-3 premium design references?',
        priority: 'build',
        reason: 'Guides visual direction.',
        answerType: 'yes_no',
        options: [],
      },
    ],
  }, 'Need a premium website.');

  assert.equal(result.clientQuestions[0].answerType, 'short_text');
});

test('consolidates overlapping bakery decision topics while keeping payment and budget separate', () => {
  const source = 'I need a modern, premium bakery website with cake ordering, menu, and contact page.';
  const result = cleanAnalysis({
    summary: 'Draft ready.',
    confirmed: [],
    unclear: [],
    missing: [
      {
        field: 'Domain and hosting',
        whyItMatters: 'Needed for launch.',
        question: 'Do you already have a domain and hosting?',
        priority: 'build',
        priorityReason: 'Required for deployment.',
      },
      {
        field: 'Cake ordering details',
        whyItMatters: 'Affects scope.',
        question: 'What ordering details do customers need for cake orders?',
        priority: 'estimate',
        priorityReason: 'Changes e-commerce complexity.',
      },
    ],
    vagueTerms: [],
    inferred: [],
    recommended: [],
    brief: {},
    deliverables: [],
    suggestedAcceptanceCriteria: [],
    clientQuestions: [
      {
        question: 'Could you share premium design references you like?',
        priority: 'build',
        reason: 'Guides visual direction.',
        answerType: 'short_text',
        options: [],
      },
      {
        question: 'Do you have existing brand guidelines or visual style references?',
        priority: 'build',
        reason: 'Ensures consistent branding.',
        answerType: 'short_text',
        options: [],
      },
      {
        question: 'Do you need online cake ordering options?',
        priority: 'estimate',
        reason: 'Determines ordering workflow.',
        answerType: 'yes_no',
        options: [],
      },
      {
        question: 'Do you have a preferred website platform or hosting setup?',
        priority: 'build',
        reason: 'Guides technical stack.',
        answerType: 'short_text',
        options: [],
      },
      {
        question: 'How would you prefer to accept payments?',
        priority: 'estimate',
        reason: 'Determines payment integration.',
        answerType: 'choice',
        options: ['Card / Stripe', 'PayPal', 'Cash on pickup'],
      },
      {
        question: 'What is your target budget range?',
        priority: 'estimate',
        reason: 'Shapes overall scope.',
        answerType: 'short_text',
        options: [],
      },
    ],
  }, source);

  assert.equal(result.clientQuestions.length, 5);
  assert.equal(result.clientQuestions.some((q) => /payment/i.test(q.question)), true);
  assert.equal(result.clientQuestions.some((q) => /budget/i.test(q.question)), true);
});
