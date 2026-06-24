/**
 * quiz.js — 核心刷题引擎
 * 负责：题库加载、答案判断、评分逻辑
 * 纯前端实现，无需后端
 */

const QuizEngine = {

    // ==================== 题库加载 ====================
    banks: {},

    async loadAllBanks() {
        // 从 banks/index.json 获取题库列表
        try {
            const res = await fetch('banks/index.json');
            if (!res.ok) throw new Error('无法加载题库列表');
            const list = await res.json();
            for (const item of list) {
                try {
                    const bankRes = await fetch(`banks/${item.file}`);
                    if (!bankRes.ok) continue;
                    const data = await bankRes.json();
                    this.banks[item.id] = data;
                } catch (e) {
                    console.warn(`题库 ${item.file} 加载失败:`, e);
                }
            }
        } catch (e) {
            console.error('题库列表加载失败:', e);
        }
        return this.banks;
    },

    async loadBank(bankId) {
        if (this.banks[bankId]) return this.banks[bankId];
        try {
            const res = await fetch(`banks/${bankId}.json`);
            if (!res.ok) return null;
            const data = await res.json();
            this.banks[bankId] = data;
            return data;
        } catch (e) {
            return null;
        }
    },

    getBankList() {
        return Object.entries(this.banks).map(([id, data]) => ({
            id,
            name: data.name || id,
            description: data.description || '',
            count: (data.questions || []).length,
        }));
    },

    // ==================== 题目筛选 ====================
    getQuestions(bankId, { category = '', mode = 'all', count = 0 } = {}) {
        const bank = this.banks[bankId];
        if (!bank) return [];

        let questions = (bank.questions || []).slice();

        // 按分类筛选
        if (category && category !== '全部') {
            questions = questions.filter(q => (q.category || '未分类') === category);
        }

        // 随机/考试模式
        if (mode === 'random' || mode === 'exam') {
            questions = this._shuffle(questions);
        }

        // 考试模式限制数量
        if (mode === 'exam' && count > 0) {
            questions = questions.slice(0, count);
        }

        return questions;
    },

    getCategories(bankId) {
        const bank = this.banks[bankId];
        if (!bank) return [];
        const cats = new Set();
        (bank.questions || []).forEach(q => cats.add(q.category || '未分类'));
        return Array.from(cats).sort();
    },

    // ==================== 答案判断 ====================
    checkAnswer(userAns, correctAns, qType) {
        if (!userAns) return false;
        userAns = userAns.trim().toUpperCase();
        correctAns = correctAns.trim().toUpperCase();

        if (qType === 'multi') {
            // 多选：排序后比较集合
            const userSet = new Set(userAns.split(''));
            const correctSet = new Set(correctAns.split(''));
            if (userSet.size !== correctSet.size) return false;
            for (const ch of userSet) {
                if (!correctSet.has(ch)) return false;
            }
            return true;
        }
        return userAns === correctAns;
    },

    // ==================== 批量评分 ====================
    gradeAnswers(bankId, answers) {
        const bank = this.banks[bankId];
        if (!bank) return null;

        const answerMap = {};
        (bank.questions || []).forEach(q => { answerMap[q.id] = q; });

        const results = [];
        let correctCount = 0;
        let total = 0;

        for (const [qidStr, userAns] of Object.entries(answers)) {
            const qid = parseInt(qidStr);
            const q = answerMap[qid];
            if (!q) continue;

            total++;
            const isCorrect = this.checkAnswer(userAns, q.answer, q.type);
            if (isCorrect) correctCount++;

            results.push({
                id: qid,
                question: q.question,
                type: q.type,
                user_answer: userAns,
                correct_answer: q.answer,
                is_correct: isCorrect,
                explanation: q.explanation || '',
                options: q.options || {},
            });
        }

        return {
            total,
            correct: correctCount,
            wrong: total - correctCount,
            score: total > 0 ? Math.round(correctCount / total * 1000) / 10 : 0,
            results,
        };
    },

    // ==================== 工具方法 ====================
    _shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    },

    formatAnswer(ans, qType) {
        if (!ans) return '';
        if (qType === 'judge') return ans === 'T' ? '正确' : '错误';
        if (qType === 'multi') return ans.split('').join('、');
        return ans;
    },

    typeNames: { single: '单选题', multi: '多选题', judge: '判断题' },
    typeClasses: { single: 'q-type-single', multi: 'q-type-multi', judge: 'q-type-judge' },
};
