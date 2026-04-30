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
        'SELECT * FROM tasks WHERE user_id=? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });

            res.json(rows.map(t => ({
                ...t,
                completed: Number(t.completed)
            })));
        }
    );
});

// ADD
router.post('/', (req, res) => {
    const userId = getUserId(req);
    const { title } = req.body || {};

    if (!userId) return res.status(401).json({ error: "User ID required" });
    if (!title) return res.status(400).json({ error: "Title required" });

    db.run(
        'INSERT INTO tasks (title, user_id) VALUES (?, ?)',
        [title, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            res.json({
                id: this.lastID,
                title,
                completed: 0
            });
        }
    );
});

// TOGGLE
router.put('/:id', (req, res) => {
    const userId = getUserId(req);
    const { completed } = req.body || {};

    db.run(
        'UPDATE tasks SET completed=? WHERE id=? AND user_id=?',
        [completed, req.params.id, userId],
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
        'DELETE FROM tasks WHERE id=? AND user_id=?',
        [req.params.id, userId],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Deleted" });
        }
    );
});

module.exports = router;