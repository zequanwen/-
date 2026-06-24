/**
 * app.js — 页面路由与交互逻辑
 * SPA 路由 + 页面渲染
 */

const App = {
    // ==================== 路由 ====================
    routes: {},
    currentView: null,

    init() {
        window.addEventListener('hashchange', () => this.router());
        this.router();
    },

    router() {
        const hash = window.location.hash.slice(1) || '/';
        const parts = hash.split('/');

        if (hash === '/' || hash === '') {
            this.renderHome();
        } else if (parts[0] === 'practice' && parts[1]) {
            this.renderPractice(parts[1]);
        } else if (parts[0] === 'exam' && parts[1]) {
            this.renderExam(parts[1]);
        } else {
            this.renderHome();
        }
    },

    navigate(hash) {
        window.location.hash = hash;
    },

    // ==================== 首页 ====================
    async renderHome() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="home-container">
                <div class="home-card">
                    <div class="home-header">
                        <h1>📚 刷题宝</h1>
                        <p>选择题库，开始练习或模拟考试</p>
                    </div>
                    <div id="bankList" class="bank-list">
                        <div class="loading">加载中...</div>
                    </div>
                    <div class="footer">刷题宝 · 纯前端运行 · 数据不离开你的设备</div>
                </div>
            </div>
        `;

        if (Object.keys(QuizEngine.banks).length === 0) {
            await QuizEngine.loadAllBanks();
        }

        const banks = QuizEngine.getBankList();
        const listEl = document.getElementById('bankList');

        if (banks.length === 0) {
            listEl.innerHTML = `
                <div class="empty">
                    <p>📭 暂无题库</p>
                    <p style="margin-top:10px">请将题库 JSON 文件放入 banks/ 目录</p>
                </div>`;
            return;
        }

        listEl.innerHTML = banks.map(b => `
            <div class="bank-card">
                <div class="bank-card-header">
                    <div class="bank-name">${b.name}</div>
                    <span class="bank-count">${b.count} 题</span>
                </div>
                <div class="bank-desc">${b.description}</div>
                <div class="bank-actions">
                    <button class="btn btn-primary" onclick="App.navigate('practice/${b.id}')">📝 分类练习</button>
                    <button class="btn btn-secondary" onclick="App.navigate('exam/${b.id}')">🏁 模拟考试</button>
                </div>
            </div>
        `).join('');
    },

    // ==================== 练习模式 ====================
    async renderPractice(bankId) {
        if (Object.keys(QuizEngine.banks).length === 0) {
            await QuizEngine.loadAllBanks();
        }
        const bank = QuizEngine.banks[bankId];
        if (!bank) {
            document.getElementById('app').innerHTML = '<div class="loading">题库不存在</div>';
            return;
        }

        const categories = QuizEngine.getCategories(bankId);
        const total = (bank.questions || []).length;

        document.getElementById('app').innerHTML = `
            <div class="navbar">
                <div class="nav-left">
                    <span class="back-btn" onclick="App.navigate('/')">← 返回</span>
                    <div class="nav-title">📝 ${bank.name}</div>
                </div>
                <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
                <div class="progress-text" id="progressText">0 / 0</div>
            </div>
            <div class="filter-bar">
                <span class="filter-label">📂 分类：</span>
                <select class="filter-select" id="categorySelect">
                    <option value="全部">全部</option>
                    ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                </select>
                <span class="filter-label" style="margin-left:14px">🔀 顺序：</span>
                <select class="filter-select" id="modeSelect">
                    <option value="all">顺序练习</option>
                    <option value="random">随机练习</option>
                </select>
            </div>
            <div class="quiz-container" id="quizContainer">
                <div class="loading">加载中...</div>
            </div>
        `;

        document.getElementById('categorySelect').addEventListener('change', () => this._practiceLoad(bankId));
        document.getElementById('modeSelect').addEventListener('change', () => this._practiceLoad(bankId));

        this._practiceLoad(bankId);
    },

    _practiceState: { questions: [], index: 0, answers: {} },

    async _practiceLoad(bankId) {
        const category = document.getElementById('categorySelect').value;
        const mode = document.getElementById('modeSelect').value;
        const questions = QuizEngine.getQuestions(bankId, { category, mode });

        this._practiceState = { questions, index: 0, answers: {} };

        if (questions.length === 0) {
            document.getElementById('quizContainer').innerHTML =
                '<div class="loading">📭 该分类下暂无题目</div>';
            return;
        }
        this._practiceRender(bankId);
    },

    _practiceRender(bankId) {
        const { questions, index } = this._practiceState;
        const q = questions[index];
        const container = document.getElementById('quizContainer');

        let optionsHTML;
        if (q.type === 'judge') {
            optionsHTML = `
                <div class="options judge-options">
                    <div class="option" data-value="T" onclick="App._practiceSelect(this, 'judge')">
                        <div class="option-letter">✓</div><span>正确</span>
                    </div>
                    <div class="option" data-value="F" onclick="App._practiceSelect(this, 'judge')">
                        <div class="option-letter">✗</div><span>错误</span>
                    </div>
                </div>`;
        } else {
            optionsHTML = '<div class="options">';
            for (const [key, val] of Object.entries(q.options)) {
                optionsHTML += `
                    <div class="option" data-value="${key}" onclick="App._practiceSelect(this, '${q.type}')">
                        <div class="option-letter">${key}</div><span>${val}</span>
                    </div>`;
            }
            optionsHTML += '</div>';
            if (q.type === 'multi') {
                optionsHTML += '<p style="margin-top:8px;font-size:13px;color:#aaa;">💡 多选题，点击多个选项后提交</p>';
            }
        }

        container.innerHTML = `
            <div class="question-card">
                <div class="q-header">
                    <span class="q-type-badge ${QuizEngine.typeClasses[q.type]}">${QuizEngine.typeNames[q.type]}</span>
                    <span class="q-number">第 ${index + 1} 题 / 共 ${questions.length} 题</span>
                </div>
                <div class="q-text">${q.question}</div>
                ${optionsHTML}
                <div class="result-banner" id="resultBanner"></div>
                <div class="explanation" id="explanation">
                    <div class="explanation-label">📖 解析</div>
                    <div id="explanationText"></div>
                </div>
                <div class="actions">
                    <button class="btn btn-primary" id="submitBtn" onclick="App._practiceSubmit('${bankId}')" disabled>提交答案</button>
                    <button class="btn btn-success" id="nextBtn" onclick="App._practiceNext('${bankId}')" style="display:none">下一题 →</button>
                </div>
            </div>
        `;

        this._practiceProgress();
    },

    _practiceSelect(el, type) {
        if (document.getElementById('submitBtn').disabled &&
            document.getElementById('nextBtn').style.display !== 'none') return;

        if (type === 'multi') {
            el.classList.toggle('selected');
        } else {
            el.parentElement.querySelectorAll('.option').forEach(s => s.classList.remove('selected'));
            el.classList.add('selected');
        }
        const selected = document.querySelectorAll('.option.selected');
        document.getElementById('submitBtn').disabled = selected.length === 0;
    },

    _practiceSubmit(bankId) {
        const { questions, index } = this._practiceState;
        const q = questions[index];
        const selected = document.querySelectorAll('.option.selected');
        let userAns = '';

        if (q.type === 'multi') {
            userAns = Array.from(selected).map(s => s.dataset.value).sort().join('');
        } else {
            userAns = selected[0].dataset.value;
        }

        const isCorrect = QuizEngine.checkAnswer(userAns, q.answer, q.type);

        // 结果横幅
        const banner = document.getElementById('resultBanner');
        if (isCorrect) {
            banner.className = 'result-banner result-correct show';
            banner.innerHTML = '<div class="icon">✅</div><div class="text">回答正确！</div>';
        } else {
            banner.className = 'result-banner result-wrong show';
            const correctDisplay = QuizEngine.formatAnswer(q.answer, q.type);
            banner.innerHTML = `<div class="icon">❌</div><div class="text">回答错误 · 正确答案：${correctDisplay}</div>`;
        }

        // 标记选项
        document.querySelectorAll('.option').forEach(opt => {
            opt.classList.add('disabled');
            opt.classList.remove('selected');
            const val = opt.dataset.value;
            if (q.type === 'multi') {
                if (q.answer.includes(val)) opt.classList.add('correct');
                else if (userAns.includes(val)) opt.classList.add('wrong');
            } else {
                if (val === q.answer) opt.classList.add('correct');
                else if (val === userAns) opt.classList.add('wrong');
            }
        });

        // 解析
        const expDiv = document.getElementById('explanation');
        document.getElementById('explanationText').textContent = q.explanation || '暂无解析';
        expDiv.classList.add('show');

        document.getElementById('submitBtn').style.display = 'none';
        document.getElementById('nextBtn').style.display = 'inline-flex';

        this._practiceState.answers[q.id] = userAns;
        this._practiceProgress();
    },

    _practiceNext(bankId) {
        const { questions, index } = this._practiceState;
        if (index < questions.length - 1) {
            this._practiceState.index++;
            this._practiceRender(bankId);
        } else {
            this._practiceFinish(bankId);
        }
    },

    _practiceFinish(bankId) {
        const { questions, answers } = this._practiceState;
        const result = QuizEngine.gradeAnswers(bankId, answers);
        const container = document.getElementById('quizContainer');

        container.innerHTML = `
            <div class="question-card finish-card">
                <div class="finish-icon">🎉</div>
                <div class="finish-title">练习完成！</div>
                <p style="color:#888;font-size:15px;">你完成了 ${questions.length} 道题</p>
                <div class="finish-stats">
                    <div class="stat-item">
                        <div class="stat-num blue">${result.total}</div>
                        <div class="stat-label">总题数</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num green">${result.correct}</div>
                        <div class="stat-label">答对</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num red">${result.wrong}</div>
                        <div class="stat-label">答错</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num blue">${result.score}%</div>
                        <div class="stat-label">正确率</div>
                    </div>
                </div>
                <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="App._practiceLoad('${bankId}')">🔄 再练一次</button>
                    <button class="btn btn-nav" onclick="App.navigate('/')">🏠 返回首页</button>
                </div>
            </div>
        `;
        document.getElementById('progressFill').style.width = '100%';
        document.getElementById('progressText').textContent = `${questions.length} / ${questions.length}`;
    },

    _practiceProgress() {
        const { questions, index } = this._practiceState;
        const total = questions.length;
        const done = index + 1;
        const pct = total > 0 ? (done / total) * 100 : 0;
        document.getElementById('progressFill').style.width = pct + '%';
        document.getElementById('progressText').textContent = `${done} / ${total}`;
    },

    // ==================== 考试模式 ====================
    _examState: { questions: [], index: 0, answers: {}, startTime: 0, timer: null, submitted: false },

    async renderExam(bankId) {
        if (Object.keys(QuizEngine.banks).length === 0) {
            await QuizEngine.loadAllBanks();
        }
        const bank = QuizEngine.banks[bankId];
        if (!bank) {
            document.getElementById('app').innerHTML = '<div class="loading">题库不存在</div>';
            return;
        }
        const total = (bank.questions || []).length;

        document.getElementById('app').innerHTML = `
            <div class="navbar">
                <div class="nav-left">
                    <span class="back-btn" onclick="App.navigate('/')">← 返回</span>
                    <div class="nav-title">🏁 ${bank.name} · 模拟考试</div>
                </div>
                <div id="navRight"></div>
            </div>
            <div id="mainContent">
                <div class="start-card">
                    <div class="start-icon">🏁</div>
                    <div class="start-title">模拟考试</div>
                    <div class="start-desc">随机抽题，限时作答，交卷后查看成绩和解析</div>
                    <div class="exam-info">
                        <div class="info-item">
                            <div class="info-num">${total}</div>
                            <div class="info-label">题库总量</div>
                        </div>
                        <div class="info-item">
                            <div class="info-num">⏱️</div>
                            <div class="info-label">自动计时</div>
                        </div>
                        <div class="info-item">
                            <div class="info-num">📊</div>
                            <div class="info-label">即时评分</div>
                        </div>
                    </div>
                    <div class="count-input-group">
                        <label>题目数量：</label>
                        <input type="number" class="count-input" id="examCount" value="${total}" min="1" max="${total}">
                    </div>
                    <button class="btn btn-primary btn-lg" onclick="App._examStart('${bankId}')">开始考试</button>
                </div>
            </div>
        `;
    },

    _examStart(bankId) {
        const total = QuizEngine.banks[bankId].questions.length;
        const count = Math.min(parseInt(document.getElementById('examCount').value) || total, total);
        const questions = QuizEngine.getQuestions(bankId, { mode: 'exam', count });

        this._examState = {
            questions,
            index: 0,
            answers: {},
            startTime: Date.now(),
            timer: null,
            submitted: false,
        };

        this._examTimer = setInterval(() => this._examTick(), 1000);
        this._examRender(bankId);
    },

    _examTick() {
        if (this._examState.submitted) return;
        const elapsed = Math.floor((Date.now() - this._examState.startTime) / 1000);
        const min = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const sec = (elapsed % 60).toString().padStart(2, '0');
        const timerEl = document.getElementById('timer');
        if (timerEl) timerEl.textContent = `⏱️ ${min}:${sec}`;
    },

    _examRender(bankId) {
        const { questions, index, answers } = this._examState;

        let navHTML = '<div class="question-nav">';
        questions.forEach((q, i) => {
            const answered = answers[q.id] !== undefined ? 'answered' : '';
            const active = i === index ? 'active' : '';
            navHTML += `<div class="q-nav-item ${active} ${answered}" onclick="App._examGoTo(${i}, '${bankId}')">${i + 1}</div>`;
        });
        navHTML += '</div>';

        let questionsHTML = questions.map((q, i) => {
            const active = i === index ? 'active' : '';
            return `<div class="question-card ${active}" id="qcard-${i}" style="display:${i === index ? 'block' : 'none'}">${this._examQuestionHTML(q, i, questions.length)}</div>`;
        }).join('');

        const navBtns = index < questions.length - 1
            ? `<button class="btn btn-nav" id="prevBtn" onclick="App._examPrev('${bankId}')" ${index === 0 ? 'disabled' : ''}>← 上一题</button>
               <button class="btn btn-nav" onclick="App._examNext('${bankId}')">下一题 →</button>`
            : `<button class="btn btn-nav" id="prevBtn" onclick="App._examPrev('${bankId}')" ${index === 0 ? 'disabled' : ''}>← 上一题</button>
               <button class="btn btn-success" onclick="App._examFinish('${bankId}')">🏁 交卷</button>`;

        document.getElementById('mainContent').innerHTML = `
            <div class="quiz-container">
                ${navHTML}
                ${questionsHTML}
                <div class="actions" style="justify-content:space-between;">
                    ${navBtns}
                </div>
            </div>
        `;

        document.getElementById('navRight').innerHTML = `<div class="timer" id="timer">⏱️ 00:00</div>`;
        this._examTick();
        this._examRestore();
        this._examUpdateNav();
    },

    _examQuestionHTML(q, i, total) {
        let optionsHTML;
        if (q.type === 'judge') {
            optionsHTML = `
                <div class="options judge-options">
                    <div class="option" data-value="T" onclick="App._examSelect(this, ${i}, 'judge')">
                        <div class="option-letter">✓</div><span>正确</span>
                    </div>
                    <div class="option" data-value="F" onclick="App._examSelect(this, ${i}, 'judge')">
                        <div class="option-letter">✗</div><span>错误</span>
                    </div>
                </div>`;
        } else {
            optionsHTML = '<div class="options">';
            for (const [key, val] of Object.entries(q.options)) {
                optionsHTML += `
                    <div class="option" data-value="${key}" onclick="App._examSelect(this, ${i}, '${q.type}')">
                        <div class="option-letter">${key}</div><span>${val}</span>
                    </div>`;
            }
            optionsHTML += '</div>';
        }

        return `
            <div class="q-header">
                <span class="q-type-badge ${QuizEngine.typeClasses[q.type]}">${QuizEngine.typeNames[q.type]}</span>
                <span class="q-number">第 ${i + 1} 题 / 共 ${total} 题</span>
            </div>
            <div class="q-text">${q.question}</div>
            ${optionsHTML}
        `;
    },

    _examSelect(el, qIndex, type) {
        if (this._examState.submitted) return;
        const q = this._examState.questions[qIndex];

        if (type === 'multi') {
            el.classList.toggle('selected');
        } else {
            el.parentElement.querySelectorAll('.option').forEach(s => s.classList.remove('selected'));
            el.classList.add('selected');
        }

        // 保存答案
        const card = document.getElementById(`qcard-${qIndex}`);
        const selected = card.querySelectorAll('.option.selected');
        if (selected.length > 0) {
            let ans;
            if (type === 'multi') {
                ans = Array.from(selected).map(s => s.dataset.value).sort().join('');
            } else {
                ans = selected[0].dataset.value;
            }
            this._examState.answers[q.id] = ans;
        } else {
            delete this._examState.answers[q.id];
        }
        this._examUpdateNav();
    },

    _examRestore() {
        const { questions, index, answers } = this._examState;
        questions.forEach((q, i) => {
            const ans = answers[q.id];
            if (!ans) return;
            const card = document.getElementById(`qcard-${i}`);
            if (!card) return;
            if (q.type === 'multi') {
                ans.split('').forEach(letter => {
                    const opt = card.querySelector(`.option[data-value="${letter}"]`);
                    if (opt) opt.classList.add('selected');
                });
            } else {
                const opt = card.querySelector(`.option[data-value="${ans}"]`);
                if (opt) opt.classList.add('selected');
            }
        });
    },

    _examGoTo(i, bankId) {
        document.getElementById(`qcard-${this._examState.index}`).style.display = 'none';
        document.getElementById(`qcard-${i}`).style.display = 'block';
        this._examState.index = i;
        this._examUpdateNav();

        // 更新导航按钮
        const { questions } = this._examState;
        const actionsEl = document.querySelector('.actions');
        if (actionsEl) {
            const prevDisabled = i === 0 ? 'disabled' : '';
            const navBtns = i < questions.length - 1
                ? `<button class="btn btn-nav" id="prevBtn" onclick="App._examPrev('${bankId}')" ${prevDisabled}>← 上一题</button>
                   <button class="btn btn-nav" onclick="App._examNext('${bankId}')">下一题 →</button>`
                : `<button class="btn btn-nav" id="prevBtn" onclick="App._examPrev('${bankId}')" ${prevDisabled}>← 上一题</button>
                   <button class="btn btn-success" onclick="App._examFinish('${bankId}')">🏁 交卷</button>`;
            actionsEl.innerHTML = navBtns;
        }
    },

    _examPrev(bankId) {
        if (this._examState.index > 0) this._examGoTo(this._examState.index - 1, bankId);
    },

    _examNext(bankId) {
        if (this._examState.index < this._examState.questions.length - 1)
            this._examGoTo(this._examState.index + 1, bankId);
    },

    _examUpdateNav() {
        const { questions, answers, index } = this._examState;
        document.querySelectorAll('.q-nav-item').forEach((el, i) => {
            el.classList.remove('active', 'answered');
            if (answers[questions[i].id] !== undefined) el.classList.add('answered');
            if (i === index) el.classList.add('active');
        });
    },

    _examFinish(bankId) {
        const { questions, answers } = this._examState;
        const unanswered = questions.length - Object.keys(answers).length;

        if (unanswered > 0) {
            if (!confirm(`还有 ${unanswered} 题未作答，确定交卷吗？`)) return;
        }

        this._examState.submitted = true;
        clearInterval(this._examTimer);
        const elapsed = Math.floor((Date.now() - this._examState.startTime) / 1000);
        const result = QuizEngine.gradeAnswers(bankId, answers);

        this._examShowResult(bankId, result, elapsed);
    },

    _examShowResult(bankId, result, elapsed) {
        const min = Math.floor(elapsed / 60);
        const sec = elapsed % 60;
        const timeStr = `${min}分${sec}秒`;
        const passed = result.score >= 60;
        const grade = result.score >= 90 ? '优秀 🏆' :
                      result.score >= 75 ? '良好 👍' :
                      result.score >= 60 ? '及格 ✅' : '不及格 ❌';

        let reviewHTML = result.results.map((r, i) => {
            const q = this._examState.questions.find(qq => qq.id === r.id);
            if (!q) return '';
            const cls = r.is_correct ? 'correct' : 'wrong';
            const icon = r.is_correct ? '✅' : '❌';
            const userAnsDisplay = QuizEngine.formatAnswer(r.user_answer, q.type);
            const correctAnsDisplay = QuizEngine.formatAnswer(r.correct_answer, q.type);

            return `
                <div class="review-item ${cls}">
                    <div class="review-q">${icon} ${i + 1}. ${r.question}</div>
                    <div class="review-ans">
                        <span><span class="review-label">你的答案：</span><span class="${r.is_correct ? 'review-correct' : 'review-wrong'}">${userAnsDisplay || '未作答'}</span></span>
                        <span><span class="review-label">正确答案：</span><span class="review-correct">${correctAnsDisplay}</span></span>
                    </div>
                    ${r.explanation ? `<div class="review-exp">📖 ${r.explanation}</div>` : ''}
                </div>`;
        }).join('');

        document.getElementById('app').innerHTML = `
            <div class="navbar">
                <div class="nav-left">
                    <span class="back-btn" onclick="App.navigate('/')">← 返回</span>
                    <div class="nav-title">🏁 考试结果</div>
                </div>
                <div id="navRight"></div>
            </div>
            <div class="result-card">
                <div class="result-header">
                    <div style="font-size:48px;">${passed ? '🎉' : '💪'}</div>
                    <div class="result-score" style="color:${passed ? 'var(--success)' : 'var(--danger)'}">${result.score}分</div>
                    <div class="result-grade" style="color:${passed ? 'var(--success)' : 'var(--danger)'}">${grade}</div>
                    <div style="color:#888;font-size:14px;margin-top:8px">用时 ${timeStr}</div>
                </div>
                <div class="result-stats">
                    <div class="stat-item">
                        <div class="stat-num blue">${result.total}</div>
                        <div class="stat-label">总题数</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num green">${result.correct}</div>
                        <div class="stat-label">答对</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num red">${result.wrong}</div>
                        <div class="stat-label">答错</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-num blue">${result.score}%</div>
                        <div class="stat-label">正确率</div>
                    </div>
                </div>
                <div class="review-list">
                    <h3 style="margin-bottom:14px;color:#333;">📝 答题详情</h3>
                    ${reviewHTML}
                </div>
                <div style="display:flex;gap:14px;justify-content:center;margin-top:26px;flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="App.renderExam('${bankId}')">🔄 再考一次</button>
                    <button class="btn btn-nav" onclick="App.navigate('/')">🏠 返回首页</button>
                </div>
            </div>
        `;
        window.scrollTo(0, 0);
    },
};

// 启动
document.addEventListener('DOMContentLoaded', () => App.init());
