class StudyTracker {
    constructor() {
        this.userId = localStorage.getItem("userId");

        if (!this.userId) {
            alert("Login again!");
            window.location.href = "login.html";
            return;
        }

        this.API = "http://localhost:3000";
        this.sessionChart = null;
        this.pieChart = null;

        this.dailyGoal = Number(localStorage.getItem("dailyGoal")) || 60;

        this.init();
    }

    // ================= INIT =================

    async init() {
        document.getElementById("userName").textContent =
            localStorage.getItem("user") || "User";

        this.setupTheme(); // 🔥 ADDED THEME

        this.renderGoalUI();

        await this.loadData();
    }

    // ================= THEME (NEW FIX) =================

    setupTheme() {
        const body = document.body;
        const btn = document.getElementById("themeToggle");

        const savedTheme = localStorage.getItem("theme") || "dark";

        body.classList.add(savedTheme + "-theme");

        this.updateThemeIcon(savedTheme);

        btn.addEventListener("click", () => {
            if (body.classList.contains("dark-theme")) {
                body.classList.remove("dark-theme");
                body.classList.add("light-theme");
                localStorage.setItem("theme", "light");
                this.updateThemeIcon("light");
            } else {
                body.classList.remove("light-theme");
                body.classList.add("dark-theme");
                localStorage.setItem("theme", "dark");
                this.updateThemeIcon("dark");
            }
        });
    }

    updateThemeIcon(theme) {
        const btn = document.getElementById("themeToggle");

        if (theme === "light") {
            btn.innerHTML = `<i class="fas fa-sun"></i>`;
        } else {
            btn.innerHTML = `<i class="fas fa-moon"></i>`;
        }
    }

    // ================= HELPERS =================

    getToday() {
        return new Date().toISOString().split("T")[0];
    }

    // ================= API =================

    async apiCall(ep, opt = {}) {
        try {
            const res = await fetch(this.API + ep, {
                headers: {
                    "Content-Type": "application/json",
                    "user-id": this.userId
                },
                ...opt
            });

            const data = await res.json();

            if (!res.ok) {
                console.error(data);
                alert(data.error || "Error");
            }

            return data;

        } catch (err) {
            console.error(err);
            alert("Server not running!");
        }
    }

    // ================= LOAD =================

    async loadData() {
        const [sessions, tasks, habits] = await Promise.all([
            this.apiCall("/sessions"),
            this.apiCall("/tasks"),
            this.apiCall("/habits")
        ]);

        this.sessions = sessions;

        this.renderChart(sessions);
        this.renderPieChart(tasks, habits);

        this.renderSessionList(sessions);
        this.renderTasks(tasks);
        this.renderHabits(habits);

        this.updateStats(sessions, tasks);

        this.updateDailyGoalAndStreak();
    }

    // ================= DAILY GOAL + STREAK =================

    updateDailyGoalAndStreak() {
        const today = this.getToday();

        const todayStudy = this.sessions
            .filter(s => s.date === today)
            .reduce((a, b) => a + b.duration, 0);

        const percent = Math.min((todayStudy / this.dailyGoal) * 100, 100);

        document.getElementById("goalProgress").textContent =
            `${todayStudy}/${this.dailyGoal} mins (${Math.floor(percent)}%)`;

        this.updateStreak(today, todayStudy);
        this.updateAI(todayStudy);
    }

    updateStreak(today, todayStudy) {
        let streak = Number(localStorage.getItem("streak")) || 0;
        let lastDate = localStorage.getItem("lastGoalDate");

        if (lastDate === today) {
            document.getElementById("streak").textContent = streak;
            return;
        }

        if (todayStudy >= this.dailyGoal) {
            streak += 1;
            localStorage.setItem("streak", streak);
            localStorage.setItem("lastGoalDate", today);
        }

        document.getElementById("streak").textContent = streak;
    }

    // ================= DAILY GOAL =================

    setDailyGoal() {
        const val = Number(document.getElementById("dailyGoalInput").value);

        if (!val || val <= 0) {
            alert("Enter valid goal");
            return;
        }

        this.dailyGoal = val;
        localStorage.setItem("dailyGoal", val);

        this.renderGoalUI();
        this.updateDailyGoalAndStreak();
    }

    renderGoalUI() {
        const el = document.getElementById("dailyGoalValue");
        if (el) el.textContent = `${this.dailyGoal} mins`;
    }

    // ================= SESSION =================

