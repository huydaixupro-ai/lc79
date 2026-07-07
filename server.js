const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// THUẬT TOÁN DỰ ĐOÁN ĐƠN GIẢN VÀ CÂN BẰNG
// ============================================================

class SimplePredictor {
    constructor() {
        this.version = '2.0.0';
        this.name = 'Tài Xỉu Predictor';
    }

    /**
     * Dự đoán chính với logic đơn giản và cân bằng
     */
    predict(results) {
        if (!results || results.length < 10) {
            return this._defaultPrediction();
        }

        // Chuẩn bị dữ liệu
        const data = this._prepareData(results);
        
        // 1. Tỉ lệ tổng thể
        const totalRatio = data.totalTAI / data.total;
        
        // 2. Tỉ lệ 10 phiên gần nhất
        const recent10 = data.windows[10] ? data.windows[10].ratio : 0.5;
        const recent20 = data.windows[20] ? data.windows[20].ratio : 0.5;
        const recent50 = data.windows[50] ? data.windows[50].ratio : 0.5;
        
        // 3. Streak hiện tại
        const streak = this._findStreak(data.results);
        const currentSide = data.results[0]; // TAI hoặc XIU
        
        // 4. Markov bậc 1 đơn giản
        const markovProb = this._simpleMarkov(data.results);
        
        // 5. Tổng hợp điểm số (cân bằng, trọng số bằng nhau)
        let score = 0;
        let totalWeight = 0;
        
        // Tỉ lệ tổng (trọng số 1)
        const weightTotal = 1.0;
        score += (totalRatio - 0.5) * 2 * weightTotal;
        totalWeight += weightTotal;
        
        // Tỉ lệ 10 phiên (trọng số 1.2 - ưu tiên gần đây)
        const weight10 = 1.2;
        score += (recent10 - 0.5) * 2 * weight10;
        totalWeight += weight10;
        
        // Tỉ lệ 20 phiên (trọng số 1.0)
        const weight20 = 1.0;
        score += (recent20 - 0.5) * 2 * weight20;
        totalWeight += weight20;
        
        // Tỉ lệ 50 phiên (trọng số 0.8)
        const weight50 = 0.8;
        score += (recent50 - 0.5) * 2 * weight50;
        totalWeight += weight50;
        
        // Streak: nếu streak >= 4, có xu hướng đảo chiều (trọng số 0.5)
        if (streak >= 4) {
            const direction = currentSide === 'TAI' ? -1 : 1; // đảo chiều
            const strength = Math.min(1, (streak - 3) / 3);
            score += direction * strength * 0.5;
            totalWeight += 0.5;
        }
        
        // Markov (trọng số 0.8)
        const markovScore = (markovProb.TAI - 0.5) * 2;
        score += markovScore * 0.8;
        totalWeight += 0.8;
        
        // Tính điểm cuối cùng
        let finalScore = totalWeight > 0 ? score / totalWeight : 0;
        
        // Điều chỉnh bổ sung: nếu điểm rất lệch nhưng tỷ lệ thực tế lại ngược lại, thì giảm thiên vị
        // Ví dụ: nếu finalScore > 0.5 nhưng totalRatio < 0.45, giảm điểm
        if (finalScore > 0.3 && totalRatio < 0.45) {
            finalScore = finalScore * 0.5; // giảm độ lệch
        } else if (finalScore < -0.3 && totalRatio > 0.55) {
            finalScore = finalScore * 0.5;
        }
        
        // Quyết định cuối
        const prediction = finalScore > 0 ? 'TAI' : 'XIU';
        
        // Độ tin cậy: dựa trên mức độ chênh lệch và độ dài dữ liệu
        const confidence = Math.min(95, 50 + Math.abs(finalScore) * 30);
        const finalConfidence = Math.round(Math.max(50, confidence));
        
        // Tạo mô tả pattern
        let patternDesc = this._generatePatternDescription(streak, currentSide, prediction);
        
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
                markov_probabilities: markovProb,
                final_score: finalScore
            }
        };
    }

    /**
     * Chuẩn bị dữ liệu
     */
    _prepareData(results) {
        const total = results.length;
        const totalTAI = results.filter(r => r === 'TAI' || r.result === 'TAI').length;
        const totalXIU = total - totalTAI;
        
        // Chuyển đổi thành mảng kết quả thuần
        const rawResults = results.map(r => r === 'TAI' || r.result === 'TAI' ? 'TAI' : 'XIU');
        
        // Các cửa sổ
        const windows = {};
        [10, 20, 50].forEach(size => {
            if (total >= size) {
                const slice = rawResults.slice(0, size);
                const tai = slice.filter(r => r === 'TAI').length;
                windows[size] = {
                    tai,
                    xiu: size - tai,
                    ratio: tai / size
                };
            }
        });
        
        return {
            rawResults,
            results: rawResults,
            total,
            totalTAI,
            totalXIU,
            windows
        };
    }

    /**
     * Tìm độ dài streak hiện tại
     */
    _findStreak(results) {
        if (results.length === 0) return 0;
        let streak = 1;
        const first = results[0];
        for (let i = 1; i < results.length; i++) {
            if (results[i] === first) streak++;
            else break;
        }
        return streak;
    }

    /**
     * Markov bậc 1 đơn giản
     */
    _simpleMarkov(results) {
        if (results.length < 2) {
            return { TAI: 0.5, XIU: 0.5 };
        }
        let taiToTai = 0, taiToXiu = 0, xiuToTai = 0, xiuToXiu = 0;
        for (let i = 0; i < results.length - 1; i++) {
            const current = results[i];
            const next = results[i+1];
            if (current === 'TAI') {
                if (next === 'TAI') taiToTai++;
                else taiToXiu++;
            } else {
                if (next === 'TAI') xiuToTai++;
                else xiuToXiu++;
            }
        }
        const totalTai = taiToTai + taiToXiu;
        const totalXiu = xiuToTai + xiuToXiu;
        const probTaiFromTai = totalTai > 0 ? taiToTai / totalTai : 0.5;
        const probTaiFromXiu = totalXiu > 0 ? xiuToTai / totalXiu : 0.5;
        
        // Trạng thái hiện tại
        const current = results[0];
        let taiProb = 0.5;
        if (current === 'TAI') {
            taiProb = probTaiFromTai;
        } else {
            taiProb = probTaiFromXiu;
        }
        return { TAI: taiProb, XIU: 1 - taiProb };
    }

    /**
     * Tạo mô tả pattern
     */
    _generatePatternDescription(streak, currentSide, prediction) {
        if (streak >= 4) {
            return `Bệt ${streak} phiên ${currentSide === 'TAI' ? 'Tài' : 'Xỉu'}, dự đoán đảo chiều`;
        } else if (streak >= 2) {
            return `Đang có ${streak} phiên ${currentSide === 'TAI' ? 'Tài' : 'Xỉu'}`;
        } else {
            return `Xu hướng ngắn hạn nghiêng về ${prediction === 'TAI' ? 'Tài' : 'Xỉu'}`;
        }
    }

    /**
     * Dự đoán mặc định
     */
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
// SERVER API (giữ nguyên như cũ)
// ============================================================

