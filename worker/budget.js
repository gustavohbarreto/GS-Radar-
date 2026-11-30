export const ratio = (used, budget) => used / budget;
export const itemMicros = 3000;
export const startMicros = 200;
export const approvedBudgetMicros = 5_000_000;
export const collectionIntervalHours = 24;

export function usdMicros(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    Number.isSafeInteger(Math.ceil(value * 1_000_000))
    ? Math.ceil(value * 1_000_000)
    : null;
}

export function evaluateBudget({
  amount,
  used,
  maxItems,
  lastRun,
  now,
  source = "copart",
  remainingDays = 1,
}) {
  if (
    ![amount, used, remainingDays].every(Number.isSafeInteger) ||
    amount < 1 ||
    used < 0 ||
    remainingDays < 1 ||
    (maxItems != null && (!Number.isSafeInteger(maxItems) || maxItems < 1))
  ) {
    return {
      allowed: false,
      reason: "Franquia da Apify indisponível ou inválida.",
    };
  }
  const usage = ratio(used, amount);
  const intervalHours = collectionIntervalHours;
  const available = Math.floor(amount * 0.8) - used;
  const requestedCap =
    maxItems == null ? null : startMicros + itemMicros * maxItems;
  if (usage >= 0.8 || (requestedCap ?? startMicros + itemMicros) > available) {
    return {
      allowed: false,
      reason: "Execução suspensa pela proteção de 80% da franquia.",
      usage,
      intervalHours,
    };
  }
  if (usage >= 0.7 && source !== "copart") {
    return {
      allowed: false,
      reason: "Franquia reservada à Copart.",
      usage,
      intervalHours,
    };
  }
  if (lastRun && now - Date.parse(lastRun) < intervalHours * 3600 * 1000) {
    return {
      allowed: false,
      reason: `A próxima execução respeita o intervalo de ${intervalHours} h.`,
      usage,
      intervalHours,
    };
  }
  const resultLimit =
    maxItems ??
    Math.max(
      1,
      Math.floor(
        (Math.floor(available / remainingDays) - startMicros) / itemMicros,
      ),
    );
  const cap = startMicros + itemMicros * resultLimit;
  return { allowed: true, cap, usage, intervalHours, resultLimit };
}
