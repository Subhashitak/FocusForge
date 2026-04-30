const express = require('express');
const router = express.Router();
const db = require('../db');

// SIGNUP
router.post('/signup', (req, res) => {
    const { username, password } = req.body;

    db.run(
        'INSERT INTO users (username, password) VALUES (?, ?)',
        [username, password],
        function(err) {
            if (err) {
                return res.status(400).json({ error: "User already exists" });
            }
            res.status(201).json({ message: "Signup successful", userId: this.lastID });
        }
    );
});

// LOGIN
router.post('/login', (req, res) => {
    const { username, password } = req.body;

    db.get(
        'SELECT * FROM users WHERE username=? AND password=?',
        [username, password],
        (err, user) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!user) return res.status(401).json({ error: "Invalid credentials" });

            res.json({ message: "Login successful", userId: user.id, username: user.username });
        }
    );
});

module.exports = router;