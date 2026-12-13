import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyQuote } from '../src/lib/quoteLock.js';

test('accepts an exact quotation', () => {
  assert.equal(verifyQuote('Build a contact page for my bakery.', 'contact page'), true);
});

test('normalises whitespace differences', () => {
  assert.equal(verifyQuote('Build a modern   website\nfor my bakery.', 'modern website for my bakery'), true);
});

test('normalises case differences', () => {
  assert.equal(verifyQuote('Launch the WEBSITE in June.', 'website'), true);
});

test('rejects fabricated quotation', () => {
  assert.equal(verifyQuote('Build a contact page.', 'Build an online store'), false);
});

test('rejects empty quotation', () => {
  assert.equal(verifyQuote('Build a contact page.', '  '), false);
});

test('rejects a quote that only matches inside a longer word', () => {
  assert.equal(verifyQuote('Build a website.', 'site'), false);
});

test('rejects when source is empty', () => {
  assert.equal(verifyQuote('', 'website'), false);
});