const predictor = new SimplePredictor();

let cache = {
    taixiu: null,
    taixiumd5: null,
    timestamp: 0,
    ttl: 3000
};

async function getPrediction(apiUrl, cacheKey) {
    const now = Date.now();
    if (cache[cacheKey] && (now - cache.timestamp < cache.ttl)) {
        return cache[cacheKey];
    }

    try {
        const response = await axios.get(apiUrl, {
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const data = response.data;
        if (!data.list || data.list.length === 0) {
            throw new Error('Không có dữ liệu');
        }

        const list = data.list;
        const results = list.map(item => ({
            result: item.resultTruyenThong,
            id: item.id
        }));

        const prediction = predictor.predict(results);
        cache[cacheKey] = prediction;
        cache.timestamp = now;

        return prediction;
    } catch (error) {
        console.error('Lỗi:', error.message);
        return {
            do_tin_cay: 50,
            du_doan: 'Tài',
            ket_qua_hien_tai: 'Không xác định',
            pattern: 'Lỗi dữ liệu',
            phien_du_doan: 0,
            phien_hien_tai: 0,
            chi_tiet: { error: error.message }
        };
    }
}

// Endpoints (giữ nguyên)
app.get('/dudoan/taixiu', async (req, res) => {
    try {
        const result = await getPrediction(
            'https://wtx.tele68.com/v1/tx/sessions',
            'taixiu'
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/dudoan/taixiumd5', async (req, res) => {
    try {
        const result = await getPrediction(
            'https://wtxmd52.tele68.com/v1/txmd5/sessions',
            'taixiumd5'
        );
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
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
            
            if (data.list && data.list.length > 0) {
                const results = data.list.map(item => item.resultTruyenThong);
                const tai = results.filter(r => r === 'TAI').length;
                const xiu = results.length - tai;
                
                stats.push({
                    source: api.name,
                    total: results.length,
                    tai,
                    xiu,
                    ty_le_tai: (tai / results.length * 100).toFixed(1) + '%',
                    ty_le_xiu: (xiu / results.length * 100).toFixed(1) + '%',
                    gan_nhat: results.slice(0, 10).map(r => r === 'TAI' ? 'T' : 'X').join(' '),
                    phien_moi_nhat: data.list[0] ? data.list[0].id : 0
                });
            }
        }
        
        res.json({
            timestamp: new Date().toISOString(),
            data: stats
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/health', (req, res) => {
    res.json({
        status: 'online',
        version: predictor.version,
        name: predictor.name,
        timestamp: new Date().toISOString(),
        endpoints: [
            '/dudoan/taixiu',
            '/dudoan/taixiumd5',
            '/dudoan/thongke',
            '/health'
        ]
    });
});

app.get('/', (req, res) => {
    res.json({
        name: predictor.name,
        version: predictor.version,
        description: 'API dự đoán Tài Xỉu với thuật toán đơn giản, cân bằng',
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
    console.log('║   🎲 TÀI XỈU PREDICTOR v2.0 (Đơn giản & Cân bằng) ║');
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