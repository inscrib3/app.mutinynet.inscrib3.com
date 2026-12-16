type PairPool = { baseAssetId: string; quoteAssetId: string; lifecycle: 'active' | 'withdraw-only' | 'closed' }

export function isSamePair(pool: PairPool, firstAssetId: string, secondAssetId: string): boolean {
  const assets = [pool.baseAssetId, pool.quoteAssetId]
  return assets.includes(firstAssetId) && assets.includes(secondAssetId)
}

export function activePoolForPair<T extends PairPool>(pools: readonly T[], firstAssetId: string, secondAssetId: string): T | undefined {
  return pools.find((pool) => pool.lifecycle === 'active' && isSamePair(pool, firstAssetId, secondAssetId))
}
