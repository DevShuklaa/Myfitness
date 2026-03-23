const StatsModule = {
    render() {
        const page = document.getElementById('page-stats');
        const workouts = Storage.getWorkouts();

        if (workouts.length === 0) {
            page.innerHTML = `
                <div class="page-header">
                    <div><h1>Stats</h1><p class="subtitle">Track your growth and progression</p></div>
                </div>
                <div class="glass-card text-center" style="padding:48px;">
                    <div style="font-size:48px;margin-bottom:16px;">📊</div>
                    <h3>No data yet</h3>
                    <p class="text-muted">Complete some workouts to see your progression stats here!</p>
                </div>
            `;
            return;
        }

        const exerciseData = this.buildExerciseHistory(workouts);
        const exerciseNames = Object.keys(exerciseData).filter(n => n !== '🔥 Warm-up' && n !== '🎯 Core / Finisher');

        const exerciseCardsHtml = exerciseNames.map(name => {
            const data = exerciseData[name];
            if (data.length < 1) return '';

            const timeHistory = data.map(d => ({
                date: new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
                duration: d.duration,
                sets: d.sets,
                reps: d.totalReps,
                maxWeight: d.maxWeight
            }));

            const latest = timeHistory[timeHistory.length - 1];
            const prev = timeHistory.length > 1 ? timeHistory[timeHistory.length - 2] : null;

            let growthTag = '';
            let growthPct = 0;
            if (prev && prev.duration > 0 && latest.duration > 0) {
                growthPct = ((prev.duration - latest.duration) / prev.duration * 100).toFixed(0);
                if (latest.duration < prev.duration) {
                    growthTag = `<span class="tag tag-green">↓ ${Math.abs(growthPct)}% faster</span>`;
                } else if (latest.duration > prev.duration) {
                    growthTag = `<span class="tag tag-red">↑ ${Math.abs(growthPct)}% slower</span>`;
                } else {
                    growthTag = `<span class="tag tag-blue">= Same pace</span>`;
                }
            }

            const barMaxDur = Math.max(...timeHistory.map(h => h.duration), 1);

            const barsHtml = timeHistory.slice(-8).map(h => {
                const pct = (h.duration / barMaxDur * 100).toFixed(0);
                const isLatest = h === latest;
                const color = isLatest ? 'var(--neon-green)' : 'var(--neon-purple)';
                return `
                    <div class="stat-bar-col">
                        <div class="stat-bar" style="height:${Math.max(pct, 5)}%;background:${color};"></div>
                        <span class="stat-bar-label">${TimerModule.formatTimeSec(Math.floor(h.duration / 1000))}</span>
                        <span class="stat-bar-date">${h.date}</span>
                    </div>
                `;
            }).join('');

            const avgDuration = data.reduce((t, d) => t + d.duration, 0) / data.length;
            const bestDuration = Math.min(...data.map(d => d.duration).filter(d => d > 0));

            return `
                <div class="glass-card mb-16">
                    <div class="exercise-header">
                        <div>
                            <div class="exercise-name">🏋️ ${name}</div>
                            <div class="text-sm text-muted">${data.length} session${data.length !== 1 ? 's' : ''} tracked</div>
                        </div>
                        ${growthTag}
                    </div>

                    <div class="stat-bars-container mt-16">
                        ${barsHtml}
                    </div>

                    <div class="stats-grid mt-16" style="grid-template-columns:repeat(4,1fr);">
                        <div class="text-center">
                            <div style="font-size:18px;font-weight:700;color:var(--neon-green);">${TimerModule.formatTimeSec(Math.floor(latest.duration / 1000))}</div>
                            <div class="text-sm text-muted">Latest</div>
                        </div>
                        <div class="text-center">
                            <div style="font-size:18px;font-weight:700;color:var(--neon-purple);">${TimerModule.formatTimeSec(Math.floor(avgDuration / 1000))}</div>
                            <div class="text-sm text-muted">Average</div>
                        </div>
                        <div class="text-center">
                            <div style="font-size:18px;font-weight:700;color:var(--neon-blue);">${TimerModule.formatTimeSec(Math.floor(bestDuration / 1000))}</div>
                            <div class="text-sm text-muted">Best</div>
                        </div>
                        <div class="text-center">
                            <div style="font-size:18px;font-weight:700;color:var(--neon-orange);">${latest.maxWeight > 0 ? latest.maxWeight + 'kg' : '—'}</div>
                            <div class="text-sm text-muted">Max Weight</div>
                        </div>
                    </div>
                </div>
            `;
        }).filter(Boolean).join('');

        const overviewData = this.buildOverview(workouts);

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Stats & Growth</h1>
                    <p class="subtitle">Track your progression over time</p>
                </div>
                <button class="btn btn-purple" id="ai-analyze-btn">🤖 AI Analysis</button>
            </div>

            <div class="stats-grid mb-24">
                <div class="stat-card">
                    <div class="stat-icon green">📈</div>
                    <div class="stat-info"><h3>${overviewData.totalSessions}</h3><p>Total Sessions</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon purple">⏱️</div>
                    <div class="stat-info"><h3>${TimerModule.formatTimeSec(Math.floor(overviewData.avgSessionTime / 1000))}</h3><p>Avg Session</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon blue">💪</div>
                    <div class="stat-info"><h3>${overviewData.totalExercises}</h3><p>Exercises Done</p></div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon orange">🔥</div>
                    <div class="stat-info"><h3>${overviewData.totalVolume.toLocaleString()} kg</h3><p>Total Volume</p></div>
                </div>
            </div>

            <h3 class="section-title mb-16">📊 Exercise Progression</h3>
            ${exerciseCardsHtml || '<p class="text-muted">No per-exercise timing data yet. Complete a workout with the new step-by-step flow to see progression.</p>'}

            <div class="glass-card mt-24" id="ai-stats-analysis" style="display:none;">
                <h3 class="section-title">🤖 AI Growth Analysis</h3>
                <p class="text-muted">Loading analysis...</p>
            </div>
        `;

        document.getElementById('ai-analyze-btn').addEventListener('click', () => this.runAIAnalysis(exerciseData));
    },

    buildExerciseHistory(workouts) {
        const history = {};
        workouts.forEach(w => {
            w.exercises.forEach(ex => {
                if (ex.isWarmup || ex.isCore) return;
                if (!history[ex.name]) history[ex.name] = [];
                history[ex.name].push({
                    date: w.endTime || w.startTime,
                    duration: ex.duration || 0,
                    sets: ex.sets.length,
                    totalReps: ex.sets.reduce((t, s) => t + (parseInt(s.reps) || 0), 0),
                    maxWeight: Math.max(0, ...ex.sets.map(s => parseFloat(s.weight) || 0))
                });
            });
        });
        return history;
    },

    buildOverview(workouts) {
        const totalSessions = workouts.length;
        const avgSessionTime = workouts.reduce((t, w) => t + (w.totalDuration || 0), 0) / (totalSessions || 1);
        const totalExercises = workouts.reduce((t, w) => t + w.exercises.filter(e => !e.isWarmup && !e.isCore).length, 0);
        const totalVolume = workouts.reduce((t, w) =>
            t + w.exercises.reduce((et, e) =>
                et + e.sets.reduce((st, s) => st + (parseFloat(s.weight) || 0) * (parseInt(s.reps) || 0), 0), 0), 0);

        return { totalSessions, avgSessionTime, totalExercises, totalVolume: Math.round(totalVolume) };
    },

    async runAIAnalysis(exerciseData) {
        const container = document.getElementById('ai-stats-analysis');
        if (!container) return;
        container.style.display = 'block';

        const apiKey = Storage.getApiKey();
        if (!apiKey || window.location.protocol === 'file:') {
            container.innerHTML = `<h3 class="section-title">🤖 AI Growth Analysis</h3><p class="text-muted">Set API key and use a local server for AI analysis.</p>`;
            return;
        }

        const summary = Object.entries(exerciseData).map(([name, data]) => {
            if (data.length === 0) return '';
            const times = data.map(d => `${TimerModule.formatTimeSec(Math.floor(d.duration / 1000))}`).join(' → ');
            const avgDur = data.reduce((t, d) => t + d.duration, 0) / data.length;
            return `${name}: Times [${times}], Avg: ${TimerModule.formatTimeSec(Math.floor(avgDur / 1000))}, Sessions: ${data.length}`;
        }).filter(Boolean).join('\n');

        container.innerHTML = `<h3 class="section-title">🤖 AI Growth Analysis</h3><p class="text-muted">Analyzing your progression data...</p>`;

        try {
            const response = await AIModule.callGroq(`You are a fitness analyst. Analyze this exercise timing data and determine if the user is making real progress or just rushing through exercises.

RULES FOR ANALYSIS:
- If exercise time DECREASES consistently over sessions = GROWTH (getting more efficient/stronger)
- But if time drops TOO FAST (e.g. 50%+ drop in 1-2 sessions) = SUSPICIOUS (might be doing exercises too fast/carelessly)
- If time is VERY LOW for the exercise type (e.g. < 30 seconds for a compound movement) = BAD FORM likely
- Look at rep counts and weight too — if those didn't increase but time dropped, that's suspicious
- Be encouraging but honest

EXERCISE DATA:
${summary}

Provide:
1. Overall assessment (1-2 sentences)
2. Per-exercise analysis (which ones show real growth vs suspicious patterns)
3. Recommendations (what to focus on next)

Format with clear headers and bullet points.`);

            container.innerHTML = `<h3 class="section-title">🤖 AI Growth Analysis</h3><div style="line-height:1.7;">${AIModule.formatAIResponse(response)}</div>`;
        } catch (e) {
            container.innerHTML = `<h3 class="section-title">🤖 AI Growth Analysis</h3><p class="text-muted">Could not get AI analysis. Check your API key.</p>`;
        }
    }
};
