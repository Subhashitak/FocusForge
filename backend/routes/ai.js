const express = require('express');
const router = express.Router();

router.post('/', async (req, res) => {
    const { study, tasks } = req.body;

    let message = "";

    if (study === 0) message = "Start studying today!";
    else if (study < 60) message = "Try to study at least 1 hour.";
    else if (tasks === 0) message = "Complete your tasks!";
    else message = "Great productivity today!";

    res.json({ message });
});

module.exports = router;