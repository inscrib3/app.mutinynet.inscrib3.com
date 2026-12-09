import type { ActivitySearch } from './form-validation'

export type PoolActivityFilter = { kind: 'all' } | { kind: 'mine' } | { kind: 'search'; search: ActivitySearch }
export const ALL_POOL_ACTIVITY: PoolActivityFilter = { kind: 'all' }
export const POOL_ACTIVITY_SECTION = 'activity'
