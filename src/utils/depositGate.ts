/**
 * Minimum approved deposit gate required before entering games.
 */

export const MIN_GAME_ENTRY_DEPOSIT = 100;

export interface DepositRequestLike {
  requestType: 'deposit' | 'withdraw';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface TransactionLike {
  txType: string;
  amount: number;
  status: 'completed' | 'pending' | 'rejected';
}

export function computeApprovedDepositedTotal(params: {
  walletRequests: readonly DepositRequestLike[];
  transactions: readonly TransactionLike[];
}): number {
  let approvedReqTotal = 0;
  for (const r of params.walletRequests) {
    if (r.requestType === 'deposit' && r.status === 'approved') {
      approvedReqTotal += Math.max(0, Number(r.amount) || 0);
    }
  }

  let completedTxTotal = 0;
  for (const tx of params.transactions) {
    if (tx.txType === 'deposit' && tx.status === 'completed') {
      completedTxTotal += Math.max(0, Number(tx.amount) || 0);
    }
  }

  return Math.round(Math.max(approvedReqTotal, completedTxTotal));
}

export function hasPendingDeposit(walletRequests: readonly DepositRequestLike[]): boolean {
  return walletRequests.some((r) => r.requestType === 'deposit' && r.status === 'pending');
}

export interface GameEntryEligibility {
  allowed: boolean;
  totalDeposited: number;
  minDeposit: number;
  remaining: number;
}

export function checkGameEntryEligibility(params: {
  isAdmin: boolean;
  totalApprovedDeposited: number;
  minDeposit?: number;
}): GameEntryEligibility {
  const minDeposit = Math.max(1, Number(params.minDeposit) || MIN_GAME_ENTRY_DEPOSIT);
  const totalDeposited = Math.max(0, Math.round(Number(params.totalApprovedDeposited) || 0));

  if (params.isAdmin) {
    return {
      allowed: true,
      totalDeposited,
      minDeposit,
      remaining: 0,
    };
  }

  const allowed = totalDeposited >= minDeposit;
  return {
    allowed,
    totalDeposited,
    minDeposit,
    remaining: Math.max(0, minDeposit - totalDeposited),
  };
}
