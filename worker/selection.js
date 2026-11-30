export function selectionContext(user, env) {
  if (user.role === "admin") return "primary";
  const member = env.SHARED_MEMBER_EMAIL?.trim().toLowerCase();
  return member && user.email.toLowerCase() === member ? "primary" : null;
}

export async function setExclusion(
  db,
  context,
  userId,
  vehicleId,
  exclude,
  reason,
  time,
) {
  const op = crypto.randomUUID();
  const update = exclude
    ? db
        .prepare(
          `INSERT INTO selection_exclusions VALUES (?,?,1,?,?,?,?)
        ON CONFLICT(context_id,vehicle_id) DO UPDATE SET excluded=1,
        actor_id=excluded.actor_id,changed_at=excluded.changed_at,
        reason=excluded.reason,operation_id=excluded.operation_id
        WHERE selection_exclusions.excluded=0`,
        )
        .bind(context, vehicleId, userId, time, reason, op)
    : db
        .prepare(
          `UPDATE selection_exclusions SET excluded=0,actor_id=?,changed_at=?,reason=NULL,operation_id=?
        WHERE context_id=? AND vehicle_id=? AND excluded=1`,
        )
        .bind(userId, time, op, context, vehicleId);
  return db.batch([
    update,
    db
      .prepare(
        `INSERT INTO audit_log(actor_id,action,subject,created_at,context_id)
      SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM selection_exclusions
        WHERE context_id=? AND vehicle_id=? AND operation_id=?)`,
      )
      .bind(
        userId,
        exclude ? "vehicle_discard" : "vehicle_restore",
        vehicleId,
        time,
        context,
        context,
        vehicleId,
        op,
      ),
  ]);
}
