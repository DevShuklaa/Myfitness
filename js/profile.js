const ProfileModule = {
    render() {
        const page = document.getElementById('page-profile');
        const profile = Storage.getProfile();
        const bmi = this.calculateBMI(profile);
        const bmiCategory = this.getBMICategory(bmi);
        const dailyCal = CaloriesModule.calculateDailyCalories(profile);

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Profile</h1>
                    <p class="subtitle">Your personal information and fitness goals</p>
                </div>
            </div>

            <div class="two-col">
                <div class="glass-card-glow">
                    <h3 class="section-title">👤 Personal Info</h3>
                    <div class="form-row mb-16">
                        <div class="input-group">
                            <label for="profile-name">Name</label>
                            <input type="text" class="input-field" id="profile-name" value="${profile.name || ''}" placeholder="Your name">
                        </div>
                        <div class="input-group">
                            <label for="profile-age">Age</label>
                            <input type="number" class="input-field" id="profile-age" value="${profile.age || ''}" placeholder="25">
                        </div>
                    </div>
                    <div class="form-row mb-16">
                        <div class="input-group">
                            <label for="profile-height">Height (cm)</label>
                            <input type="number" class="input-field" id="profile-height" value="${profile.height || ''}" placeholder="170">
                        </div>
                        <div class="input-group">
                            <label for="profile-weight">Weight (kg)</label>
                            <input type="number" class="input-field" id="profile-weight" value="${profile.weight || ''}" placeholder="70">
                        </div>
                    </div>
                    <div class="form-row mb-16">
                        <div class="input-group">
                            <label for="profile-gender">Gender</label>
                            <select class="input-field" id="profile-gender">
                                <option value="male" ${profile.gender === 'male' ? 'selected' : ''}>Male</option>
                                <option value="female" ${profile.gender === 'female' ? 'selected' : ''}>Female</option>
                            </select>
                        </div>
                        <div class="input-group">
                            <label for="profile-activity">Activity Level</label>
                            <select class="input-field" id="profile-activity">
                                <option value="sedentary" ${profile.activityLevel === 'sedentary' ? 'selected' : ''}>Sedentary</option>
                                <option value="light" ${profile.activityLevel === 'light' ? 'selected' : ''}>Lightly Active</option>
                                <option value="moderate" ${profile.activityLevel === 'moderate' ? 'selected' : ''}>Moderately Active</option>
                                <option value="active" ${profile.activityLevel === 'active' ? 'selected' : ''}>Very Active</option>
                                <option value="very_active" ${profile.activityLevel === 'very_active' ? 'selected' : ''}>Extra Active</option>
                            </select>
                        </div>
                    </div>
                    <div class="input-group mb-16">
                        <label for="profile-goal">Fitness Goal</label>
                        <select class="input-field" id="profile-goal">
                            <option value="lose" ${profile.goal === 'lose' ? 'selected' : ''}>🔻 Lose Weight</option>
                            <option value="maintain" ${profile.goal === 'maintain' ? 'selected' : ''}>⚖️ Maintain Weight</option>
                            <option value="gain" ${profile.goal === 'gain' ? 'selected' : ''}>💪 Gain Muscle</option>
                        </select>
                    </div>
                    <button class="btn btn-primary w-full" id="save-profile-btn">Save Profile</button>
                </div>

                <div>
                    <div class="glass-card mb-16">
                        <h3 class="section-title">📊 BMI</h3>
                        <div class="bmi-gauge">
                            <div class="bmi-value" style="color:${bmiCategory.color}">${bmi > 0 ? bmi.toFixed(1) : '—'}</div>
                            <div class="bmi-bar">
                                <div class="bmi-bar-fill" style="width:${Math.min(100, (bmi / 40) * 100)}%;background:${bmiCategory.color};"></div>
                            </div>
                            <span class="bmi-category" style="background:${bmiCategory.bg};color:${bmiCategory.color}">${bmiCategory.label}</span>
                        </div>
                    </div>

                    <div class="glass-card">
                        <h3 class="section-title">🔥 Daily Calorie Target</h3>
                        <div class="text-center">
                            <div style="font-size:48px;font-weight:800;color:var(--neon-green);">${dailyCal}</div>
                            <div class="text-muted">kcal / day</div>
                        </div>
                        <div class="divider"></div>
                        <div class="stats-grid" style="grid-template-columns:1fr 1fr;">
                            <div class="text-center">
                                <div style="font-size:20px;font-weight:700;">${CaloriesModule.calculateBMR(profile)}</div>
                                <div class="text-sm text-muted">BMR</div>
                            </div>
                            <div class="text-center">
                                <div style="font-size:20px;font-weight:700;">${CaloriesModule.calculateTDEE(profile)}</div>
                                <div class="text-sm text-muted">TDEE</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('save-profile-btn').addEventListener('click', () => this.saveProfile());
    },

    saveProfile() {
        const profile = {
            name: document.getElementById('profile-name').value.trim(),
            age: document.getElementById('profile-age').value,
            height: document.getElementById('profile-height').value,
            weight: document.getElementById('profile-weight').value,
            gender: document.getElementById('profile-gender').value,
            activityLevel: document.getElementById('profile-activity').value,
            goal: document.getElementById('profile-goal').value
        };
        Storage.saveProfile(profile);
        App.showToast('Profile saved! ✓', 'success');
        this.render();
    },

    calculateBMI(profile) {
        const w = parseFloat(profile.weight);
        const h = parseFloat(profile.height);
        if (!w || !h) return 0;
        return w / ((h / 100) ** 2);
    },

    getBMICategory(bmi) {
        if (bmi <= 0) return { label: 'Not set', color: 'var(--text-muted)', bg: 'rgba(100,116,139,0.15)' };
        if (bmi < 18.5) return { label: 'Underweight', color: 'var(--neon-blue)', bg: 'rgba(59,130,246,0.15)' };
        if (bmi < 25) return { label: 'Normal', color: 'var(--neon-green)', bg: 'var(--neon-green-dim)' };
        if (bmi < 30) return { label: 'Overweight', color: 'var(--neon-orange)', bg: 'rgba(249,115,22,0.15)' };
        return { label: 'Obese', color: 'var(--neon-red)', bg: 'rgba(239,68,68,0.15)' };
    }
};
