const CaloriesModule = {
    render() {
        const page = document.getElementById('page-calories');
        const profile = Storage.getProfile();
        const todayLog = this.getTodayLog();
        const targetCal = this.calculateDailyCalories(profile);
        const consumed = todayLog.reduce((t, f) => t + (f.calories || 0), 0);
        const remaining = Math.max(0, targetCal - consumed);
        const pct = targetCal > 0 ? Math.min(100, (consumed / targetCal) * 100) : 0;
        const circumference = 2 * Math.PI * 88;
        const offset = circumference * (1 - pct / 100);
        const progressColor = pct > 100 ? 'var(--neon-red)' : pct > 75 ? 'var(--neon-orange)' : 'var(--neon-green)';

        const foodListHtml = todayLog.length > 0 ? todayLog.map((f, i) => `
            <li class="food-item">
                <div>
                    <span class="food-item-name">${f.name}</span>
                    <span class="text-sm text-muted" style="margin-left:8px;">${f.quantity || ''}</span>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                    <span class="food-item-cal">${f.calories} kcal</span>
                    <button class="btn-icon" style="width:24px;height:24px;font-size:12px;" data-action="remove-food" data-idx="${i}">✕</button>
                </div>
            </li>
        `).join('') : '<li class="empty-state" style="padding:24px;"><div class="empty-state-icon">🍽️</div><h3>No food logged today</h3><p>Type what you ate to log calories</p></li>';

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Calories</h1>
                    <p class="subtitle">Track your nutrition and daily intake</p>
                </div>
            </div>

            <div class="two-col">
                <div class="glass-card-glow">
                    <h3 class="section-title">🔥 Today's Intake</h3>
                    <div class="calorie-meter">
                        <svg viewBox="0 0 200 200">
                            <circle class="track" cx="100" cy="100" r="88"/>
                            <circle class="progress" cx="100" cy="100" r="88"
                                stroke-dasharray="${circumference}"
                                stroke-dashoffset="${offset}"
                                stroke="${progressColor}"
                                style="filter: drop-shadow(0 0 6px ${progressColor});"/>
                        </svg>
                        <div class="calorie-info">
                            <div class="value" style="color:${progressColor}">${consumed}</div>
                            <div class="label">of ${targetCal} kcal</div>
                        </div>
                    </div>

                    <div class="stats-grid" style="grid-template-columns:1fr 1fr 1fr;margin-top:16px;">
                        <div class="text-center">
                            <div style="font-size:20px;font-weight:700;color:var(--neon-green);">${consumed}</div>
                            <div class="text-sm text-muted">Consumed</div>
                        </div>
                        <div class="text-center">
                            <div style="font-size:20px;font-weight:700;color:var(--neon-purple);">${targetCal}</div>
                            <div class="text-sm text-muted">Target</div>
                        </div>
                        <div class="text-center">
                            <div style="font-size:20px;font-weight:700;color:var(--neon-orange);">${remaining}</div>
                            <div class="text-sm text-muted">Remaining</div>
                        </div>
                    </div>
                </div>

                <div class="glass-card">
                    <h3 class="section-title">🍽️ Food Log</h3>
                    <div class="food-input-row">
                        <input type="text" class="input-field" id="food-name-input" placeholder="e.g. 3 chapati, 1 bowl dal, 200g rice, 2 eggs">
                        <button class="btn btn-primary" id="add-food-btn">+ Add</button>
                    </div>
                    <div id="food-estimating" style="display:none;" class="text-sm text-muted mb-12">
                        <span class="typing-dots" style="display:inline-flex;gap:3px;">
                            <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both;display:inline-block;"></span>
                            <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both 0.2s;display:inline-block;"></span>
                            <span style="width:4px;height:4px;border-radius:50%;background:var(--text-muted);animation:blink 1.4s infinite both 0.4s;display:inline-block;"></span>
                        </span>
                        Estimating calories with AI...
                    </div>
                    <ul class="food-list" id="food-list">${foodListHtml}</ul>
                </div>
            </div>

            <div class="glass-card mt-24">
                <h3 class="section-title">📏 Calorie Needs Calculator</h3>
                <p class="text-sm text-muted mb-16">Based on your profile (set in Profile page). Uses the Mifflin-St Jeor equation.</p>
                <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);">
                    <div class="stat-card">
                        <div class="stat-info">
                            <h3>${this.calculateBMR(profile)}</h3>
                            <p>BMR (kcal)</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <h3>${this.calculateTDEE(profile)}</h3>
                            <p>TDEE (kcal)</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <h3>${targetCal}</h3>
                            <p>Goal (kcal)</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-info">
                            <h3>${profile.goal ? profile.goal.replace('_', ' ') : 'Not set'}</h3>
                            <p>Your Goal</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    },

    bindEvents() {
        document.getElementById('add-food-btn').addEventListener('click', () => this.addFood());
        document.getElementById('food-name-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addFood();
        });
        document.querySelectorAll('[data-action="remove-food"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.closest('[data-action="remove-food"]').dataset.idx);
                this.removeFood(idx);
            });
        });
    },

    async addFood() {
        const input = document.getElementById('food-name-input');
        const rawInput = input.value.trim();
        if (!rawInput) return;

        const estimating = document.getElementById('food-estimating');
        if (estimating) estimating.style.display = 'block';

        let foodName = rawInput;
        let quantity = '';
        let calories = 0;
        const apiKey = Storage.getApiKey();

        if (apiKey) {
            try {
                const response = await AIModule.callGroq(`You are a precise nutrition calculator for Indian and international foods. The user ate: "${rawInput}".

IMPORTANT: Consider the exact quantity mentioned. For example:
- "3 chapati" = 3 chapatis (not 1)
- "1 bowl dal" = approx 200ml
- "200g rice" = 200 grams of cooked rice
- "2 eggs" = 2 eggs
- "1 glass milk" = approx 250ml

Reply with ONLY a JSON object in this exact format, nothing else:
{"food": "food name", "quantity": "amount described", "calories": number}

The calories must be the TOTAL for the full quantity mentioned. Be accurate for common Indian foods like roti, chapati, dal, rice, paneer, etc.`);
                const jsonMatch = response.match(/\{[\s\S]*?\}/);
                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);
                    foodName = parsed.food || rawInput;
                    quantity = parsed.quantity || '';
                    calories = parseInt(parsed.calories) || 0;
                }
                if (!calories) calories = this.estimateCaloriesFallback(rawInput);
            } catch (e) {
                calories = this.estimateCaloriesFallback(rawInput);
            }
        } else {
            calories = this.estimateCaloriesFallback(rawInput);
        }

        if (estimating) estimating.style.display = 'none';

        const today = new Date().toDateString();
        const log = Storage.getFoodLog();
        log.push({
            name: foodName,
            quantity: quantity,
            calories: calories,
            date: today,
            timestamp: Date.now()
        });
        Storage.saveFoodLog(log);
        input.value = '';
        this.render();
        App.showToast(`Added ${foodName}${quantity ? ' (' + quantity + ')' : ''} — ${calories} kcal`, 'success');
    },

    removeFood(idx) {
        const today = new Date().toDateString();
        const log = Storage.getFoodLog();
        const todayItems = [];
        const otherItems = [];
        log.forEach(f => {
            if (f.date === today) todayItems.push(f);
            else otherItems.push(f);
        });
        todayItems.splice(idx, 1);
        Storage.saveFoodLog([...otherItems, ...todayItems]);
        this.render();
    },

    getTodayLog() {
        const today = new Date().toDateString();
        return Storage.getFoodLog().filter(f => f.date === today);
    },

    estimateCaloriesFallback(name) {
        const cal = {
            'egg': 78, 'eggs': 78, 'rice': 130, 'chicken': 239, 'bread': 79,
            'milk': 149, 'banana': 105, 'apple': 95, 'roti': 120, 'chapati': 120,
            'dal': 180, 'paneer': 265, 'salad': 50, 'oats': 150, 'protein shake': 120,
            'coffee': 5, 'tea': 2, 'juice': 110, 'pasta': 220, 'fish': 206,
            'rajma': 210, 'chana': 180, 'soya': 170, 'peanut': 170,
            'curd': 100, 'dahi': 100, 'idli': 58, 'dosa': 133, 'paratha': 200,
            'poha': 180, 'upma': 190, 'samosa': 262, 'naan': 260
        };
        const lower = name.toLowerCase();

        const numMatch = lower.match(/^(\d+)\s*/);
        const multiplier = numMatch ? parseInt(numMatch[1]) : 1;

        for (const [key, val] of Object.entries(cal)) {
            if (lower.includes(key)) return val * multiplier;
        }
        return 200 * multiplier;
    },

    calculateBMR(profile) {
        const w = parseFloat(profile.weight) || 70;
        const h = parseFloat(profile.height) || 170;
        const a = parseFloat(profile.age) || 25;
        if (profile.gender === 'female') {
            return Math.round(10 * w + 6.25 * h - 5 * a - 161);
        }
        return Math.round(10 * w + 6.25 * h - 5 * a + 5);
    },

    calculateTDEE(profile) {
        const bmr = this.calculateBMR(profile);
        const multipliers = {
            sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9
        };
        return Math.round(bmr * (multipliers[profile.activityLevel] || 1.55));
    },

    calculateDailyCalories(profile) {
        const tdee = this.calculateTDEE(profile);
        const goalOffset = { lose: -500, maintain: 0, gain: 500 };
        return Math.max(1200, tdee + (goalOffset[profile.goal] || 0));
    }
};
