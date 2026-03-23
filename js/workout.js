const WorkoutModule = {
    currentSession: null,
    currentExIdx: 0,
    exerciseTimer: null,
    exerciseElapsed: 0,

    render() {
        const page = document.getElementById('page-workout');
        const session = Storage.getActiveSession();
        this.currentSession = session;

        if (session && !session.completed) {
            this.renderActiveSession(page, session);
        } else {
            this.renderStartPage(page);
        }
    },

    renderStartPage(page) {
        const workouts = Storage.getWorkouts();
        const plan = Storage.getWorkoutPlan();
        const startDate = Storage.getPlanStartDate();

        let todayPlanHtml = '';
        let todayDay = null;

        if (plan && plan.days) {
            const todayDayNum = PlanModule.getTodayDayNum(plan, startDate);
            todayDay = plan.days.find(d => d.dayNum === todayDayNum) || plan.days[0];

            if (todayDay.type !== 'rest') {
                const exercisePreview = todayDay.exercises && todayDay.exercises.length > 0
                    ? todayDay.exercises.map((ex, i) => `
                        <div style="display:flex;align-items:center;gap:8px;padding:6px 0;">
                            <span class="plan-exercise-num">${i + 1}</span>
                            <span style="font-size:14px;">${ex.name}</span>
                            ${ex.sets && ex.reps ? `<span class="tag tag-green" style="margin-left:auto;">${ex.sets}×${ex.reps}</span>` : ''}
                        </div>
                    `).join('')
                    : '<p class="text-muted text-sm">No exercises defined</p>';

                todayPlanHtml = `
                    <div class="glass-card-glow mb-16">
                        <h3 class="section-title">📅 Today's Plan — ${todayDay.name}</h3>
                        ${todayDay.warmup && todayDay.warmup.length > 0 ? `
                            <div class="mb-12">
                                <span class="text-sm text-muted">Warm-up:</span>
                                ${todayDay.warmup.map(w => `<span class="tag tag-orange" style="margin:2px;">${w}</span>`).join('')}
                            </div>
                        ` : ''}
                        ${exercisePreview}
                        <button class="btn btn-primary w-full mt-16" id="start-plan-workout">💪 Start Today's Workout</button>
                    </div>
                `;
            } else {
                todayPlanHtml = `
                    <div class="glass-card mb-16" style="text-align:center;padding:32px;">
                        <div style="font-size:48px;">😴</div>
                        <h3 style="margin:8px 0;">Rest Day</h3>
                        <p class="text-muted">Walk, stretch, and recover. Come back stronger!</p>
                    </div>
                `;
            }
        }

        const recentHtml = workouts.length > 0 ? workouts.slice(-5).reverse().map(w => {
            const dur = w.totalDuration ? `${Math.floor(w.totalDuration / 60000)}m ${Math.floor((w.totalDuration % 60000) / 1000)}s` : '—';
            return `
                <div class="history-item" style="position:relative; padding-right:40px;">
                    <div class="history-dot" style="background: var(--neon-green);"></div>
                    <div class="history-detail">
                        <h4>${w.planDay || w.exercises.map(e => e.name).join(', ')}</h4>
                        <p>${w.exercises.length} exercises · ${dur}</p>
                    </div>
                    <span class="history-time">${this.formatDate(w.endTime)}</span>
                    <button class="delete-workout-btn" data-id="${w.id}" style="position:absolute; right:15px; background:none; border:none; color:var(--neon-red); cursor:pointer; font-size:16px;" title="Delete Workout">🗑️</button>
                </div>
            `;
        }).join('') : '<div class="empty-state"><div class="empty-state-icon">🏋️</div><h3>No workouts yet</h3><p>Start your first workout!</p></div>';

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Workout</h1>
                    <p class="subtitle">Track your exercises and progression</p>
                </div>
                <button class="btn btn-secondary" id="start-custom-workout">✏️ Custom Workout</button>
            </div>

            ${todayPlanHtml}

            <div class="glass-card">
                <h3 class="section-title">📋 Recent Workouts</h3>
                ${recentHtml}
            </div>
        `;

        if (document.getElementById('start-plan-workout')) {
            document.getElementById('start-plan-workout').addEventListener('click', () => this.startFromPlan());
        }
        document.getElementById('start-custom-workout').addEventListener('click', () => this.startCustomSession());

        document.querySelectorAll('.delete-workout-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                if (confirm('Are you sure you want to delete this workout? This will remove it from your stats.')) {
                    this.deleteWorkout(id);
                }
            });
        });
    },

    deleteWorkout(id) {
        let workouts = Storage.getWorkouts();
        workouts = workouts.filter(w => w.id !== id);
        Storage.saveWorkouts(workouts);
        App.showToast('Workout deleted!', 'success');
        this.render();
    },

    startFromPlan() {
        const plan = Storage.getWorkoutPlan();
        if (!plan) return;
        const startDate = Storage.getPlanStartDate();
        const todayDayNum = PlanModule.getTodayDayNum(plan, startDate);
        const todayDay = plan.days.find(d => d.dayNum === todayDayNum) || plan.days[0];

        if (todayDay.type === 'rest') {
            App.showToast("It's a rest day! 😴", 'info');
            return;
        }

        const exercises = (todayDay.exercises || []).map(ex => ({
            name: ex.name,
            targetSets: ex.sets || '3',
            targetReps: ex.reps || '',
            notes: ex.notes || '',
            sets: [],
            startTime: null,
            endTime: null,
            duration: 0,
            status: 'pending'
        }));

        const warmup = todayDay.warmup || [];
        const core = todayDay.core || [];

        if (warmup.length > 0) {
            exercises.unshift({
                name: '🔥 Warm-up',
                targetSets: '',
                targetReps: '',
                notes: warmup.join(', '),
                sets: [],
                startTime: null,
                endTime: null,
                duration: 0,
                status: 'pending',
                isWarmup: true
            });
        }

        if (core.length > 0) {
            exercises.push({
                name: '🎯 Core / Finisher',
                targetSets: '',
                targetReps: '',
                notes: core.join(', '),
                sets: [],
                startTime: null,
                endTime: null,
                duration: 0,
                status: 'pending',
                isCore: true
            });
        }

        const session = {
            id: Date.now(),
            startTime: Date.now(),
            exercises: exercises,
            completed: false,
            planDay: todayDay.name
        };

        Storage.saveActiveSession(session);
        this.currentSession = session;
        this.currentExIdx = 0;
        TimerModule.resetWorkoutTimer();
        TimerModule.startWorkoutTimer();
        this.startExercise(0);
        this.render();
        App.showToast(`Started ${todayDay.name}! 💪`, 'success');
    },

    startCustomSession() {
        const session = {
            id: Date.now(),
            startTime: Date.now(),
            exercises: [],
            completed: false,
            planDay: 'Custom Workout'
        };
        Storage.saveActiveSession(session);
        this.currentSession = session;
        this.currentExIdx = 0;
        TimerModule.resetWorkoutTimer();
        TimerModule.startWorkoutTimer();
        this.render();
        App.showToast('Custom workout started! 💪', 'success');
    },

    renderActiveSession(page, session) {
        const currentEx = session.exercises[this.currentExIdx];

        const sidebarHtml = session.exercises.map((ex, i) => {
            let icon = '○';
            let cls = 'step-pending';
            if (ex.status === 'done') { icon = '✓'; cls = 'step-done'; }
            else if (i === this.currentExIdx) { icon = '→'; cls = 'step-current'; }
            return `<div class="step-item ${cls}" data-step="${i}">
                <span class="step-icon">${icon}</span>
                <span class="step-name">${ex.name}</span>
                ${ex.duration > 0 ? `<span class="step-time">${TimerModule.formatTimeSec(Math.floor(ex.duration / 1000))}</span>` : ''}
            </div>`;
        }).join('');

        const currentExHtml = currentEx ? this.renderCurrentExercise(currentEx, this.currentExIdx, session) : `
            <div class="glass-card text-center" style="padding:48px;">
                <div style="font-size:48px;margin-bottom:16px;">🎉</div>
                <h3>All exercises complete!</h3>
                <p class="text-muted">Hit "Finish Workout" to save your session.</p>
            </div>
        `;

        const addExHtml = `
            <div class="food-input-row mt-16">
                <input type="text" class="input-field" id="new-exercise-name" placeholder="Add exercise (e.g. Bicep curls)">
                <button class="btn btn-secondary" id="add-exercise-btn">+ Add</button>
            </div>
        `;

        page.innerHTML = `
            <div class="workout-active-header">
                <div class="workout-top-bar">
                    <div>
                        <h1 style="font-size:18px;margin:0;">${session.planDay || 'Workout'}</h1>
                        <p class="text-sm text-muted">Started ${new Date(session.startTime).toLocaleTimeString()}</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:16px;">
                        <div class="workout-clock">
                            <span class="text-sm text-muted">Total</span>
                            <span class="timer-live" id="workout-timer-display">${TimerModule.formatTime(TimerModule.getElapsedMs())}</span>
                        </div>
                        <button class="btn btn-primary btn-sm" id="finish-workout-btn">✓ Finish</button>
                    </div>
                </div>
            </div>

            <div class="workout-layout">
                <div class="workout-sidebar glass-card">
                    <h4 class="section-title" style="font-size:13px;">Exercises</h4>
                    ${sidebarHtml}
                </div>
                <div class="workout-main">
                    ${currentExHtml}
                    ${addExHtml}
                </div>
            </div>
        `;

        this.bindActiveEvents(session);
    },

    renderCurrentExercise(ex, idx, session) {
        const ytLink = `https://www.youtube.com/results?search_query=how+to+do+${encodeURIComponent(ex.name)}+exercise+proper+form`;
        const imgLink = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(ex.name)}+exercise+form`;
        
        const tutorialLinksHtml = `
            <div style="display:flex;gap:8px;margin-top:6px;">
                <a href="${ytLink}" target="_blank" class="tag tag-red" style="text-decoration:none;font-size:11px;display:inline-flex;align-items:center;gap:4px;">▶️ Video</a>
                <a href="${imgLink}" target="_blank" class="tag tag-blue" style="text-decoration:none;font-size:11px;display:inline-flex;align-items:center;gap:4px;">🔍 Images</a>
            </div>
        `;

        if (ex.isWarmup || ex.isCore) {
            return `
                <div class="glass-card-glow exercise-active-card">
                    <div class="exercise-header">
                        <div>
                            <div class="exercise-name">${ex.name}</div>
                            ${tutorialLinksHtml}
                        </div>
                        <div class="exercise-timer-inline">
                            <span id="exercise-timer-display">${TimerModule.formatTimeSec(Math.floor(this.exerciseElapsed / 1000))}</span>
                        </div>
                    </div>
                    <p class="text-sm" style="line-height:1.8;margin:12px 0;color:var(--text-secondary);">${ex.notes}</p>
                    <button class="btn btn-primary w-full" id="complete-exercise-btn">✓ Complete ${ex.isWarmup ? 'Warm-up' : 'Core'}</button>
                </div>
            `;
        }

        const completedSets = ex.sets.length;
        const targetSets = parseInt(ex.targetSets) || 3;
        const setsRemaining = Math.max(0, targetSets - completedSets);

        const setsLogHtml = ex.sets.length > 0 ? ex.sets.map((s, si) => `
            <tr>
                <td style="color:var(--text-muted);">${si + 1}</td>
                <td>${s.weight || '—'} kg</td>
                <td>${s.reps || '—'}</td>
                <td class="text-sm text-muted">${s.time ? TimerModule.formatTimeSec(Math.floor(s.time / 1000)) : '—'}</td>
            </tr>
        `).join('') : '';

        const prevData = this.getPreviousData(ex.name);
        const prevHtml = prevData ? `<span class="tag tag-blue">Prev: ${prevData}</span>` : '';

        const restTimerHtml = `
            <div class="rest-inline" id="rest-section" style="display:none;">
                <div class="rest-circle-mini">
                    <svg viewBox="0 0 100 100">
                        <circle class="track" cx="50" cy="50" r="45"/>
                        <circle class="progress" id="rest-progress" cx="50" cy="50" r="45"
                            stroke-dasharray="${2 * Math.PI * 45}"
                            stroke-dashoffset="0"
                            stroke="var(--neon-green)"/>
                    </svg>
                    <span id="rest-timer-display">01:00</span>
                </div>
                <div class="timer-presets">
                    <button class="preset-btn" data-rest="30">30s</button>
                    <button class="preset-btn active" data-rest="60">60s</button>
                    <button class="preset-btn" data-rest="90">90s</button>
                    <button class="preset-btn" data-rest="120">2m</button>
                </div>
                <button class="btn btn-sm btn-secondary" id="skip-rest-btn">Skip Rest</button>
            </div>
        `;

        return `
            <div class="glass-card-glow exercise-active-card">
                <div class="exercise-header">
                    <div>
                        <div class="exercise-name">🏋️ ${ex.name} ${prevHtml}</div>
                        <div class="text-sm text-muted mt-4">Target: ${ex.targetSets}×${ex.targetReps} ${ex.notes ? '· ' + ex.notes : ''}</div>
                        ${tutorialLinksHtml}
                    </div>
                    <div class="exercise-timer-inline">
                        <span id="exercise-timer-display">${TimerModule.formatTimeSec(Math.floor(this.exerciseElapsed / 1000))}</span>
                    </div>
                </div>

                ${setsLogHtml ? `
                    <table class="sets-table mt-12">
                        <thead><tr><th>Set</th><th>Weight</th><th>Reps</th><th>Time</th></tr></thead>
                        <tbody>${setsLogHtml}</tbody>
                    </table>
                ` : ''}

                ${setsRemaining > 0 ? `
                    <div class="set-input-row mt-12">
                        <div class="input-group" style="flex:1;">
                            <label>Weight (kg)</label>
                            <input type="number" class="input-field" id="set-weight-input" placeholder="0">
                        </div>
                        <div class="input-group" style="flex:1;">
                            <label>Reps</label>
                            <input type="number" class="input-field" id="set-reps-input" placeholder="${ex.targetReps}" value="${ex.targetReps}">
                        </div>
                        <button class="btn btn-primary" id="log-set-btn" style="align-self:flex-end;">✓ Log Set ${completedSets + 1}/${targetSets}</button>
                    </div>
                ` : ''}

                ${restTimerHtml}

                <div class="flex gap-8 mt-16">
                    ${setsRemaining <= 0 || completedSets >= 1 ? `<button class="btn btn-primary flex-1" id="complete-exercise-btn">✓ Complete Exercise</button>` : ''}
                    ${idx < session.exercises.length - 1 ? `<button class="btn btn-secondary flex-1" id="skip-exercise-btn">Skip →</button>` : ''}
                </div>
            </div>
        `;
    },

    bindActiveEvents(session) {
        document.getElementById('finish-workout-btn').addEventListener('click', () => this.finishSession());

        document.querySelectorAll('.step-item').forEach(step => {
            step.addEventListener('click', () => {
                const idx = parseInt(step.dataset.step);
                this.switchToExercise(idx, session);
            });
        });

        const logSetBtn = document.getElementById('log-set-btn');
        if (logSetBtn) {
            logSetBtn.addEventListener('click', () => this.logSet(session));
        }

        const completeBtn = document.getElementById('complete-exercise-btn');
        if (completeBtn) {
            completeBtn.addEventListener('click', () => this.completeExercise(session));
        }

        const skipBtn = document.getElementById('skip-exercise-btn');
        if (skipBtn) {
            skipBtn.addEventListener('click', () => this.skipExercise(session));
        }

        const skipRestBtn = document.getElementById('skip-rest-btn');
        if (skipRestBtn) {
            skipRestBtn.addEventListener('click', () => {
                TimerModule.resetRestTimer();
                const restSection = document.getElementById('rest-section');
                if (restSection) restSection.style.display = 'none';
            });
        }

        document.querySelectorAll('.preset-btn[data-rest]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.preset-btn[data-rest]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                TimerModule.startRestTimer(parseInt(btn.dataset.rest));
            });
        });

        const addBtn = document.getElementById('add-exercise-btn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.addCustomExercise(session));
        }
        const addInput = document.getElementById('new-exercise-name');
        if (addInput) {
            addInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addCustomExercise(session);
            });
        }
    },

    startExercise(idx) {
        const session = Storage.getActiveSession();
        if (!session || !session.exercises[idx]) return;

        this.currentExIdx = idx;
        this.exerciseElapsed = 0;

        if (session.exercises[idx].status !== 'done') {
            session.exercises[idx].startTime = Date.now();
            session.exercises[idx].status = 'active';
            Storage.saveActiveSession(session);
        }

        clearInterval(this.exerciseTimer);
        this.exerciseTimer = setInterval(() => {
            const ex = Storage.getActiveSession()?.exercises[this.currentExIdx];
            if (ex && ex.startTime && ex.status === 'active') {
                this.exerciseElapsed = Date.now() - ex.startTime;
                const el = document.getElementById('exercise-timer-display');
                if (el) el.textContent = TimerModule.formatTimeSec(Math.floor(this.exerciseElapsed / 1000));
            }
        }, 500);
    },

    switchToExercise(idx, session) {
        const current = session.exercises[this.currentExIdx];
        if (current && current.status === 'active') {
            current.endTime = Date.now();
            current.duration = current.endTime - current.startTime;
            current.status = 'done';
            Storage.saveActiveSession(session);
        }

        this.startExercise(idx);
        this.render();
    },

    logSet(session) {
        const weightInput = document.getElementById('set-weight-input');
        const repsInput = document.getElementById('set-reps-input');
        const weight = weightInput ? weightInput.value : '';
        const reps = repsInput ? repsInput.value : '';

        const ex = session.exercises[this.currentExIdx];
        if (!ex) return;

        ex.sets.push({
            weight: weight,
            reps: reps,
            time: this.exerciseElapsed,
            timestamp: Date.now()
        });

        Storage.saveActiveSession(session);
        this.currentSession = session;

        const targetSets = parseInt(ex.targetSets) || 3;
        if (ex.sets.length >= targetSets) {
            this.render();
            App.showToast(`All ${targetSets} sets done! Complete or add more.`, 'success');
        } else {
            const restSection = document.getElementById('rest-section');
            if (restSection) {
                restSection.style.display = 'flex';
                TimerModule.startRestTimer(60, () => {
                    const rs = document.getElementById('rest-section');
                    if (rs) rs.style.display = 'none';
                });
            }
            this.render();
            App.showToast(`Set ${ex.sets.length} logged!`, 'success');
        }
    },

    completeExercise(session) {
        const ex = session.exercises[this.currentExIdx];
        if (!ex) return;

        ex.endTime = Date.now();
        ex.duration = ex.startTime ? ex.endTime - ex.startTime : 0;
        ex.status = 'done';
        Storage.saveActiveSession(session);

        clearInterval(this.exerciseTimer);
        TimerModule.resetRestTimer();

        const nextIdx = session.exercises.findIndex((e, i) => i > this.currentExIdx && e.status !== 'done');
        if (nextIdx !== -1) {
            this.startExercise(nextIdx);
        } else {
            this.currentExIdx = session.exercises.length;
            clearInterval(this.exerciseTimer);
        }

        this.render();
        App.showToast(`${ex.name} complete! ${TimerModule.formatTimeSec(Math.floor(ex.duration / 1000))}`, 'success');
    },

    skipExercise(session) {
        const ex = session.exercises[this.currentExIdx];
        if (ex && ex.status === 'active') {
            ex.endTime = Date.now();
            ex.duration = ex.startTime ? ex.endTime - ex.startTime : 0;
            ex.status = 'done';
            Storage.saveActiveSession(session);
        }

        const nextIdx = session.exercises.findIndex((e, i) => i > this.currentExIdx && e.status !== 'done');
        if (nextIdx !== -1) {
            this.startExercise(nextIdx);
        } else {
            this.currentExIdx = session.exercises.length;
        }
        this.render();
    },

    addCustomExercise(session) {
        const input = document.getElementById('new-exercise-name');
        const name = input.value.trim();
        if (!name) return;

        session.exercises.push({
            name: name,
            targetSets: '3',
            targetReps: '10',
            notes: '',
            sets: [],
            startTime: null,
            endTime: null,
            duration: 0,
            status: 'pending'
        });
        Storage.saveActiveSession(session);

        const lib = Storage.getExerciseLibrary();
        if (!lib.includes(name)) {
            lib.push(name);
            Storage.saveExerciseLibrary(lib);
        }

        input.value = '';
        this.render();
    },

    finishSession() {
        const session = Storage.getActiveSession();
        if (!session) return;

        clearInterval(this.exerciseTimer);

        session.exercises.forEach(ex => {
            if (ex.status === 'active') {
                ex.endTime = Date.now();
                ex.duration = ex.startTime ? ex.endTime - ex.startTime : 0;
                ex.status = 'done';
            }
        });

        session.completed = true;
        session.endTime = Date.now();
        session.totalDuration = TimerModule.getElapsedMs();
        TimerModule.pauseWorkoutTimer();

        const workouts = Storage.getWorkouts();
        workouts.push(session);
        Storage.saveWorkouts(workouts);
        Storage.clearActiveSession();
        this.currentSession = null;
        this.currentExIdx = 0;

        this.showSessionSummary(session);
    },

    showSessionSummary(session) {
        const page = document.getElementById('page-workout');
        const totalMin = Math.floor(session.totalDuration / 60000);
        const totalSec = Math.floor((session.totalDuration % 60000) / 1000);

        const exerciseSummaryHtml = session.exercises.filter(ex => !ex.isWarmup && !ex.isCore).map(ex => {
            const totalSets = ex.sets.length;
            const totalReps = ex.sets.reduce((s, set) => s + (parseInt(set.reps) || 0), 0);
            const maxWeight = Math.max(0, ...ex.sets.map(s => parseFloat(s.weight) || 0));
            const durStr = ex.duration > 0 ? TimerModule.formatTimeSec(Math.floor(ex.duration / 1000)) : '—';
            return `
                <div class="session-exercise-row">
                    <div>
                        <strong>${ex.name}</strong>
                        <span class="text-sm text-muted" style="margin-left:8px;">${totalSets} sets · ${totalReps} reps</span>
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                        <span class="tag tag-purple">⏱ ${durStr}</span>
                        <span class="tag tag-green">${maxWeight > 0 ? maxWeight + ' kg' : '—'}</span>
                    </div>
                </div>
            `;
        }).join('');

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>🎉 Workout Complete!</h1>
                    <p class="subtitle">${session.planDay || 'Custom Workout'}</p>
                </div>
                <button class="btn btn-primary" id="back-to-workout">← Back</button>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon green">⏱️</div>
                    <div class="stat-info"><h3>${totalMin}m ${totalSec}s</h3><p>Total Duration</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon purple">💪</div>
                    <div class="stat-info"><h3>${session.exercises.filter(e => !e.isWarmup && !e.isCore).length}</h3><p>Exercises</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon blue">🔄</div>
                    <div class="stat-info"><h3>${session.exercises.reduce((t, ex) => t + ex.sets.length, 0)}</h3><p>Total Sets</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon orange">🔥</div>
                    <div class="stat-info"><h3>${session.exercises.reduce((t, ex) => t + ex.sets.reduce((s, set) => s + (parseInt(set.reps) || 0), 0), 0)}</h3><p>Total Reps</p></div>
                </div>
            </div>

            <div class="session-summary-card mt-16">
                <h3 class="section-title">📊 Exercise Breakdown</h3>
                ${exerciseSummaryHtml}
            </div>

            <div class="glass-card mt-24" id="ai-workout-suggestions">
                <h3 class="section-title">🤖 AI Analysis</h3>
                <p class="text-muted">Loading AI analysis...</p>
            </div>
        `;

        document.getElementById('back-to-workout').addEventListener('click', () => {
            TimerModule.resetWorkoutTimer();
            this.render();
        });

        this.getAISuggestions(session);
    },

    async getAISuggestions(session) {
        const container = document.getElementById('ai-workout-suggestions');
        if (!container) return;

        const apiKey = Storage.getApiKey();
        if (!apiKey || window.location.protocol === 'file:') {
            container.innerHTML = `<h3 class="section-title">🤖 AI Analysis</h3><p class="text-muted">Set your API key and use a local server for AI analysis.</p>`;
            return;
        }

        const exerciseDesc = session.exercises.filter(e => !e.isWarmup && !e.isCore).map(ex => {
            const setsDesc = ex.sets.map((s, i) => `Set ${i + 1}: ${s.weight || 0}kg × ${s.reps || 0} reps`).join(', ');
            const durStr = ex.duration > 0 ? `${Math.floor(ex.duration / 1000)}s` : 'N/A';
            return `${ex.name} (time: ${durStr}): ${setsDesc}`;
        }).join('\n');

        try {
            const response = await AIModule.callGroq(`Analyze this workout. Give 3-4 bullet points — form tips, progressive overload advice, and timing analysis. Be encouraging but honest.

${exerciseDesc}

Total: ${Math.floor(session.totalDuration / 60000)} min`);
            container.innerHTML = `<h3 class="section-title">🤖 AI Analysis</h3><div style="line-height:1.7;">${AIModule.formatAIResponse(response)}</div>`;
        } catch (e) {
            container.innerHTML = `<h3 class="section-title">🤖 AI Analysis</h3><p class="text-muted">Could not get AI analysis.</p>`;
        }
    },

    getPreviousData(exerciseName) {
        const workouts = Storage.getWorkouts();
        for (let i = workouts.length - 1; i >= 0; i--) {
            const ex = workouts[i].exercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase());
            if (ex && ex.sets.length > 0) {
                const best = ex.sets.reduce((max, s) => {
                    const w = parseFloat(s.weight) || 0;
                    return w > max.w ? { w, r: s.reps } : max;
                }, { w: 0, r: 0 });
                if (best.w > 0) return `${best.w}kg × ${best.r}`;
            }
        }
        return null;
    },

    formatDate(ts) {
        if (!ts) return '';
        const d = new Date(ts);
        const now = new Date();
        const diff = now - d;
        if (diff < 86400000) return 'Today';
        if (diff < 172800000) return 'Yesterday';
        return d.toLocaleDateString();
    }
};
