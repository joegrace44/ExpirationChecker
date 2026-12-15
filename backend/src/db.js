// MySQL connection pool and schema. tables are created on start-up if they
// don't exist, so a fresh RDS database needs no manual setup
const mysql = require('mysql2/promise');

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS items (
     id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     user_id     VARCHAR(64)  NOT NULL,
     name        VARCHAR(80)  NOT NULL,
     category    VARCHAR(20)  NOT NULL,
     location    VARCHAR(20)  NOT NULL,
     quantity    SMALLINT UNSIGNED NOT NULL DEFAULT 1,
     expiry_date DATE         NOT NULL,
     notes       VARCHAR(255) NULL,
     created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
     updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
     INDEX idx_items_user_expiry (user_id, expiry_date),
     CONSTRAINT chk_items_quantity CHECK (quantity BETWEEN 1 AND 999)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS alert_settings (
     user_id          VARCHAR(64)  NOT NULL PRIMARY KEY,
     email            VARCHAR(254) NOT NULL,
     enabled          BOOLEAN      NOT NULL DEFAULT FALSE,
     subscription_arn VARCHAR(255) NULL,
     updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

function createPool(dbConfig) {
  return mysql.createPool({
    ...dbConfig,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true, // DATE columns come back as "YYYY-MM-DD", never shifted by time zone
    timezone: 'Z',
    charset: 'utf8mb4',
  });
}

async function migrate(pool) {
  for (const statement of SCHEMA) {
    await pool.query(statement);
  }
}

module.exports = { createPool, migrate, SCHEMA };
