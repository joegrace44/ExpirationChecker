// email alert settings, one row per user

function createSettingsRepository(pool) {
  return {
    async get(userId) {
      const [rows] = await pool.execute(
        `SELECT user_id AS userId, email, enabled, subscription_arn AS subscriptionArn
         FROM alert_settings WHERE user_id = ?`,
        [userId],
      );
      return rows[0] ? { ...rows[0], enabled: Boolean(rows[0].enabled) } : null;
    },

    async save(userId, { email, enabled, subscriptionArn }) {
      await pool.execute(
        `INSERT INTO alert_settings (user_id, email, enabled, subscription_arn) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE email = VALUES(email), enabled = VALUES(enabled),
           subscription_arn = VALUES(subscription_arn)`,
        [userId, email, enabled, subscriptionArn ?? null],
      );
    },

    async listEnabled() {
      const [rows] = await pool.execute(
        'SELECT user_id AS userId, email FROM alert_settings WHERE enabled = TRUE ORDER BY user_id',
      );
      return rows;
    },
  };
}

module.exports = { createSettingsRepository };
