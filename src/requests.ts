import { short } from './format'
import type { SwapRequest } from './types'

export interface RequestProgress { status: SwapRequest['status']; fundingTxid?: string; settlementTxid?: string; error?: string }

export interface RequestDescription { title: string; detail: string; transaction?: { label: string; txid: string } }

export function describeRequest(noun: string, request: RequestProgress): RequestDescription {
  const settlement = (label: string) => request.settlementTxid ? { transaction: { label, txid: request.settlementTxid } } : {}
  switch (request.status) {
    case 'settled': return { title: `${noun} complete`, detail: '', ...settlement('Settlement') }
    case 'failed': return { title: `${noun} failed`, detail: request.error ?? 'The request could not be completed.' }
    case 'refunded': return { title: `${noun} refunded`, detail: 'Your funds are back, so you can retry.', ...settlement('Refund') }
    case 'funded':
    case 'sweeping': return { title: `${noun} funded`, detail: 'Waiting for the next pool sweep…' }
    case 'pending-funding': return request.fundingTxid
      ? { title: 'Payment sent, not registered yet', detail: `Payment ${short(request.fundingTxid, 7)} reached the contract, but the server has not registered it. Retry registration; do not pay again.` }
      : { title: `${noun} created`, detail: 'Waiting for the wallet payment…' }
  }
}
