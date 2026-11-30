const thresholds = [
  [80, "Apify: limite preventivo de 80%. Novas execuções ficam suspensas."],
  [70, "Apify: consumo chegou a 70%. A franquia fica reservada à Copart."],
  [
    50,
    "Apify: consumo chegou a 50%. A frequência de descoberta passou a 48 horas.",
  ],
];

export async function recordBudgetAlert(db, used, amount, cap, cycle, stamp) {
  const percentage = (100 * used) / amount;
  const level =
    percentage >= 80 || used + cap > Math.floor(amount * 0.8) ? 80 : percentage;
  const next = thresholds.find(([threshold]) => level >= threshold);
  if (!next) return;
  const [threshold, message] = next;
  await db
    .prepare(
      `INSERT INTO budget_alerts(id,cycle,threshold,created_at,message)
    SELECT ?,?,?,?,? WHERE NOT EXISTS (
      SELECT 1 FROM budget_alerts WHERE cycle=? AND threshold>=?
    ) ON CONFLICT(id) DO NOTHING`,
    )
    .bind(
      `${cycle}/${threshold}`,
      cycle,
      threshold,
      stamp,
      message,
      cycle,
      threshold,
    )
    .run();
}

export async function sendBudgetNotice(env) {
  if (
    env.TELEGRAM_ENABLED !== "true" ||
    !/^\d+:[\w-]{20,}$/.test(env.TELEGRAM_BOT_TOKEN || "") ||
    !/^-?\d{3,20}$/.test(env.TELEGRAM_ADMIN_CHAT_ID || "")
  )
    return;
  const row = await env.DB.prepare(
    `UPDATE budget_alerts SET state='sending'
    WHERE id=(SELECT id FROM budget_alerts WHERE state='queued' ORDER BY created_at,threshold DESC LIMIT 1)
    AND state='queued' RETURNING id,message`,
  ).first();
  if (!row) return;

  let delivered = false;
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_ADMIN_CHAT_ID,
          text: row.message,
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    delivered = response.ok && (await response.json()).ok === true;
  } catch {
    // O resultado pode ser incerto. Uma nova tentativa automática poderia duplicar o alerta.
  }
  await env.DB.prepare(
    "UPDATE budget_alerts SET state=?,delivered_at=? WHERE id=?",
  )
    .bind(
      delivered ? "sent" : "failed",
      delivered ? new Date().toISOString() : null,
      row.id,
    )
    .run();
}
