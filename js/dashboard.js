const DashboardModule = {
    render() {
        const page = document.getElementById('page-dashboard');
        const profile = Storage.getProfile();
        const workouts = Storage.getWorkouts();
        const todayLog = CaloriesModule.getTodayLog();
        const consumed = todayLog.reduce((t, f) => t + (f.calories || 0), 0);
        const targetCal = CaloriesModule.calculateDailyCalories(profile);
        const streak = this.calculateStreak(workouts);
        const totalWorkouts = workouts.length;

        const greeting = this.getGreeting(profile.name);

        const recentWorkoutsHtml = workouts.length > 0 ? workouts.slice(-5).reverse().map(w => {
            const dur = w.totalDuration ? `${Math.floor(w.totalDuration / 60000)}m` : '—';
            const exNames = w.exercises.map(e => e.name).join(', ');
            const totalSets = w.exercises.reduce((t, e) => t + e.sets.length, 0);
            return `
                <div class="history-item" style="position:relative; padding-right:40px;">
                    <div class="history-dot" style="background: var(--neon-green);"></div>
                    <div class="history-detail">
                        <h4>${exNames}</h4>
                        <p>${w.exercises.length} exercises · ${totalSets} sets · ${dur}</p>
                    </div>
                    <span class="history-time">${WorkoutModule.formatDate(w.endTime)}</span>
                    <button class="delete-workout-btn" data-id="${w.id}" style="position:absolute; right:15px; background:none; border:none; color:var(--neon-red); cursor:pointer; font-size:16px;" title="Delete Workout">🗑️</button>
                </div>
            `;
        }).join('') : `
            <div class="empty-state" style="padding:24px;">
                <div class="empty-state-icon">📋</div>
                <h3>No workouts yet</h3>
                <p>Start your first workout to see your history here!</p>
            </div>
        `;

        const calPct = targetCal > 0 ? Math.min(100, (consumed / targetCal) * 100) : 0;

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>${greeting}</h1>
                    <p class="subtitle">Here's your fitness overview for today</p>
                </div>
                <div style="display:flex;gap:8px;">
                    <button class="btn btn-primary" id="dash-start-workout">💪 Start Workout</button>
                    <button class="btn btn-secondary" id="dash-log-food">🍽️ Log Food</button>
                </div>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon green">🏋️</div>
                    <div class="stat-info">
                        <h3>${totalWorkouts}</h3>
                        <p>Total Workouts</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon purple">🔥</div>
                    <div class="stat-info">
                        <h3>${consumed} / ${targetCal}</h3>
                        <p>Calories Today</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon blue">⚡</div>
                    <div class="stat-info">
                        <h3>${streak} day${streak !== 1 ? 's' : ''}</h3>
                        <p>Current Streak</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon orange">📊</div>
                    <div class="stat-info">
                        <h3>${profile.weight ? profile.weight + ' kg' : 'Not set'}</h3>
                        <p>Current Weight</p>
                    </div>
                </div>
            </div>

            <div class="two-col">
                <div class="glass-card">
                    <h3 class="section-title">🏋️ Recent Workouts</h3>
                    ${recentWorkoutsHtml}
                </div>

                <div>
                    <div class="glass-card mb-16">
                        <h3 class="section-title">🔥 Calorie Progress</h3>
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                            <span class="text-sm">${consumed} kcal consumed</span>
                            <span class="text-sm text-muted">${targetCal} kcal goal</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-bar-fill" style="width:${calPct}%;"></div>
                        </div>
                    </div>

                    <div class="glass-card">
                        <h3 class="section-title">🎯 Quick Stats</h3>
                        ${this.getQuickStats(workouts, profile)}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('dash-start-workout').addEventListener('click', () => {
            window.location.hash = '#workout';
            setTimeout(() => WorkoutModule.startSession(), 100);
        });
        document.getElementById('dash-log-food').addEventListener('click', () => {
            window.location.hash = '#calories';
        });

        document.querySelectorAll('.delete-workout-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                if (confirm('Are you sure you want to delete this workout? This will remove it from your stats.')) {
                    WorkoutModule.deleteWorkout(id);
                    this.render();
                }
            });
        });
    },

    getGreeting(name) {
        const h = new Date().getHours();
        let g = 'Good evening';
        if (h < 12) g = 'Good morning';
        else if (h < 17) g = 'Good afternoon';
        return name ? `${g}, ${name}` : g;
    },

    calculateStreak(workouts) {
        if (workouts.length === 0) return 0;
        let streak = 0;
        let day = new Date();
        day.setHours(0, 0, 0, 0);

        for (let i = 0; i < 365; i++) {
            const dayStr = day.toDateString();
            const hasWorkout = workouts.some(w => new Date(w.endTime).toDateString() === dayStr);
            if (hasWorkout) {
                streak++;
            } else if (i > 0) {
                break;
            }
            day.setDate(day.getDate() - 1);
        }
        return streak;
    },

    getQuickStats(workouts, profile) {
        if (workouts.length === 0) {
            return '<p class="text-muted text-sm">Complete your first workout to see stats here.</p>';
        }

        const thisWeek = workouts.filter(w => {
            const d = Date.now() - new Date(w.endTime).getTime();
            return d < 7 * 86400000;
        });

        const totalVolume = workouts.reduce((t, w) =>
            t + w.exercises.reduce((et, e) =>
                et + e.sets.reduce((st, s) => st + (parseFloat(s.weight) || 0) * (parseInt(s.reps) || 0), 0), 0), 0);

        const avgDuration = workouts.reduce((t, w) => t + (w.totalDuration || 0), 0) / workouts.length;

        return `
            <div style="display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;justify-content:space-between;">
                    <span class="text-sm text-muted">This Week</span>
                    <span class="text-sm font-bold">${thisWeek.length} workouts</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                    <span class="text-sm text-muted">Total Volume</span>
                    <span class="text-sm font-bold">${Math.round(totalVolume).toLocaleString()} kg</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                    <span class="text-sm text-muted">Avg Duration</span>
                    <span class="text-sm font-bold">${Math.round(avgDuration / 60000)} min</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                    <span class="text-sm text-muted">BMI</span>
                    <span class="text-sm font-bold">${profile.weight && profile.height ? ProfileModule.calculateBMI(profile).toFixed(1) : '—'}</span>
                </div>
            </div>
        `;
    }
};
