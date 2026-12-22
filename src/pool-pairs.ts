type PairPool = { baseAssetId: string; quoteAssetId: string; lifecycle: 'active' | 'withdraw-only' | 'closed' }

export function isSamePair(pool: PairPool, firstAssetId: string, secondAssetId: string): boolean {
  const assets = [pool.baseAssetId, pool.quoteAssetId]
  return assets.includes(firstAssetId) && assets.includes(secondAssetId)
}

export function activePoolForPair<T extends PairPool>(pools: readonly T[], firstAssetId: string, secondAssetId: string): T | undefined {
  return pools.find((pool) => pool.lifecycle === 'active' && isSamePair(pool, firstAssetId, secondAssetId))
}

// A pool kept only for withdrawals can also expire, and then nobody can withdraw from it any more.
export function isWithdrawOnly(pool: Pick<PairPool, 'lifecycle'> & { withdrawalEnabled: boolean }): boolean {
  return pool.lifecycle === 'withdraw-only' && pool.withdrawalEnabled
}
