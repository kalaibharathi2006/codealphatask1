const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const db      = require('../database');
const { SECRET_KEY } = require('./authRoutes');

// ── Auth middleware ─────────────────────────────────────────────────
const authenticate = (req, res, next) => {
    const auth  = req.headers.authorization;
    const token = auth && auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Unauthorized – please log in' });

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Session expired – please log in again' });
        req.user = decoded;
        next();
    });
};

// ── POST /api/orders ────────────────────────────────────────────────
router.post('/', authenticate, (req, res) => {
    const { items, totalAmount } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'No items provided' });
    }
    if (!totalAmount || isNaN(totalAmount)) {
        return res.status(400).json({ error: 'Invalid total amount' });
    }

    // Store the full item list as JSON for easy retrieval
    const itemsJson = JSON.stringify(items);

    db.run(
        "INSERT INTO orders (user_id, total_amount, status, items) VALUES (?, ?, ?, ?)",
        [req.user.id, totalAmount, 'Pending', itemsJson],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            const orderId = this.lastID;
            const stmt = db.prepare(
                "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)"
            );
            items.forEach(item => {
                stmt.run(orderId, item.productId, item.quantity, item.price);
            });
            stmt.finalize((err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.status(201).json({ message: 'Order placed successfully', orderId });
            });
        }
    );
});

// ── GET /api/orders ─────────────────────────────────────────────────
router.get('/', authenticate, (req, res) => {
    db.all(
        "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
        [req.user.id],
        (err, orders) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(orders);
        }
    );
});

// ── GET /api/orders/:id ─────────────────────────────────────────────
router.get('/:id', authenticate, (req, res) => {
    db.get(
        "SELECT * FROM orders WHERE id = ? AND user_id = ?",
        [req.params.id, req.user.id],
        (err, order) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!order) return res.status(404).json({ error: 'Order not found' });
            res.json(order);
        }
    );
});

module.exports = router;
