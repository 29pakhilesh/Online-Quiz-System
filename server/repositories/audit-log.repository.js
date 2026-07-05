import { queryAll, queryRun } from "../infrastructure/database/database.connection.js";

export class AuditLogRepository {
  async create({ actorId, actorRole, action, targetId = null, details = "" }) {
    return queryRun(
      "INSERT INTO audit_logs (actor_id, actor_role, action, target_id, details) VALUES (?, ?, ?, ?, ?)",
      [actorId, actorRole, action, targetId, details]
    );
  }

  async findRecent(limit = 50) {
    return queryAll(
      `SELECT a.*, u.name AS actor_name
       FROM audit_logs a
       JOIN users u ON u.id = a.actor_id
       ORDER BY a.created_at DESC
       LIMIT ?`,
      [limit]
    );
  }
}

export const auditLogRepository = new AuditLogRepository();
