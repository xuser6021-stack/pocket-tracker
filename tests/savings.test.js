import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyRemaining,
  calculateAutomaticSavings,
  calculateSavingsBalance,
  reconcileDailySavings,
  calculateSavingsSummary,
  validateSavingsWithdrawal,
  calculateShortfall,
} from '../src/lib/savings.js';

test('daily remaining and automatic savings are derived separately', () => {
  const day = { received: 200, expenses: [{ amount: 150, id: '1', note: '', category: 'other', timestamp: '2026-08-09T00:00:00.000Z' }] };
  assert.equal(calculateDailyRemaining(day), 50);
  assert.equal(calculateAutomaticSavings(day), 50);
  assert.equal(calculateShortfall(day), 0);
});

test('overspending creates a shortfall without changing the daily expense total', () => {
  const day = { received: 150, expenses: [{ amount: 200, id: '1', note: '', category: 'other', timestamp: '2026-08-09T00:00:00.000Z' }] };
  assert.equal(calculateDailyRemaining(day), -50);
  assert.equal(calculateAutomaticSavings(day), 0);
  assert.equal(calculateShortfall(day), 50);
});

test('savings balance and summaries are calculated from transactions', () => {
  const transactions = [
    { id: '1', type: 'automatic', amount: 50, date: '2026-08-09', sourceDay: '2026-08-09', description: 'Automatic daily saving', createdAt: '2026-08-09T00:00:00.000Z' },
    { id: '2', type: 'deposit', amount: 100, date: '2026-08-10', description: 'Added to savings', createdAt: '2026-08-10T00:00:00.000Z' },
    { id: '3', type: 'withdrawal', amount: 30, date: '2026-08-11', description: 'Emergency', createdAt: '2026-08-11T00:00:00.000Z' },
  ];
  assert.equal(calculateSavingsBalance(transactions), 120);
  assert.deepEqual(calculateSavingsSummary(transactions, ['2026-08-09', '2026-08-10', '2026-08-11']), {
    automaticSavings: 50,
    manualDeposits: 100,
    withdrawals: 30,
    netChange: 120,
  });
});

test('reconcileDailySavings updates an existing automatic transaction instead of creating a duplicate', () => {
  const transactions = [
    { id: 'a', type: 'automatic', amount: 50, date: '2026-08-09', sourceDay: '2026-08-09', description: 'Automatic daily saving', createdAt: '2026-08-09T00:00:00.000Z' },
  ];
  const next = reconcileDailySavings(transactions, '2026-08-09', { received: 500, expenses: [{ amount: 400, id: '1', note: '', category: 'other', timestamp: '2026-08-09T00:00:00.000Z' }] }, () => 'new-id', () => '2026-08-09T01:00:00.000Z');
  assert.equal(next.length, 1);
  assert.equal(next[0].amount, 100);
  assert.equal(next[0].id, 'a');
});

test('manual withdrawal validation rejects invalid or over-limit values', () => {
  assert.equal(validateSavingsWithdrawal('', 100), 'Enter a valid amount');
  assert.equal(validateSavingsWithdrawal(0, 100), 'Enter an amount greater than zero');
  assert.equal(validateSavingsWithdrawal(150, 100), 'You only have ₹100 available in savings.');
  assert.equal(validateSavingsWithdrawal(30, 100), null);
});
