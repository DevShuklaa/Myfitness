const TimerModule = {
    workoutStartTime: null,
    workoutElapsed: 0,
    workoutInterval: null,
    isWorkoutRunning: false,

    restDuration: 60,
    restRemaining: 0,
    restInterval: null,
    isRestRunning: false,
    restCallback: null,

    startWorkoutTimer() {
        this.workoutStartTime = Date.now() - this.workoutElapsed;
        this.isWorkoutRunning = true;
        this.workoutInterval = setInterval(() => {
            this.workoutElapsed = Date.now() - this.workoutStartTime;
            const el = document.getElementById('workout-timer-display');
            if (el) el.textContent = this.formatTime(this.workoutElapsed);
        }, 100);
    },

    pauseWorkoutTimer() {
        clearInterval(this.workoutInterval);
        this.isWorkoutRunning = false;
    },

    resetWorkoutTimer() {
        clearInterval(this.workoutInterval);
        this.isWorkoutRunning = false;
        this.workoutElapsed = 0;
        this.workoutStartTime = null;
    },

    getElapsedMs() {
        return this.workoutElapsed;
    },

    startRestTimer(duration, onComplete) {
        clearInterval(this.restInterval);
        this.restDuration = duration || 60;
        this.restRemaining = this.restDuration;
        this.isRestRunning = true;
        this.restCallback = onComplete || null;
        this.updateRestUI();

        this.restInterval = setInterval(() => {
            this.restRemaining--;
            this.updateRestUI();
            if (this.restRemaining <= 0) {
                this.finishRest();
            }
        }, 1000);
    },

    pauseRestTimer() {
        clearInterval(this.restInterval);
        this.isRestRunning = false;
    },

    resumeRestTimer() {
        if (this.restRemaining <= 0) return;
        this.isRestRunning = true;
        this.restInterval = setInterval(() => {
            this.restRemaining--;
            this.updateRestUI();
            if (this.restRemaining <= 0) {
                this.finishRest();
            }
        }, 1000);
    },

    resetRestTimer() {
        clearInterval(this.restInterval);
        this.isRestRunning = false;
        this.restRemaining = this.restDuration;
        this.updateRestUI();
    },

    finishRest() {
        clearInterval(this.restInterval);
        this.isRestRunning = false;
        this.restRemaining = 0;
        this.updateRestUI();
        this.playBeep();
        if (this.restCallback) this.restCallback();
        App.showToast('Rest complete! Get back to work! 💪', 'success');
    },

    updateRestUI() {
        const el = document.getElementById('rest-timer-display');
        if (!el) return;
        const m = Math.floor(this.restRemaining / 60);
        const s = this.restRemaining % 60;
        el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

        const circle = document.getElementById('rest-progress');
        if (circle) {
            const circumference = 2 * Math.PI * 45;
            const ratio = this.restDuration > 0 ? this.restRemaining / this.restDuration : 0;
            circle.setAttribute('stroke-dasharray', circumference);
            circle.setAttribute('stroke-dashoffset', circumference * (1 - ratio));
            const color = ratio > 0.5 ? 'var(--neon-green)' : ratio > 0.2 ? 'var(--neon-orange)' : 'var(--neon-red)';
            circle.setAttribute('stroke', color);
        }
    },

    playBeep() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            for (let i = 0; i < 3; i++) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.frequency.value = 880;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.2);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.2 + 0.15);
                osc.start(ctx.currentTime + i * 0.2);
                osc.stop(ctx.currentTime + i * 0.2 + 0.15);
            }
        } catch (e) {}
    },

    formatTime(ms) {
        const totalSec = Math.floor(ms / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },

    formatTimeSec(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
    }
};
