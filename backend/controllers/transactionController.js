const db = require('../database/db');

class TransactionController {
  async getAllTransactions(req, res, next) {
    try {
      const transactions = await db.query('SELECT * FROM transactions ORDER BY created_at DESC');
      res.json({ success: true, data: transactions });
    } catch (error) {
      next(error);
    }
  }

  async getTransactionById(req, res, next) {
    try {
      const { id } = req.params;
      const rows = await db.query('SELECT * FROM transactions WHERE transaction_id = ?', [id]);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Transaction not found' });
      }
      res.json({ success: true, data: rows[0] });
    } catch (error) {
      next(error);
    }
  }

  async getTransactionsByUser(req, res, next) {
    try {
      const { userId } = req.params;
      const transactions = await db.query('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC', [userId]);
      res.json({ success: true, data: transactions });
    } catch (error) {
      next(error);
    }
  }

  async createTransaction(req, res, next) {
    try {
      const { user_id, session_id, amount, payment_method, status } = req.body;
      if (!user_id || !session_id || amount === undefined) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
      }

      const result = await db.execute(
        'INSERT INTO transactions (user_id, session_id, amount, payment_method, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [user_id, session_id, amount, payment_method || 'cash', status || 'completed']
      );
      res.status(201).json({ success: true, message: 'Transaction created', transaction_id: result.insertId });
    } catch (error) {
      next(error);
    }
  }

  async getRevenueStats(req, res, next) {
    try {
      const result = await db.query('SELECT SUM(amount) AS revenue, COUNT(*) AS count FROM transactions');
      res.json({ success: true, revenue: result[0]?.revenue || 0, count: result[0]?.count || 0 });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TransactionController();
