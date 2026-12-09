export const ApplicationStatus = {
  PENDING: 'pending',
  AWAITING_VOUCH: 'awaiting_vouch',
  VOUCHED: 'vouched',
  APPROVED: 'approved',
  DENIED: 'denied'
};

export const FinalizedStatuses = [ApplicationStatus.APPROVED, ApplicationStatus.DENIED];
