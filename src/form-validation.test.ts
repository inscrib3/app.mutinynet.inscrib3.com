import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstFormError, MAX_WALLET_AMOUNT, numericText, parseActivitySearch, parseDisplayAmount, rawAmount, validateAssetForm, validatePoolForm } from './form-validation.ts'

test('parseDisplayAmount converts display units to exact raw integers', () => {
  assert.deepEqual(parseDisplayAmount('1.5', 8), { raw: 150_000_000n })
  assert.deepEqual(parseDisplayAmount('1000', 0), { raw: 1000n })
})

test('parseDisplayAmount rejects invalid input', () => {
  assert.ok('error' in parseDisplayAmount('', 8))
  assert.ok('error' in parseDisplayAmount('abc', 8))
  assert.ok('error' in parseDisplayAmount('1.2.3', 8))
  assert.ok('error' in parseDisplayAmount('1.123456789', 8))
  assert.ok('error' in parseDisplayAmount('0', 8))
  assert.ok('error' in parseDisplayAmount('0.00000000', 8))
  assert.ok('error' in parseDisplayAmount((MAX_WALLET_AMOUNT + 1n).toString(), 0))
})

test('rawAmount returns the raw value or null', () => {
  assert.equal(rawAmount('2.5', 8), 250_000_000n)
  assert.equal(rawAmount('nope', 8), null)
})

test('validateAssetForm accepts a valid asset and rejects bad fields', () => {
  const valid = validateAssetForm({ name: 'Foo', ticker: 'FOO', supply: '1000', decimals: '0', icon: '' })
  assert.deepEqual(valid.valid, { name: 'Foo', ticker: 'FOO', supply: 1000n, decimals: 0 })
  assert.ok('name' in validateAssetForm({ name: '', ticker: 'FOO', supply: '1', decimals: '0', icon: '' }).errors)
  assert.ok('ticker' in validateAssetForm({ name: 'Foo', ticker: 'foo', supply: '1', decimals: '0', icon: '' }).errors)
  assert.ok('decimals' in validateAssetForm({ name: 'Foo', ticker: 'FOO', supply: '1', decimals: '19', icon: '' }).errors)
  assert.ok('icon' in validateAssetForm({ name: 'Foo', ticker: 'FOO', supply: '1', decimals: '0', icon: 'http://x' }).errors)
  assert.ok('supply' in validateAssetForm({ name: 'Foo', ticker: 'FOO', supply: '1.5', decimals: '0', icon: '' }).errors)
})

test('validatePoolForm enforces asset selection and native-base rules', () => {
  const base = { ticker: 'BTC', decimals: 8, balance: 1_000_000n }
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  const errors = validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'btc', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '30' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n },
  ).errors
  assert.ok('quoteAssetId' in errors)
})

test('validatePoolForm flags an existing pair and over-balance reserves', () => {
  const base = { ticker: 'BTC', decimals: 8, balance: 1_000_000n }
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  assert.ok('quoteAssetId' in validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '30' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n, existingPairName: 'BTC / FOO' },
  ).errors)
  assert.ok('quoteAmount' in validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '99999', feeBps: '100', protocolFeeBps: '30' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n },
  ).errors)
})

test('validatePoolForm requires a protocol fee below the total fee', () => {
  const base = { ticker: 'BTC', decimals: 8, balance: 1_000_000n }
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  assert.ok('protocolFeeBps' in validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '20' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n },
  ).errors)
  assert.ok('protocolFeeBps' in validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '100' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n },
  ).errors)
})

test('validatePoolForm accepts a funded pair', () => {
  const base = { ticker: 'BTC', decimals: 8, balance: 1_000_000n }
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  const result = validatePoolForm(
    { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '30' },
    { base, quote, btcBalance: 1_000_000n, creationFeeSats: 10_000n },
  )
  assert.deepEqual(result.valid, { baseAmount: 100_000n, quoteAmount: 100n, feeBps: 100, protocolFeeBps: 30 })
})

test('firstFormError reports the first field in label order', () => {
  type Fields = { name: string; ticker: string; decimals: string }
  assert.equal(firstFormError<Fields>({ ticker: 'Enter a ticker', decimals: 'Whole number' }, { name: 'Name', ticker: 'Ticker', decimals: 'Decimals' }), 'Ticker: Enter a ticker')
  assert.equal(firstFormError<{ name: string }>({}, { name: 'Name' }), null)
})

test('validatePoolForm counts the three carriers a BTC pool bootstrap sends', () => {
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  const form = { baseAssetId: 'btc', quoteAssetId: 'foo', baseAmount: '0.001', quoteAmount: '100', feeBps: '100', protocolFeeBps: '30' }
  const short = { ticker: 'BTC', decimals: 8, balance: 100_000n + 10_000n + 989n }
  const enough = { ticker: 'BTC', decimals: 8, balance: 100_000n + 10_000n + 990n }
  assert.ok('baseAmount' in validatePoolForm(form, { base: short, quote, btcBalance: short.balance, creationFeeSats: 10_000n }).errors)
  assert.ok(validatePoolForm(form, { base: enough, quote, btcBalance: enough.balance, creationFeeSats: 10_000n }).valid)
})

test('validatePoolForm requires BTC for an asset/asset bootstrap', () => {
  const base = { ticker: 'BAR', decimals: 0, balance: 5000n }
  const quote = { ticker: 'FOO', decimals: 0, balance: 5000n }
  const form = { baseAssetId: 'bar', quoteAssetId: 'foo', baseAmount: '100', quoteAmount: '100', feeBps: '100', protocolFeeBps: '30' }
  assert.ok('baseAmount' in validatePoolForm(form, { base, quote, btcBalance: 20_989n, creationFeeSats: 10_000n }).errors)
  assert.ok(validatePoolForm(form, { base, quote, btcBalance: 20_990n, creationFeeSats: 10_000n }).valid)
})

test('numericText keeps digits and one decimal point', () => {
  assert.equal(numericText('12a3', false), '123')
  assert.equal(numericText('1.5', false), '15')
  assert.equal(numericText('abc', true), '')
  assert.equal(numericText('0,25', true), '0.25')
  assert.equal(numericText('1.2.3', true), '1.23')
  assert.equal(numericText('1e5', true), '15')
  assert.equal(numericText('.5', true), '.5')
})

test('parseActivitySearch tells addresses from txid prefixes', () => {
  const address = 'tark1qqcpq7yq3e8hhsx6ml3fud93m7827qggaurtzu3zwsr4a0qs0gf85f0sl3uqwmg4gj2q4egvp0aeulyzj8hudzqkzjeeqkcdt2yytttq7j2etn'
  assert.deepEqual(parseActivitySearch(`  ${address.toUpperCase()} `), { payAddress: address })
  assert.deepEqual(parseActivitySearch('7DEC6A56'), { txid: '7dec6a56' })
  assert.deepEqual(parseActivitySearch('7dec6a56c0f3ab37dfd0efe453150314a627cf15c338965b59a08e21bd41c876'), { txid: '7dec6a56c0f3ab37dfd0efe453150314a627cf15c338965b59a08e21bd41c876' })
  assert.ok('error' in parseActivitySearch('7dec6'))
  assert.ok('error' in parseActivitySearch('7dec6a…41c876'))
  assert.ok('error' in parseActivitySearch(''))
})