    async addSession() {
        const d = Number(sessionInput.value);
        const date = sessionDate.value || this.getToday();

        if (!d || d <= 0) {
            alert("Enter valid minutes");
            return;
        }

        await this.apiCall("/sessions", {
            method: "POST",
            body: JSON.stringify({ duration: d, date })
        });

        sessionInput.value = "";
        sessionDate.value = "";

        this.loadData();
    }

    async deleteSession(id) {
        await this.apiCall(`/sessions/${id}`, { method: "DELETE" });
        this.loadData();
    }

    renderSessionList(sessions) {
        document.getElementById("sessionList").innerHTML =
            sessions.map(s => `
                <li>${s.date} - ${s.duration} mins
                <button onclick="tracker.deleteSession(${s.id})">🗑</button></li>
            `).join('');
    }

    // ================= TASKS =================

    renderTasks(tasks) {
        taskList.innerHTML = tasks.map(t => `
            <li class="${t.completed ? "completed" : ""}">
                ${t.title}
                <button onclick="tracker.toggleTask(${t.id},${t.completed})">✔</button>
                <button onclick="tracker.deleteTask(${t.id})">🗑</button>
            </li>
        `).join('');
    }

    async addTask() {
        const title = taskInput.value.trim();
        if (!title) return alert("Enter task!");

        await this.apiCall("/tasks", {
            method: "POST",
            body: JSON.stringify({ title })
        });

        taskInput.value = "";
        this.loadData();
    }

    async toggleTask(id, completed) {
        await this.apiCall(`/tasks/${id}`, {
            method: "PUT",
            body: JSON.stringify({ completed: completed ? 0 : 1 })
        });

        this.loadData();
    }

    async deleteTask(id) {
        await this.apiCall(`/tasks/${id}`, { method: "DELETE" });
        this.loadData();
    }

    // ================= HABITS =================

    renderHabits(habits) {
        habitList.innerHTML = habits.map(h => `
            <li>${h.name} 🔥 ${h.streak}
            <button onclick="tracker.toggleHabit(${h.id},${h.streak})">✔</button>
            <button onclick="tracker.deleteHabit(${h.id})">🗑</button></li>
        `).join('');
    }

    async addHabit() {
        const name = habitInput.value.trim();
        if (!name) return alert("Enter habit!");

        await this.apiCall("/habits", {
            method: "POST",
            body: JSON.stringify({ name })
        });

        habitInput.value = "";
        this.loadData();
    }

    async toggleHabit(id, streak) {
        await this.apiCall(`/habits/${id}`, {
            method: "PUT",
            body: JSON.stringify({ streak: streak + 1 })
        });

        this.loadData();
    }

    async deleteHabit(id) {
        await this.apiCall(`/habits/${id}`, { method: "DELETE" });
        this.loadData();
    }

    // ================= CHARTS =================

    renderChart(sessions) {
        const ctx = document.getElementById("sessionChart");

        const data = Array(7).fill(0);

        sessions.forEach(s => {
            data[new Date(s.date).getDay()] += s.duration;
        });

        if (this.sessionChart) this.sessionChart.destroy();

        this.sessionChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],
                datasets: [{ data }]
            }
        });
    }

    renderPieChart(tasks, habits) {
        const ctx = document.getElementById("pieChart");

        const completed = tasks.filter(t => t.completed).length;
        const pending = tasks.length - completed;

        if (this.pieChart) this.pieChart.destroy();

        this.pieChart = new Chart(ctx, {
            type: "pie",
            data: {
                labels: ["Done", "Pending", "Habits"],
                datasets: [{ data: [completed, pending, habits.length] }]
            }
        });
    }

    // ================= STATS =================

    updateStats(sessions, tasks) {
        const total = sessions.reduce((a, b) => a + b.duration, 0);

        document.getElementById("totalStudy").textContent = total + " mins";

        document.getElementById("productivityScore").textContent =
            tasks.length
                ? Math.floor((tasks.filter(t => t.completed).length / tasks.length) * 100)
                : 0;
    }

    // ================= AI =================

    updateAI(todayStudy) {
        let msg = "";

        if (todayStudy === 0) msg = "⚠️ Start studying today!";
        else if (todayStudy < 60) msg = "📉 Keep going!";
        else msg = "🔥 Great job!";

        document.getElementById("aiInsight").textContent = msg;
    }
}

const tracker = new StudyTracker();