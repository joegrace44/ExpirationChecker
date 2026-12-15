// repository pattern: every SQL query for items lives here. every query is
// filtered by user_id, so one user can never read or change another user's
// items (NFR1). values are always passed as parameters, never concatenated,
// which prevents SQL injection

const COLUMNS = `id, name, category, location, quantity, expiry_date AS expiryDate, notes,
  created_at AS createdAt, updated_at AS updatedAt`;

function createItemRepository(pool) {
  async function get(userId, id) {
    const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM items WHERE id = ? AND user_id = ?`, [id, userId]);
    return rows[0] ?? null;
  }

  return {
    get,

    async list(userId, { location, category, search } = {}) {
      const where = ['user_id = ?'];
      const params = [userId];
      if (location) {
        where.push('location = ?');
        params.push(location);
      }
      if (category) {
        where.push('category = ?');
        params.push(category);
      }
      if (search) {
        where.push('name LIKE ?');
        params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
      }
      const [rows] = await pool.execute(
        `SELECT ${COLUMNS} FROM items WHERE ${where.join(' AND ')} ORDER BY expiry_date, name, id`,
        params,
      );
      return rows;
    },

    async create(userId, item) {
      const [result] = await pool.execute(
        `INSERT INTO items (user_id, name, category, location, quantity, expiry_date, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, item.name, item.category, item.location, item.quantity, item.expiryDate, item.notes],
      );
      return get(userId, result.insertId);
    },

    async update(userId, id, item) {
      const [result] = await pool.execute(
        `UPDATE items SET name = ?, category = ?, location = ?, quantity = ?, expiry_date = ?, notes = ?
         WHERE id = ? AND user_id = ?`,
        [item.name, item.category, item.location, item.quantity, item.expiryDate, item.notes, id, userId],
      );
      return result.affectedRows ? get(userId, id) : null;
    },

    async remove(userId, id) {
      const [result] = await pool.execute('DELETE FROM items WHERE id = ? AND user_id = ?', [id, userId]);
      return result.affectedRows > 0;
    },

    // for the daily alert job: items of these users that expire on or before `date`
    async listDueBy(userIds, date) {
      if (userIds.length === 0) return [];
      const placeholders = userIds.map(() => '?').join(', ');
      const [rows] = await pool.execute(
        `SELECT user_id AS userId, ${COLUMNS} FROM items
         WHERE user_id IN (${placeholders}) AND expiry_date <= ? ORDER BY expiry_date, name`,
        [...userIds, date],
      );
      return rows;
    },
  };
}

module.exports = { createItemRepository };
