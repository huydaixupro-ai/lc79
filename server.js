const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// THUẬT TOÁN DỰ ĐOÁN CÂN BẰNG VỚI RANDOM CÓ ĐIỀU KHIỂN
// ============================================================

class BalancedPredictor {
    constructor() {
        this.version = '3.0.0';
        this.name = 'Tài Xỉu Balanced Predictor';
        this.lastPredictions = []; // Lưu 5 dự đoán gần nhất
    }

    predict(results) {
        if (!results || results.length < 10) {
            return this._defaultPrediction();
        }

        const data = this._prepareData(results);
        
        // 1. Tính các chỉ báo
        const totalRatio = data.totalTAI / data.total;
        const recent10 = data.windows[10]?.ratio || 0.5;
        const recent20 = data.windows[20]?.ratio || 0.5;
        const recent50 = data.windows[50]?.ratio || 0.5;
        const streak = this._findStreak(data.results);
        const currentSide = data.results[0];
        const markov = this._simpleMarkov(data.results);
        
        // 2. Điểm xu hướng (trung bình tỷ lệ + Markov)
        const avgRatio = (totalRatio + recent10 + recent20 + recent50) / 4;
        let trendScore = (avgRatio - 0.5) * 2; // -1..1
        const markovScore = (markov.TAI - 0.5) * 2;
        trendScore = trendScore * 0.7 + markovScore * 0.3;
        
        // 3. Điều chỉnh streak dài
        if (streak >= 4) {
            const direction = currentSide === 'TAI' ? 1 : -1;
            if (trendScore * direction > 0) {
                trendScore -= direction * 0.2 * Math.min(1, (streak - 3) / 3);
            }
        }
        
        // 4. Random có điều khiển
        let finalScore;
        if (Math.abs(trendScore) < 0.15) {
            // Xu hướng yếu → random dựa trên tổng thể + nhiễu
            const base = (totalRatio - 0.5) * 2;
            const noise = (Math.random() * 0.3) - 0.15;
            finalScore = base * 0.5 + noise;
        } else {
            // Xu hướng rõ → thêm nhiễu nhỏ, giới hạn biên độ
            const noise = (Math.random() * 0.2) - 0.1;
            finalScore = Math.min(0.6, Math.max(-0.6, trendScore + noise));
        }
        
        // 5. Chống bệt: nếu 3 lần gần nhất cùng cửa → đảo chiều nhẹ
        const recent = this.lastPredictions.slice(-3);
        if (recent.length === 3 && recent.every(p => p === recent[0])) {
            finalScore = -finalScore * 0.8;
        }
        
        const prediction = finalScore > 0 ? 'TAI' : 'XIU';
        this.lastPredictions.push(prediction);
        if (this.lastPredictions.length > 20) this.lastPredictions.shift();
        
        // 6. Độ tin cậy (tối đa 85%)
        const confidence = Math.min(85, 50 + Math.abs(finalScore) * 40);
        const finalConfidence = Math.round(Math.max(50, confidence));
        
        const patternDesc = this._generatePatternDescription(streak, currentSide, prediction);
        
        return {
            du_doan: prediction === 'TAI' ? 'Tài' : 'Xỉu',
            do_tin_cay: finalConfidence,
            pattern: patternDesc,
            ket_qua_hien_tai: results[0] === 'TAI' ? 'Tài' : 'Xỉu',
            phien_du_doan: results[0] ? parseInt(results[0].id || 0) + 1 : 0,
            phien_hien_tai: results[0] ? parseInt(results[0].id || 0) : 0,
            chi_tiet: {
                thuat_toan: this.name,
                version: this.version,
                tong_phien_phan_tich: results.length,
                ty_le_tai: (data.totalTAI / data.total * 100).toFixed(1) + '%',
                ty_le_xiu: (data.totalXIU / data.total * 100).toFixed(1) + '%',
                diem_tin_cay: finalConfidence,
                markov_probabilities: markov,
                trend_score: trendScore,
                final_score: finalScore
            }
        };
    }

    _prepareData(results) {
        const total = results.length;
        const totalTAI = results.filter(r => r === 'TAI' || r.result === 'TAI').length;
        const totalXIU = total - totalTAI;
        const rawResults = results.map(r => r === 'TAI' || r.result === 'TAI' ? 'TAI' : 'XIU');
        
        const windows = {};
        [10, 20, 50].forEach(size => {
            if (total >= size) {
                const slice = rawResults.slice(0, size);
                const tai = slice.filter(r => r === 'TAI').length;
                windows[size] = { tai, xiu: size - tai, ratio: tai / size };
            }
        });
        return { rawResults, results: rawResults, total, totalTAI, totalXIU, windows };
    }

    _findStreak(results) {
        if (!results.length) return 0;
        let streak = 1;
        const first = results[0];
        for (let i = 1; i < results.length; i++) {
            if (results[i] === first) streak++;
            else break;
        }
        return streak;
    }

    _simpleMarkov(results) {
        if (results.length < 2) return { TAI: 0.5, XIU: 0.5 };
        let taiToTai = 0, taiToXiu = 0, xiuToTai = 0, xiuToXiu = 0;
        for (let i = 0; i < results.length - 1; i++) {
            const cur = results[i], next = results[i+1];
            if (cur === 'TAI') {
                next === 'TAI' ? taiToTai++ : taiToXiu++;
            } else {
                next === 'TAI' ? xiuToTai++ : xiuToXiu++;
            }
        }
        const totalTai = taiToTai + taiToXiu;
        const totalXiu = xiuToTai + xiuToXiu;
        const probTaiFromTai = totalTai > 0 ? taiToTai / totalTai : 0.5;
        const probTaiFromXiu = totalXiu > 0 ? xiuToTai / totalXiu : 0.5;
        let taiProb = results[0] === 'TAI' ? probTaiFromTai : probTaiFromXiu;
        taiProb = taiProb * 0.7 + 0.3 * 0.5; // làm mượt
        return { TAI: taiProb, XIU: 1 - taiProb };
    }

