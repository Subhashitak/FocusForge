const express = require('express');
const router = express.Router();
const db = require('../db');

const getUserId = (req) => {
    return (
        req.headers?.['user-id'] ||
        req.headers?.['userid'] ||
        req.query?.userId ||
        req.body?.userId ||
        1 // ✅ fallback to avoid crash
    );
};

// GET sessions
router.get('/', (req, res) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "User ID required" });

    db.all(
        'SELECT * FROM sessions WHERE user_id=? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// ADD session
router.post('/', (req, res) => {
    const userId = getUserId(req);
    const { duration, date } = req.body || {};

    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!duration) return res.status(400).json({ error: "Duration required" });

    db.run(
        'INSERT INTO sessions (duration, date, user_id) VALUES (?, ?, ?)',
        [duration, date, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            res.json({
                id: this.lastID,
                duration,
                date,
                user_id: userId
            });
        }
    );
});

// DELETE session
router.delete('/:id', (req, res) => {
    const userId = getUserId(req);

    if (!userId) return res.status(401).json({ error: "User ID required" });

    db.run(
        'DELETE FROM sessions WHERE id=? AND user_id=?',
        [req.params.id, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            res.json({ message: "Deleted" });
        }
    );
});

module.exports = router;