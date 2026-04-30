const express = require('express');
const cors = require('cors');

require('./db');

const tasksRouter = require('./routes/tasks');
const habitsRouter = require('./routes/habits');
const sessionsRouter = require('./routes/sessions');
const authRouter = require('./routes/auth');

const app = express();
const PORT = 3000;
const aiRouter = require('./routes/ai');
app.use('/ai', aiRouter);

app.use(cors());

// ✅ FIX: use built-in express json
app.use(express.json());  

// ✅ DEBUG MIDDLEWARE (VERY IMPORTANT)
app.use((req, res, next) => {
    console.log("Headers:", req.headers);
    console.log("Body:", req.body);
    next();
});

// Routes
app.use('/tasks', tasksRouter);
app.use('/habits', habitsRouter);
app.use('/sessions', sessionsRouter);
app.use('/auth', authRouter);

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});