    _generatePatternDescription(streak, currentSide, prediction) {
        if (streak >= 4) return `Bệt ${streak} phiên ${currentSide === 'TAI' ? 'Tài' : 'Xỉu'}, dự đoán đảo chiều`;
        if (streak >= 2) return `Đang có ${streak} phiên ${currentSide === 'TAI' ? 'Tài' : 'Xỉu'}`;
        return `Xu hướng ngắn hạn nghiêng về ${prediction === 'TAI' ? 'Tài' : 'Xỉu'}`;
    }

    _defaultPrediction() {
        return {
            du_doan: 'Tài',
            do_tin_cay: 50,
            pattern: 'Không đủ dữ liệu',
            ket_qua_hien_tai: 'Không xác định',
            phien_du_doan: 0,
            phien_hien_tai: 0,
            chi_tiet: {
                thuat_toan: this.name,
                version: this.version,
                tong_phien_phan_tich: 0,
                ty_le_tai: '0%',
                ty_le_xiu: '0%',
                diem_tin_cay: 50,
                markov_probabilities: { TAI: 0.5, XIU: 0.5 }
            }
        };
    }
}

// ============================================================
// SERVER API (giữ nguyên)
// ============================================================

const predictor = new BalancedPredictor();
let cache = { taixiu: null, taixiumd5: null, timestamp: 0, ttl: 3000 };

async function getPrediction(apiUrl, cacheKey) {
    const now = Date.now();
    if (cache[cacheKey] && (now - cache.timestamp < cache.ttl)) return cache[cacheKey];

    try {
        const response = await axios.get(apiUrl, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } });
        const data = response.data;
        if (!data.list || !data.list.length) throw new Error('Không có dữ liệu');

        const results = data.list.map(item => ({ result: item.resultTruyenThong, id: item.id }));
        const prediction = predictor.predict(results);
        cache[cacheKey] = prediction;
        cache.timestamp = now;
        return prediction;
    } catch (error) {
        console.error('Lỗi:', error.message);
        return { do_tin_cay: 50, du_doan: 'Tài', ket_qua_hien_tai: 'Không xác định', pattern: 'Lỗi dữ liệu', phien_du_doan: 0, phien_hien_tai: 0, chi_tiet: { error: error.message } };
    }
}

app.get('/dudoan/taixiu', async (req, res) => {
    try {
        const result = await getPrediction('https://wtx.tele68.com/v1/tx/sessions', 'taixiu');
        res.json(result);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/dudoan/taixiumd5', async (req, res) => {
    try {
        const result = await getPrediction('https://wtxmd52.tele68.com/v1/txmd5/sessions', 'taixiumd5');
        res.json(result);
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/dudoan/thongke', async (req, res) => {
    try {
        const apis = [
            { name: 'Tài Xỉu', url: 'https://wtx.tele68.com/v1/tx/sessions' },
            { name: 'Tài Xỉu MD5', url: 'https://wtxmd52.tele68.com/v1/txmd5/sessions' }
        ];
        const stats = [];
        for (const api of apis) {
            const response = await axios.get(api.url, { timeout: 10000 });
            const data = response.data;
            if (data.list && data.list.length) {
                const results = data.list.map(item => item.resultTruyenThong);
                const tai = results.filter(r => r === 'TAI').length;
                const xiu = results.length - tai;
                stats.push({
                    source: api.name,
                    total: results.length,
                    tai, xiu,
                    ty_le_tai: (tai / results.length * 100).toFixed(1) + '%',
                    ty_le_xiu: (xiu / results.length * 100).toFixed(1) + '%',
                    gan_nhat: results.slice(0, 10).map(r => r === 'TAI' ? 'T' : 'X').join(' '),
                    phien_moi_nhat: data.list[0]?.id || 0
                });
            }
        }
        res.json({ timestamp: new Date().toISOString(), data: stats });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/health', (req, res) => {
    res.json({ status: 'online', version: predictor.version, name: predictor.name, timestamp: new Date().toISOString(), endpoints: ['/dudoan/taixiu', '/dudoan/taixiumd5', '/dudoan/thongke', '/health'] });
});

app.get('/', (req, res) => {
    res.json({
        name: predictor.name,
        version: predictor.version,
        description: 'API dự đoán Tài Xỉu cân bằng với random có điều khiển',
        endpoints: {
            predict_tai_xiu: '/dudoan/taixiu',
            predict_tai_xiu_md5: '/dudoan/taixiumd5',
            statistics: '/dudoan/thongke',
            health: '/health'
        }
    });
});

app.listen(PORT, () => {
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║   🎲 TÀI XỈU BALANCED PREDICTOR v3.0           ║');
    console.log('║   Cân bằng & Random có điều khiển              ║');
    console.log('╚══════════════════════════════════════════════════╝');
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log('📊 Endpoints:');
    console.log(`   🎯 GET  /dudoan/taixiu`);
    console.log(`   🎯 GET  /dudoan/taixiumd5`);
    console.log(`   📊 GET  /dudoan/thongke`);
    console.log(`   ❤️  GET  /health`);
    console.log(`   🏠 GET  /`);
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('🤖 Đang sẵn sàng dự đoán...');
    console.log('╚══════════════════════════════════════════════════╝');
});

module.exports = app;