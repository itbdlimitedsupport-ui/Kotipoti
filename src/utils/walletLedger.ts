export type WalletRequestType = 'deposit' | 'withdraw';
export type WalletRequestStatus = 'pending' | 'approved' | 'rejected';

export interface WalletReviewDeltaResult {
  allowed: boolean;
  reason?: 'not_pending';
  balanceDelta: number;
  appliedBonus: number;
  appliedTurnover: number;
  shouldCreateTx: boolean;
  txType: 'deposit_request' | 'withdraw_request' | 'admin_adjust';
  txStatus: 'completed' | 'rejected';
  txAmount: number;
  txIdPrefix: string;
}

/**
 * Computes the atomic balance deduction when a user submits a wallet request.
 * Withdrawals deduct immediately upon request submission; deposits wait for admin approval.
 */
export function computeWalletRequestSubmitDelta(params: {
  requestType: WalletRequestType;
  amount: number;
  currentBalance: number;
}): { ok: boolean; reason?: 'invalid_amount' | 'insufficient_balance'; nextBalance: number; deducted: number } {
  const safeAmount = Math.max(0, Number(params.amount) || 0);
  const safeBalance = Math.max(0, Number(params.currentBalance) || 0);

  if (safeAmount <= 0) {
    return { ok: false, reason: 'invalid_amount', nextBalance: safeBalance, deducted: 0 };
  }

  if (params.requestType === 'withdraw') {
    if (safeBalance < safeAmount) {
      return { ok: false, reason: 'insufficient_balance', nextBalance: safeBalance, deducted: 0 };
    }
    return {
      ok: true,
      nextBalance: Math.max(0, Math.min(100_000_000, safeBalance - safeAmount)),
      deducted: safeAmount,
    };
  }

  return { ok: true, nextBalance: safeBalance, deducted: 0 };
}

/**
 * Computes the atomic balance change when an admin approves or rejects a pending wallet request.
 * - Withdrawals were already deducted on submission, so:
 *   - approving does NOT deduct again (balanceDelta = 0)
 *   - rejecting atomically refunds (+amount) back to the user's balance
 * - Deposits credit (amount + eligible bonus) only when approved.
 */
export function computeWalletReviewDelta(params: {
  requestType: WalletRequestType;
  currentStatus: WalletRequestStatus;
  decision: 'approved' | 'rejected';
  amount: number;
  wantsBonus?: boolean;
  bonusAmount?: number;
  turnoverAdded?: number;
  hasUsedFirstDepositBonus?: boolean;
}): WalletReviewDeltaResult {
  const safeAmount = Math.max(0, Number(params.amount) || 0);

  if (params.currentStatus !== 'pending') {
    return {
      allowed: false,
      reason: 'not_pending',
      balanceDelta: 0,
      appliedBonus: 0,
      appliedTurnover: 0,
      shouldCreateTx: false,
      txType: params.requestType === 'deposit' ? 'deposit_request' : 'withdraw_request',
      txStatus: params.decision === 'approved' ? 'completed' : 'rejected',
      txAmount: 0,
      txIdPrefix: 'tx_noop',
    };
  }

  if (params.requestType === 'withdraw') {
    if (params.decision === 'approved') {
      return {
        allowed: true,
        balanceDelta: 0,
        appliedBonus: 0,
        appliedTurnover: 0,
        shouldCreateTx: true,
        txType: 'withdraw_request',
        txStatus: 'completed',
        txAmount: safeAmount,
        txIdPrefix: 'tx_wapp',
      };
    }

    // Rejected withdrawal: refund the amount that was deducted at submission time.
    return {
      allowed: true,
      balanceDelta: safeAmount,
      appliedBonus: 0,
      appliedTurnover: 0,
      shouldCreateTx: true,
      txType: 'admin_adjust',
      txStatus: 'completed',
      txAmount: safeAmount,
      txIdPrefix: 'tx_wref',
    };
  }

  // Deposit request handling
  if (params.decision === 'approved') {
    const rawBonus = params.wantsBonus ? Math.max(0, Number(params.bonusAmount ?? 0)) : 0;
    const rawTurnover = rawBonus > 0 ? Math.max(0, Number(params.turnoverAdded ?? 0)) : 0;
    const appliedBonus = params.hasUsedFirstDepositBonus ? 0 : rawBonus;
    const appliedTurnover = appliedBonus > 0 ? Math.max(safeAmount, rawTurnover) : safeAmount;
    return {
      allowed: true,
      balanceDelta: safeAmount + appliedBonus,
      appliedBonus,
      appliedTurnover,
      shouldCreateTx: true,
      txType: 'deposit_request',
      txStatus: 'completed',
      txAmount: safeAmount + appliedBonus,
      txIdPrefix: 'tx_dapp',
    };
  }

  return {
    allowed: true,
    balanceDelta: 0,
    appliedBonus: 0,
    appliedTurnover: 0,
    shouldCreateTx: true,
    txType: 'deposit_request',
    txStatus: 'rejected',
    txAmount: safeAmount,
    txIdPrefix: 'tx_drej',
  };
}
