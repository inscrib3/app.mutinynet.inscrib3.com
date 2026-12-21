import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activePoolForPair, isSamePair, isWithdrawOnly } from './pool-pairs.ts'

const legacy = { id: 'btc-mango', baseAssetId: 'btc', quoteAssetId: 'mango', lifecycle: 'withdraw-only' as const }
const replacement = { id: 'btc-mango-v2', baseAssetId: 'btc', quoteAssetId: 'mango', lifecycle: 'active' as const }
const otherPair = { id: 'btc-hope', baseAssetId: 'btc', quoteAssetId: 'hope', lifecycle: 'active' as const }

test('a pair matches in either asset order', () => {
  assert.equal(isSamePair(legacy, 'mango', 'btc'), true)
  assert.equal(isSamePair(legacy, 'btc', 'hope'), false)
})

test('the replacement of a legacy pool is the active pool on the same pair', () => {
  assert.equal(activePoolForPair([legacy, otherPair, replacement], 'btc', 'mango')?.id, 'btc-mango-v2')
})

test('a legacy pool with no new pool yet has no replacement', () => {
  assert.equal(activePoolForPair([legacy, otherPair], 'btc', 'mango'), undefined)
})

test('a legacy pool is withdraw only until it expires', () => {
  assert.equal(isWithdrawOnly({ lifecycle: 'withdraw-only', withdrawalEnabled: true }), true)
  assert.equal(isWithdrawOnly({ lifecycle: 'withdraw-only', withdrawalEnabled: false }), false)
  assert.equal(isWithdrawOnly({ lifecycle: 'active', withdrawalEnabled: true }), false)
})
