export const ratio = (used, budget) => used / budget;
export const itemMicros = 3000;
export const startMicros = 200;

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
}) {
  if (
    ![amount, used, maxItems].every(Number.isSafeInteger) ||
    amount < 1 ||
    used < 0 ||
    maxItems < 1 ||
    maxItems > 20
  ) {
    return {
      allowed: false,
      reason: "Franquia da Apify indisponível ou inválida.",
    };
  }
  const usage = ratio(used, amount);
  const intervalHours = usage >= 0.5 ? 48 : 24;
  const cap = startMicros + itemMicros * maxItems;
  if (usage >= 0.8 || cap > Math.floor(amount * 0.8) - used) {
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
  return { allowed: true, cap, usage, intervalHours };
}
