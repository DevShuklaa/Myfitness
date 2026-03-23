const Storage = {
    save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.warn('Storage save failed:', e);
        }
    },

    load(key, fallback = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;
        } catch (e) {
            console.warn('Storage load failed:', e);
            return fallback;
        }
    },

    remove(key) {
        localStorage.removeItem(key);
    },

    getProfile() {
        return this.load('mf_profile', {
            name: '',
            age: '',
            height: '',
            weight: '',
            gender: 'male',
            activityLevel: 'moderate',
            goal: 'maintain'
        });
    },

    saveProfile(profile) {
        this.save('mf_profile', profile);
    },

    getWorkouts() {
        return this.load('mf_workouts', []);
    },

    saveWorkouts(workouts) {
        this.save('mf_workouts', workouts);
    },

    getActiveSession() {
        return this.load('mf_active_session', null);
    },

    saveActiveSession(session) {
        this.save('mf_active_session', session);
    },

    clearActiveSession() {
        this.remove('mf_active_session');
    },

    getFoodLog() {
        return this.load('mf_food_log', []);
    },

    saveFoodLog(log) {
        this.save('mf_food_log', log);
    },

    getApiKey() {
        return this.load('mf_groq_api_key', '');
    },

    saveApiKey(key) {
        this.save('mf_groq_api_key', key);
    },

    getExerciseLibrary() {
        return this.load('mf_exercise_library', []);
    },

    saveExerciseLibrary(lib) {
        this.save('mf_exercise_library', lib);
    },

    getWorkoutPlan() {
        return this.load('mf_workout_plan', null);
    },

    saveWorkoutPlan(plan) {
        this.save('mf_workout_plan', plan);
    },

    removeWorkoutPlan() {
        this.remove('mf_workout_plan');
    },

    getPlanStartDate() {
        return this.load('mf_plan_start_date', null);
    },

    savePlanStartDate(date) {
        this.save('mf_plan_start_date', date);
    },

    removePlanStartDate() {
        this.remove('mf_plan_start_date');
    }
};
