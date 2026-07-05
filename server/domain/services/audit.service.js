import { auditLogRepository } from "../../repositories/audit-log.repository.js";

export class AuditService {
  async write(actorId, actorRole, action, targetId = null, details = "") {
    await auditLogRepository.create({ actorId, actorRole, action, targetId, details });
  }

  async listRecent() {
    const logs = await auditLogRepository.findRecent();
    return { logs };
  }
}

export const auditService = new AuditService();
