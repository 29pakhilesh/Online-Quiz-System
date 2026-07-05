export class HealthController {
  health(_req, res) {
    return res.json({ ok: true });
  }
}

export const healthController = new HealthController();
