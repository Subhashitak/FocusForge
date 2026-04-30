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

// GET
router.get('/', (req, res) => {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: "User ID required" });

    db.all(
        'SELECT * FROM habits WHERE user_id=? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// ADD
router.post('/', (req, res) => {
    const userId = getUserId(req);
    const { name } = req.body || {};

    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!name) return res.status(400).json({ error: "Name required" });

    db.run(
        'INSERT INTO habits (name, user_id) VALUES (?, ?)',
        [name, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            res.json({
                id: this.lastID,
                name,
                streak: 0
            });
        }
    );
});

// UPDATE
router.put('/:id', (req, res) => {
    const userId = getUserId(req);
    const { streak } = req.body || {};

    db.run(
        'UPDATE habits SET streak=? WHERE id=? AND user_id=?',
        [streak, req.params.id, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Updated" });
        }
    );
});

// DELETE
router.delete('/:id', (req, res) => {
    const userId = getUserId(req);

    db.run(
        'DELETE FROM habits WHERE id=? AND user_id=?',
        [req.params.id, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Deleted" });
        }
    );
});

module.exports = router;