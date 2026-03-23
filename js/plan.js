const PlanModule = {
    render() {
        const page = document.getElementById('page-plan');
        const plan = Storage.getWorkoutPlan();
        const startDate = Storage.getPlanStartDate();

        if (!plan) {
            this.renderSetup(page);
        } else {
            this.renderPlan(page, plan, startDate);
        }
    },

    renderSetup(page) {
        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>My Plan</h1>
                    <p class="subtitle">Set up your weekly workout plan</p>
                </div>
            </div>

            <div class="glass-card-glow">
                <h3 class="section-title">📝 Paste Your Workout Plan</h3>
                <p class="text-sm text-muted mb-16">Paste your full workout plan below. Include day labels (Day 1, Day 2...), exercises with sets × reps, warm-up, diet info — the AI will parse everything.</p>
                <textarea class="input-field w-full" id="plan-raw-input" rows="16" placeholder="Example:
Day 1: Push (Chest Focus)
Warm-up (10 min)
- Arm circles – 1 min
- Light pushups – 10

Workout
1. Incline pushups 3×10
2. Band chest press 3×10
3. Front raises 3×12

Core
- Plank 3×30 sec

Day 2: Pull (Biceps Focus)
..."></textarea>
                <div class="flex gap-8 mt-16">
                    <button class="btn btn-primary flex-1" id="parse-plan-btn">🤖 Parse with AI</button>
                    <button class="btn btn-secondary flex-1" id="manual-plan-btn">✏️ Manual Setup</button>
                </div>
                <div id="plan-parsing" style="display:none;" class="text-sm text-muted mt-12">
                    <span class="typing-dots" style="display:inline-flex;gap:3px;">
                        <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both;display:inline-block;"></span>
                        <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both 0.2s;display:inline-block;"></span>
                        <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both 0.4s;display:inline-block;"></span>
                    </span>
                    AI is analyzing your workout plan...
                </div>
            </div>
        `;

        document.getElementById('parse-plan-btn').addEventListener('click', () => this.parsePlanWithAI());
        document.getElementById('manual-plan-btn').addEventListener('click', () => this.showManualSetup(page));
    },

    showManualSetup(page) {
        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Manual Plan Setup</h1>
                    <p class="subtitle">Add your workout days one by one</p>
                </div>
                <button class="btn btn-secondary" id="back-to-setup">← Back</button>
            </div>

            <div id="manual-days-container"></div>

            <button class="btn btn-secondary w-full mt-16" id="add-day-btn">+ Add Day</button>
            <button class="btn btn-primary w-full mt-16" id="save-manual-plan">💾 Save Plan</button>
        `;

        this.manualDays = [this.emptyDay(1)];
        this.renderManualDays();

        document.getElementById('back-to-setup').addEventListener('click', () => this.render());
        document.getElementById('add-day-btn').addEventListener('click', () => {
            this.manualDays.push(this.emptyDay(this.manualDays.length + 1));
            this.renderManualDays();
        });
        document.getElementById('save-manual-plan').addEventListener('click', () => this.saveManualPlan());
    },

    emptyDay(num) {
        return { dayNum: num, name: `Day ${num}`, type: '', warmup: '', exercises: '', core: '', notes: '' };
    },

    renderManualDays() {
        const container = document.getElementById('manual-days-container');
        container.innerHTML = this.manualDays.map((day, i) => `
            <div class="glass-card mb-16">
                <div class="exercise-header mb-12">
                    <h3 class="section-title" style="margin:0;">📅 Day ${i + 1}</h3>
                    ${this.manualDays.length > 1 ? `<button class="btn-icon btn-danger" data-remove-day="${i}" style="width:28px;height:28px;font-size:14px;">✕</button>` : ''}
                </div>
                <div class="form-row mb-12">
                    <div class="input-group">
                        <label>Day Name</label>
                        <input type="text" class="input-field manual-day-name" data-day="${i}" value="${day.name}" placeholder="e.g. Push Day">
                    </div>
                    <div class="input-group">
                        <label>Type</label>
                        <select class="input-field manual-day-type" data-day="${i}">
                            <option value="push" ${day.type === 'push' ? 'selected' : ''}>Push</option>
                            <option value="pull" ${day.type === 'pull' ? 'selected' : ''}>Pull</option>
                            <option value="legs" ${day.type === 'legs' ? 'selected' : ''}>Legs</option>
                            <option value="full" ${day.type === 'full' ? 'selected' : ''}>Full Body</option>
                            <option value="cardio" ${day.type === 'cardio' ? 'selected' : ''}>Cardio</option>
                            <option value="rest" ${day.type === 'rest' ? 'selected' : ''}>Rest Day</option>
                        </select>
                    </div>
                </div>
                <div class="input-group mb-12">
                    <label>Warm-up</label>
                    <textarea class="input-field manual-day-warmup" data-day="${i}" rows="2" placeholder="Arm circles 1 min, Light pushups 10...">${day.warmup}</textarea>
                </div>
                <div class="input-group mb-12">
                    <label>Exercises (one per line: name sets×reps)</label>
                    <textarea class="input-field manual-day-exercises" data-day="${i}" rows="5" placeholder="Incline pushups 3×10&#10;Band chest press 3×10&#10;Front raises 3×12">${day.exercises}</textarea>
                </div>
                <div class="input-group mb-12">
                    <label>Core / Finisher</label>
                    <textarea class="input-field manual-day-core" data-day="${i}" rows="2" placeholder="Plank 3×30 sec...">${day.core}</textarea>
                </div>
                <div class="input-group">
                    <label>Notes</label>
                    <textarea class="input-field manual-day-notes" data-day="${i}" rows="2" placeholder="Any special instructions...">${day.notes}</textarea>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('[data-remove-day]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.closest('[data-remove-day]').dataset.removeDay);
                this.manualDays.splice(idx, 1);
                this.renderManualDays();
            });
        });
    },

    saveManualPlan() {
        const days = this.manualDays.map((day, i) => {
            const nameEl = document.querySelector(`.manual-day-name[data-day="${i}"]`);
            const typeEl = document.querySelector(`.manual-day-type[data-day="${i}"]`);
            const warmupEl = document.querySelector(`.manual-day-warmup[data-day="${i}"]`);
            const exEl = document.querySelector(`.manual-day-exercises[data-day="${i}"]`);
            const coreEl = document.querySelector(`.manual-day-core[data-day="${i}"]`);
            const notesEl = document.querySelector(`.manual-day-notes[data-day="${i}"]`);

            const exercises = exEl.value.trim().split('\n').filter(l => l.trim()).map(line => {
                const match = line.match(/^(?:\d+\.\s*)?(.+?)\s+(\d+)[x×](\d+.*)$/i);
                if (match) {
                    return { name: match[1].trim(), sets: match[2], reps: match[3].trim() };
                }
                return { name: line.trim(), sets: '', reps: '' };
            });

            return {
                dayNum: i + 1,
                name: nameEl.value.trim() || `Day ${i + 1}`,
                type: typeEl.value,
                warmup: warmupEl.value.trim().split('\n').filter(l => l.trim()),
                exercises: exercises,
                core: coreEl.value.trim().split('\n').filter(l => l.trim()),
                notes: notesEl.value.trim()
            };
        });

        Storage.saveWorkoutPlan({ days, cycleDays: days.length });
        Storage.savePlanStartDate(new Date().toISOString());
        App.showToast('Workout plan saved! 🎉', 'success');
        this.render();
    },

    async parsePlanWithAI() {
        const input = document.getElementById('plan-raw-input');
        const raw = input.value.trim();
        if (!raw) {
            App.showToast('Please paste your workout plan first.', 'error');
            return;
        }

        const apiKey = Storage.getApiKey();
        if (!apiKey) {
            App.showToast('Set your Groq API key in Settings first.', 'error');
            return;
        }

        if (window.location.protocol === 'file:') {
            App.showToast('API calls need a local server. Run: npx serve in the project folder, then open localhost URL.', 'error');
            return;
        }

        const parsing = document.getElementById('plan-parsing');
        const parseBtn = document.getElementById('parse-plan-btn');
        if (parsing) parsing.style.display = 'block';
        if (parseBtn) parseBtn.disabled = true;

        try {
            const response = await AIModule.callGroq(`You are a workout plan parser. Parse the following workout plan into structured JSON. Return ONLY valid JSON, no extra text, no markdown code fences.

The JSON should be an object with:
- "days": array of day objects, each with:
  - "dayNum": number
  - "name": string (e.g. "Push - Chest Focus")  
  - "type": one of "push", "pull", "legs", "full", "cardio", "rest"
  - "warmup": array of strings (each warm-up activity)
  - "exercises": array of objects with "name" (string), "sets" (string), "reps" (string), "notes" (string, optional tips like "slow reps")
  - "core": array of strings (each core exercise)
  - "notes": string (any special notes for that day)
- "cycleDays": number (total days before the cycle repeats)
- "diet": object with "preworkout" (string), "daily" (array of strings), "proteinTarget" (string)
- "progression": array of strings (progression tips)
- "rules": array of strings (rules to follow)

Here is the workout plan to parse:

${raw}`);

            let parsed;
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsed = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('AI returned no valid JSON');
            }

            if (!parsed.days || !Array.isArray(parsed.days) || parsed.days.length === 0) {
                throw new Error('No workout days found in parsed plan');
            }

            Storage.saveWorkoutPlan(parsed);
            Storage.savePlanStartDate(new Date().toISOString());

            if (parsing) parsing.style.display = 'none';
            if (parseBtn) parseBtn.disabled = false;
            App.showToast('Plan parsed and saved! 🎉', 'success');
            this.render();
        } catch (e) {
            if (parsing) parsing.style.display = 'none';
            if (parseBtn) parseBtn.disabled = false;
            console.error('Plan parse error:', e);

            if (e.message && e.message.includes('Failed to fetch')) {
                App.showToast('Network error. Use a local server (npx serve) instead of opening the file directly.', 'error');
            } else {
                App.showToast('Failed to parse plan: ' + (e.message || 'Unknown error. Try manual setup.'), 'error');
            }
        }
    },

    renderPlan(page, plan, startDate) {
        const todayDayNum = this.getTodayDayNum(plan, startDate);
        const todayDay = plan.days.find(d => d.dayNum === todayDayNum) || plan.days[0];

        const dayColors = {
            push: { bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', icon: '🟥' },
            pull: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.2)', color: '#3b82f6', icon: '🟦' },
            legs: { bg: 'rgba(34, 197, 94, 0.1)', border: 'rgba(34, 197, 94, 0.2)', color: '#22c55e', icon: '🟩' },
            rest: { bg: 'rgba(250, 204, 21, 0.1)', border: 'rgba(250, 204, 21, 0.2)', color: '#facc15', icon: '🟨' },
            full: { bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.2)', color: '#a855f7', icon: '🟪' },
            cardio: { bg: 'rgba(249, 115, 22, 0.1)', border: 'rgba(249, 115, 22, 0.2)', color: '#f97316', icon: '🟧' }
        };

        const weekScheduleHtml = plan.days.map(d => {
            const c = dayColors[d.type] || dayColors.rest;
            const isToday = d.dayNum === todayDayNum;
            return `
                <div class="plan-day-chip ${isToday ? 'plan-day-today' : ''}" 
                     data-view-day="${d.dayNum}"
                     style="background:${c.bg};border:1px solid ${isToday ? c.color : c.border};cursor:pointer;">
                    <span style="font-size:11px;color:var(--text-muted);">Day ${d.dayNum}</span>
                    <span style="font-size:14px;">${c.icon}</span>
                    <span style="font-size:12px;font-weight:600;color:${c.color};">${d.type ? d.type.charAt(0).toUpperCase() + d.type.slice(1) : 'Day'}</span>
                    ${isToday ? '<span class="tag tag-green" style="font-size:9px;">TODAY</span>' : ''}
                </div>
            `;
        }).join('');

        const todayColor = dayColors[todayDay.type] || dayColors.rest;
        const todayDetailHtml = this.renderDayDetail(todayDay, todayColor);

        const dietHtml = plan.diet ? `
            <div class="glass-card mt-24">
                <h3 class="section-title">🥗 Diet Plan</h3>
                ${plan.diet.preworkout ? `<div class="mb-12"><span class="tag tag-orange">Pre-Workout</span> <span class="text-sm" style="margin-left:4px;">${plan.diet.preworkout}</span></div>` : ''}
                ${plan.diet.daily && plan.diet.daily.length > 0 ? `
                    <div class="mb-12">
                        <span class="text-sm text-muted">Daily essentials:</span>
                        <ul class="food-list" style="margin-top:8px;">
                            ${plan.diet.daily.map(item => `<li class="food-item"><span class="food-item-name">${item}</span></li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
                ${plan.diet.proteinTarget ? `<div class="tag tag-green">🎯 ${plan.diet.proteinTarget}</div>` : ''}
            </div>
        ` : '';

        const progressionHtml = plan.progression && plan.progression.length > 0 ? `
            <div class="glass-card mt-16">
                <h3 class="section-title">📈 Progression</h3>
                ${plan.progression.map(p => `<div style="padding:6px 0;font-size:14px;">• ${p}</div>`).join('')}
            </div>
        ` : '';

        const rulesHtml = plan.rules && plan.rules.length > 0 ? `
            <div class="glass-card mt-16">
                <h3 class="section-title">⚠️ Rules</h3>
                ${plan.rules.map(r => `<div style="padding:6px 0;font-size:14px;">• ${r}</div>`).join('')}
            </div>
        ` : '';

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>My Plan</h1>
                    <p class="subtitle">Day ${todayDayNum} of ${plan.cycleDays || plan.days.length} — ${todayDay.name || todayDay.type}</p>
                </div>
                <div style="display:flex;gap:8px;">
                    <button class="btn btn-primary" id="start-today-workout">💪 Start Today's Workout</button>
                    <button class="btn btn-danger btn-sm" id="reset-plan-btn">🗑️ Delete Plan</button>
                </div>
            </div>

            <div class="plan-week-bar mb-24">
                ${weekScheduleHtml}
            </div>

            <div id="day-detail-view">
                ${todayDetailHtml}
            </div>

            <div class="two-col mt-24">
                <div>${dietHtml}${progressionHtml}</div>
                <div>${rulesHtml}</div>
            </div>
        `;

        this.bindPlanEvents(plan, dayColors);
    },

    renderDayDetail(day, color) {
        if (day.type === 'rest') {
            return `
                <div class="glass-card" style="background:${color.bg};border-color:${color.border};">
                    <h3 class="section-title" style="color:${color.color};">${color.icon} ${day.name}</h3>
                    <div class="empty-state" style="padding:32px;">
                        <div style="font-size:48px;">😴</div>
                        <h3>Rest Day</h3>
                        <p>${day.notes || 'Walk 20–30 min, stretch, and recover.'}</p>
                    </div>
                </div>
            `;
        }

        const warmupHtml = day.warmup && day.warmup.length > 0 ? `
            <div class="mb-16">
                <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">🔥 Warm-up</h4>
                ${day.warmup.map(w => `<div style="padding:4px 0;font-size:14px;color:var(--text-secondary);">• ${w}</div>`).join('')}
            </div>
            <div class="divider"></div>
        ` : '';

        const exercisesHtml = day.exercises && day.exercises.length > 0 ? day.exercises.map((ex, i) => `
            <div class="plan-exercise-row">
                <div class="plan-exercise-num">${i + 1}</div>
                <div class="flex-1">
                    <div class="plan-exercise-name">${ex.name}</div>
                    ${ex.notes ? `<div class="text-sm text-muted">👉 ${ex.notes}</div>` : ''}
                </div>
                <div class="plan-exercise-sets">
                    ${ex.sets && ex.reps ? `<span class="tag tag-green">${ex.sets}×${ex.reps}</span>` : ''}
                </div>
            </div>
        `).join('') : '';

        const coreHtml = day.core && day.core.length > 0 ? `
            <div class="divider"></div>
            <div>
                <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">🎯 Core / Finisher</h4>
                ${day.core.map(c => `<div style="padding:4px 0;font-size:14px;color:var(--text-secondary);">• ${c}</div>`).join('')}
            </div>
        ` : '';

        return `
            <div class="glass-card" style="background:${color.bg};border:1px solid ${color.border};">
                <h3 class="section-title" style="color:${color.color};">${color.icon} ${day.name}</h3>
                ${warmupHtml}
                <div class="mb-12">
                    <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">💪 Exercises</h4>
                    ${exercisesHtml}
                </div>
                ${coreHtml}
                ${day.notes ? `<div class="divider"></div><p class="text-sm text-muted">📝 ${day.notes}</p>` : ''}
            </div>
        `;
    },

    bindPlanEvents(plan, dayColors) {
        document.querySelectorAll('[data-view-day]').forEach(chip => {
            chip.addEventListener('click', () => {
                const dayNum = parseInt(chip.dataset.viewDay);
                const day = plan.days.find(d => d.dayNum === dayNum);
                if (!day) return;
                const color = dayColors[day.type] || dayColors.rest;
                const detailView = document.getElementById('day-detail-view');
                if (detailView) detailView.innerHTML = this.renderDayDetail(day, color);
            });
        });

        const startBtn = document.getElementById('start-today-workout');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                const todayDayNum = this.getTodayDayNum(plan, Storage.getPlanStartDate());
                const todayDay = plan.days.find(d => d.dayNum === todayDayNum) || plan.days[0];

                if (todayDay.type === 'rest') {
                    App.showToast("It's a rest day! Take it easy. 😴", 'info');
                    return;
                }

                const session = {
                    id: Date.now(),
                    startTime: Date.now(),
                    exercises: todayDay.exercises.map(ex => ({
                        name: ex.name,
                        sets: Array.from({ length: parseInt(ex.sets) || 3 }, () => ({ weight: '', reps: ex.reps || '' })),
                        startTime: Date.now()
                    })),
                    completed: false,
                    planDay: todayDay.name
                };

                Storage.saveActiveSession(session);
                TimerModule.resetWorkoutTimer();
                TimerModule.startWorkoutTimer();
                window.location.hash = '#workout';
                App.showToast(`Started ${todayDay.name} workout! 💪`, 'success');
            });
        }

        const resetBtn = document.getElementById('reset-plan-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to reset your workout plan?')) {
                    Storage.removeWorkoutPlan();
                    Storage.removePlanStartDate();
                    App.showToast('Plan reset.', 'info');
                    this.render();
                }
            });
        }
    },

    getTodayDayNum(plan, startDate) {
        if (!startDate) return 1;
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((today - start) / 86400000);
        const cycle = plan.cycleDays || plan.days.length;
        return (diffDays % cycle) + 1;
    }
};
