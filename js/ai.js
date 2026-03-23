const AIModule = {
    chatHistory: [],

    render() {
        const page = document.getElementById('page-ai');
        const apiKey = Storage.getApiKey();

        page.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>AI Coach</h1>
                    <p class="subtitle">Your personal AI fitness & nutrition advisor</p>
                </div>
            </div>

            ${!apiKey ? `
                <div class="glass-card text-center" style="padding:48px;">
                    <div style="font-size:48px;margin-bottom:16px;">🔑</div>
                    <h3 style="margin-bottom:8px;">API Key Required</h3>
                    <p class="text-muted mb-16">Set your Groq API key in Settings to use the AI Coach.</p>
                    <button class="btn btn-primary" onclick="document.getElementById('settings-btn').click();">Open Settings</button>
                </div>
            ` : `
                <div class="quick-actions">
                    <button class="quick-action" data-prompt="Create a workout plan for my goals">💪 Workout Plan</button>
                    <button class="quick-action" data-prompt="Create a diet chart based on my calorie needs">🥗 Diet Chart</button>
                    <button class="quick-action" data-prompt="What exercises should I do for weight loss?">🔥 Weight Loss Tips</button>
                    <button class="quick-action" data-prompt="Suggest a high protein meal plan">🥩 High Protein Meals</button>
                    <button class="quick-action" data-prompt="Add 3 chapati and 1 bowl dal to my food log">🍽️ Log Food</button>
                    <button class="quick-action" data-prompt="Analyze my workout stats and suggest improvements">📊 Analyze Stats</button>
                </div>

                <div class="chat-container">
                    <div class="chat-messages" id="chat-messages">
                        ${this.chatHistory.length === 0 ? `
                            <div class="empty-state" style="margin:auto;">
                                <div class="empty-state-icon">🤖</div>
                                <h3>Hi! I'm your AI Coach</h3>
                                <p>I can give advice, analyze your workouts, log food, and update your plan. Try asking me anything!</p>
                            </div>
                        ` : this.chatHistory.map(msg => `
                            <div class="chat-bubble ${msg.role}">
                                ${msg.content}
                            </div>
                        `).join('')}
                    </div>
                    <div class="chat-input-area">
                        <input type="text" class="input-field" id="ai-chat-input" placeholder="Ask your AI coach...">
                        <button class="btn btn-purple" id="ai-send-btn">Send</button>
                    </div>
                </div>
            `}
        `;

        if (apiKey) this.bindEvents();
    },

    bindEvents() {
        document.getElementById('ai-send-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('ai-chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        document.querySelectorAll('.quick-action[data-prompt]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('ai-chat-input').value = btn.dataset.prompt;
                this.sendMessage();
            });
        });
    },

    async sendMessage() {
        const input = document.getElementById('ai-chat-input');
        const text = input.value.trim();
        if (!text) return;

        this.chatHistory.push({ role: 'user', content: text });
        input.value = '';
        this.renderMessages();

        const messagesDiv = document.getElementById('chat-messages');
        const loadingBubble = document.createElement('div');
        loadingBubble.className = 'chat-bubble ai';
        loadingBubble.id = 'ai-loading';
        loadingBubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
        messagesDiv.appendChild(loadingBubble);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;

        try {
            const profile = Storage.getProfile();
            const workouts = Storage.getWorkouts();
            const plan = Storage.getWorkoutPlan();
            const foodLog = CaloriesModule.getTodayLog();
            const recentWorkouts = workouts.slice(-3).map(w =>
                w.exercises.map(e => `${e.name}: ${e.sets.map((s, i) => `${s.weight}kg×${s.reps}`).join(', ')} (${e.duration ? Math.floor(e.duration / 1000) + 's' : 'N/A'})`).join('\n')
            ).join('\n---\n');

            const context = `
User profile: ${profile.name || 'Unknown'}, ${profile.age || '?'} years old, ${profile.height || '?'}cm, ${profile.weight || '?'}kg, Gender: ${profile.gender || '?'}, Activity: ${profile.activityLevel || '?'}, Goal: ${profile.goal || '?'}
Daily calorie target: ${CaloriesModule.calculateDailyCalories(profile)} kcal
BMR: ${CaloriesModule.calculateBMR(profile)} kcal
Today's food log: ${foodLog.length > 0 ? foodLog.map(f => `${f.name} (${f.calories}kcal)`).join(', ') : 'Nothing logged yet'}
Current plan: ${plan ? plan.days.map(d => `Day ${d.dayNum}: ${d.name} (${d.type})`).join(', ') : 'No plan set'}
${recentWorkouts ? `Recent workouts:\n${recentWorkouts}` : 'No recent workouts.'}
`;

            const systemPrompt = `You are an expert fitness coach and nutritionist AI. You have access to the user's profile, workout history, meal log, and workout plan. Provide personalized, actionable advice. Be encouraging and motivational.

${context}

IMPORTANT: You can perform actions on the app by including special commands in your response. Use these ONLY when the user explicitly asks you to modify something:

1. To add food to the log: [ADD_FOOD: food name, calories]
   Example: [ADD_FOOD: 3 chapati, 360]
   
2. To update profile: [UPDATE_PROFILE: field, value]
   Example: [UPDATE_PROFILE: weight, 72]
   Valid fields: name, age, height, weight, gender, activityLevel, goal

3. To create or replace the workout plan directly: [CREATE_PLAN_JSON]
   Immediately below this tag, provide a valid JSON code block with the full plan.
   The JSON structure MUST have:
   "days": array of objects ({dayNum, name, type, warmup:[], exercises:[{name, sets, reps, notes}], core:[], notes:string})
   "cycleDays": number
   "diet": {preworkout, daily:[], proteinTarget}
   "progression": []
   "rules": []

When you use a command, also explain what you did in natural language. You can use multiple commands in one response.`;

            const messages = [
                { role: 'system', content: systemPrompt },
                ...this.chatHistory.map(m => ({
                    role: m.role === 'user' ? 'user' : 'assistant',
                    content: typeof m.content === 'string' ? m.content : m.content.toString()
                }))
            ];

            const response = await this.callGroqChat(messages);
            const el = document.getElementById('ai-loading');
            if (el) el.remove();

            const { cleanResponse, actions } = this.parseActions(response);
            const actionResults = this.executeActions(actions);

            let displayContent = this.formatAIResponse(cleanResponse);
            if (actionResults.length > 0) {
                displayContent += `<div class="ai-actions-summary">${actionResults.map(a => `<div class="ai-action-item">✅ ${a}</div>`).join('')}</div>`;
            }

            this.chatHistory.push({ role: 'ai', content: displayContent });
            this.renderMessages();
        } catch (e) {
            const el = document.getElementById('ai-loading');
            if (el) el.remove();
            const errMsg = e.message && e.message.includes('file:') 
                ? '⚠️ Use a local server (npx serve) for AI features to work.'
                : '⚠️ Error getting response. Check your API key.';
            this.chatHistory.push({ role: 'ai', content: errMsg });
            this.renderMessages();
        }
    },

    parseActions(response) {
        const actions = [];
        let cleanResponse = response;

        const foodRegex = /\[ADD_FOOD:\s*([^,]+),\s*(\d+)\s*\]/gi;
        let match;
        while ((match = foodRegex.exec(response)) !== null) {
            actions.push({ type: 'add_food', name: match[1].trim(), calories: parseInt(match[2]) });
            cleanResponse = cleanResponse.replace(match[0], '');
        }

        const profileRegex = /\[UPDATE_PROFILE:\s*(\w+),\s*([^\]]+)\]/gi;
        while ((match = profileRegex.exec(response)) !== null) {
            actions.push({ type: 'update_profile', field: match[1].trim(), value: match[2].trim() });
            cleanResponse = cleanResponse.replace(match[0], '');
        }

        const planRegex = /\[CREATE_PLAN_JSON\][\s\S]*?```(?:json)?\s*(\{[\s\S]*?\})\s*```/i;
        const planMatch = planRegex.exec(response);
        if (planMatch) {
            try {
                const planJson = JSON.parse(planMatch[1]);
                actions.push({ type: 'create_plan', data: planJson });
                cleanResponse = cleanResponse.replace(planMatch[0], '');
            } catch (e) {
                console.error('Failed to parse plan JSON:', e);
            }
        }

        return { cleanResponse: cleanResponse.trim(), actions };
    },

    executeActions(actions) {
        const results = [];

        actions.forEach(action => {
            try {
                if (action.type === 'add_food') {
                    const log = Storage.getFoodLog();
                    log.push({
                        name: action.name,
                        quantity: '',
                        calories: action.calories,
                        date: new Date().toDateString(),
                        timestamp: Date.now()
                    });
                    Storage.saveFoodLog(log);
                    results.push(`Added "${action.name}" (${action.calories} kcal) to food log`);
                }

                if (action.type === 'update_profile') {
                    const profile = Storage.getProfile();
                    const validFields = ['name', 'age', 'height', 'weight', 'gender', 'activityLevel', 'goal'];
                    if (validFields.includes(action.field)) {
                        profile[action.field] = action.value;
                        Storage.saveProfile(profile);
                        results.push(`Updated profile: ${action.field} → ${action.value}`);
                    }
                }

                if (action.type === 'create_plan') {
                    Storage.saveWorkoutPlan(action.data);
                    Storage.savePlanStartDate(new Date().toISOString());
                    results.push(`Created and saved a new workout plan! Check the 'My Plan' tab.`);
                }
            } catch (e) {
                console.error('Action error:', e);
            }
        });

        return results;
    },

    renderMessages() {
        const messagesDiv = document.getElementById('chat-messages');
        if (!messagesDiv) return;
        messagesDiv.innerHTML = this.chatHistory.map(msg => `
            <div class="chat-bubble ${msg.role}">
                ${msg.role === 'ai' ? msg.content : this.formatAIResponse(msg.content)}
            </div>
        `).join('');
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    },

    formatAIResponse(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^### (.*$)/gm, '<h4 style="margin:8px 0 4px;color:var(--neon-green);">$1</h4>')
            .replace(/^## (.*$)/gm, '<h3 style="margin:10px 0 6px;color:var(--neon-green);">$1</h3>')
            .replace(/^# (.*$)/gm, '<h2 style="margin:12px 0 6px;color:var(--neon-green);">$1</h2>')
            .replace(/^- (.*$)/gm, '<div style="padding-left:12px;">• $1</div>')
            .replace(/^(\d+)\. (.*$)/gm, '<div style="padding-left:12px;">$1. $2</div>')
            .replace(/\n/g, '<br>');
    },

    async callGroq(prompt) {
        const apiKey = Storage.getApiKey();
        if (!apiKey) throw new Error('No API key');

        if (window.location.protocol === 'file:') {
            throw new Error('Cannot call API from file:// protocol. Please use a local server.');
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 2048
            })
        });

        if (!response.ok) {
            const errData = await response.text().catch(() => '');
            throw new Error(`API error ${response.status}: ${errData}`);
        }
        const data = await response.json();
        return data.choices[0].message.content;
    },

    async callGroqChat(messages) {
        const apiKey = Storage.getApiKey();
        if (!apiKey) throw new Error('No API key');

        if (window.location.protocol === 'file:') {
            throw new Error('Cannot call API from file:// protocol. Please use a local server.');
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: messages,
                temperature: 0.7,
                max_tokens: 2048
            })
        });

        if (!response.ok) {
            const errData = await response.text().catch(() => '');
            throw new Error(`API error ${response.status}: ${errData}`);
        }
        const data = await response.json();
        return data.choices[0].message.content;
    }
};
