// Poll near the server deadline even when the active player closes their tab.
export function nextTurnPollDelay(deadline: number, serverNow: number, hidden: boolean) {
  const interval = hidden ? 8000 : 2000;
  return deadline > 0
    ? Math.min(interval, Math.max(100, deadline - serverNow + 50))
    : interval;
}
