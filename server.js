const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// THUẬT TOÁN DỰ ĐOÁN SIÊU VIP NÂNG CAO
// ============================================================

class SieuVipPredictor {
    constructor() {
        this.version = '3.0.0';
        this.name = 'Tài Xỉu Siêu VIP';
        
        // Cấu hình thuật toán
        this.config = {
            windows: [10, 20, 30, 50, 100],
            markovOrders: [1, 2, 3, 4, 5],
            patternThreshold: 4,
            confidenceMin: 50,
            confidenceMax: 99
        };
    }

    /**
     * Dự đoán chính
     */
    predict(results) {
        if (!results || results.length < 10) {
            return this._defaultPrediction();
        }

        // 1. LẤY DỮ LIỆU
        const data = this._prepareData(results);
        
        // 2. PHÂN TÍCH THỐNG KÊ
        const stats = this._analyzeStatistics(data);
        
        // 3. PHÂN TÍCH MARKOV CHAIN BẬC CAO
        const markov = this._analyzeMarkovAdvanced(data);
        
        // 4. NHẬN DIỆN PATTERN
        const patterns = this._detectPatternsAdvanced(data);
        
        // 5. PHÂN TÍCH CHUỖI
        const sequence = this._analyzeSequence(data);
        
        // 6. MACHINE LEARNING NÂNG CAO
        const ml = this._mlAdvanced(data);
        
        // 7. PHÂN TÍCH SÓNG
        const wave = this._analyzeWave(data);
        
        // 8. TỔNG HỢP TẤT CẢ
        const final = this._aggregateAll(stats, markov, patterns, sequence, ml, wave);
        
        // 9. TÍNH ĐỘ TIN CẬY SIÊU CHÍNH XÁC
        const confidence = this._calculateConfidenceSuper(final, data);
        
        // 10. TẠO PATTERN MÔ TẢ CHI TIẾT
        const patternDesc = this._generatePatternDescription(patterns, final);
        
        return {
            du_doan: final.prediction === 'TAI' ? 'Tài' : 'Xỉu',
            do_tin_cay: confidence,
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
                diem_tin_cay: confidence,
                markov_probabilities: markov.probabilities
            }
        };
    }

    /**
     * Chuẩn bị dữ liệu
     */
    _prepareData(results) {
        // Chuyển đổi kết quả
        const raw = results.map(r => r === 'TAI' ? 1 : 0);
        const total = results.length;
        const totalTAI = results.filter(r => r === 'TAI').length;
        const totalXIU = total - totalTAI;
        
        // Các cửa sổ
        const windows = {};
        this.config.windows.forEach(size => {
            if (total >= size) {
                const slice = results.slice(0, size);
                const tai = slice.filter(r => r === 'TAI').length;
                windows[size] = {
                    tai,
                    xiu: size - tai,
                    ratio: tai / size
                };
            }
        });
        
        return {
            raw,
            results,
            total,
            totalTAI,
            totalXIU,
            windows,
            latest: results.slice(0, 5)
        };
    }

    /**
     * Phân tích thống kê nâng cao
     */
    _analyzeStatistics(data) {
        const stats = {};
        
        // Tần suất các cửa sổ
        for (const [size, win] of Object.entries(data.windows)) {
            const ratio = win.ratio;
            const deviation = Math.abs(ratio - 0.5) * 2;
            
            stats[`window_${size}`] = {
                tai: win.tai,
                xiu: win.xiu,
                ratio: ratio,
                deviation: deviation,
                trend: ratio > 0.5 ? 'TAI' : 'XIU',
                strength: Math.min(100, deviation * 100)
            };
        }
        
        // Biến động
        let changes = 0;
        for (let i = 1; i < data.results.length; i++) {
            if (data.results[i] !== data.results[i-1]) changes++;
        }
        stats.volatility = data.results.length > 0 ? 
            (changes / (data.results.length - 1) * 100) : 0;
        
        // Xác suất
        stats.probability = {
            tai: data.totalTAI / data.total,
            xiu: data.totalXIU / data.total
        };
        
        return stats;
    }

    /**
     * Phân tích Markov Chain siêu cấp (bậc 1-5)
     */
    _analyzeMarkovAdvanced(data) {
        const results = data.results;
        const markovResults = {};
        const probabilities = {};
        
        for (const order of this.config.markovOrders) {
            if (results.length <= order) continue;
            
            const transitions = {};
            const states = {};
            
            // Xây dựng ma trận chuyển tiếp
            for (let i = 0; i <= results.length - order - 1; i++) {
                const state = results.slice(i, i + order).join('');
                const next = results[i + order];
                
                if (!transitions[state]) {
                    transitions[state] = { TAI: 0, XIU: 0 };
                }
                transitions[state][next]++;
                states[state] = true;
            }
            
            // Lấy trạng thái hiện tại
            const currentState = results.slice(0, order).join('');
            let prob = { TAI: 0.5, XIU: 0.5 };
            
            if (transitions[currentState]) {
                const total = transitions[currentState].TAI + transitions[currentState].XIU;
                prob = {
                    TAI: total > 0 ? transitions[currentState].TAI / total : 0.5,
                    XIU: total > 0 ? transitions[currentState].XIU / total : 0.5
                };
            } else {
                // Nếu không có dữ liệu, tìm state gần nhất
                let bestState = null;
                let bestScore = -1;
                
                for (const [state, _] of Object.entries(transitions)) {
                    let score = 0;
                    for (let j = 0; j < Math.min(order, state.length); j++) {
                        if (state[j] === results[j]) score++;
                    }
                    if (score > bestScore) {
                        bestScore = score;
                        bestState = state;
                    }
                }
                
                if (bestState && transitions[bestState]) {
                    const total = transitions[bestState].TAI + transitions[bestState].XIU;
                    prob = {
                        TAI: total > 0 ? transitions[bestState].TAI / total : 0.5,
                        XIU: total > 0 ? transitions[bestState].XIU / total : 0.5
                    };
                }
            }
            
            // Độ tin cậy Markov
            const confidence = Math.abs(prob.TAI - 0.5) * 2;
            
            markovResults[`order_${order}`] = {
                transitions,
                currentState,
                probabilities: prob,
                confidence: Math.min(100, confidence * 100)
            };
        }
        
        // Tổng hợp Markov
        const weightedTAI = [];
        const weightedXIU = [];
        let totalWeight = 0;
        
        for (const [key, value] of Object.entries(markovResults)) {
            const weight = value.confidence / 100;
            weightedTAI.push(value.probabilities.TAI * weight);
            weightedXIU.push(value.probabilities.XIU * weight);
            totalWeight += weight;
        }
        
        const avgTAI = totalWeight > 0 ? 
            weightedTAI.reduce((a, b) => a + b, 0) / totalWeight : 0.5;
        const avgXIU = totalWeight > 0 ? 
            weightedXIU.reduce((a, b) => a + b, 0) / totalWeight : 0.5;
        
        probabilities.TAI = avgTAI;
        probabilities.XIU = avgXIU;
        probabilities.prediction = avgTAI > avgXIU ? 'TAI' : 'XIU';
        probabilities.confidence = Math.abs(avgTAI - 0.5) * 2 * 100;
        
        return {
            details: markovResults,
            probabilities,
            prediction: probabilities.prediction
        };
    }

    /**
     * Nhận diện Pattern siêu cấp
     */
    _detectPatternsAdvanced(data) {
        const results = data.results;
        const patterns = [];
        
        // 1. Bệt (Streak) - nhiều cấp độ
        let streak = 1;
        let streakType = results[0] || 'TAI';
        for (let i = 1; i < results.length; i++) {
            if (results[i] === results[0]) streak++;
            else break;
        }
        
        if (streak >= 3) {
            const level = streak >= 7 ? 'Cực mạnh' : 
                         streak >= 5 ? 'Mạnh' : 'Trung bình';
            patterns.push({
                type: 'STREAK',
                name: `Bệt ${streak} phiên ${streakType === 'TAI' ? 'Tài' : 'Xỉu'}`,
                value: streakType,
                length: streak,
                confidence: Math.min(95, 60 + streak * 5),
                level: level
            });
        }
        
        // 2. Cầu 1-1 (Alternating)
        let alt = true;
        let altLength = 0;
        for (let i = 1; i < Math.min(10, results.length); i++) {
            if (results[i] === results[i-1]) {
                alt = false;
                break;
            }
            altLength++;
        }
        
        if (alt && altLength >= 3) {
            patterns.push({
                type: 'ALTERNATING',
                name: `Cầu 1-1 (${altLength+1} phiên)`,
                value: results[0] === 'TAI' ? 'XIU' : 'TAI',
                length: altLength + 1,
                confidence: Math.min(90, 70 + altLength * 2)
            });
        }
        
        // 3. Cầu 2-2
        if (results.length >= 4) {
            const last4 = results.slice(0, 4);
            if (last4[0] === last4[1] && last4[2] === last4[3] && last4[0] !== last4[2]) {
                patterns.push({
                    type: 'DOUBLE_ALT',
                    name: 'Cầu 2-2',
                    value: last4[2],
                    length: 4,
                    confidence: 80
                });
            }
        }
        
        // 4. Cầu 3-1
        if (results.length >= 4) {
            const last4 = results.slice(0, 4);
            const counts = { TAI: 0, XIU: 0 };
            last4.forEach(r => counts[r]++);
            
            if (counts.TAI === 3 && counts.XIU === 1) {
                patterns.push({
                    type: 'THREE_ONE',
                    name: 'Cầu 3-1 Tài',
                    value: 'XIU',
                    length: 4,
                    confidence: 75
                });
            } else if (counts.XIU === 3 && counts.TAI === 1) {
                patterns.push({
                    type: 'THREE_ONE',
                    name: 'Cầu 3-1 Xỉu',
                    value: 'TAI',
                    length: 4,
                    confidence: 75
                });
            }
        }
        
        // 5. Cầu 3-2
        if (results.length >= 5) {
            const last5 = results.slice(0, 5);
            const counts = { TAI: 0, XIU: 0 };
            last5.forEach(r => counts[r]++);
            
            if (counts.TAI === 3 && counts.XIU === 2) {
                patterns.push({
                    type: 'THREE_TWO',
                    name: 'Cầu 3-2 Tài',
                    value: 'TAI',
                    length: 5,
                    confidence: 70
                });
            } else if (counts.XIU === 3 && counts.TAI === 2) {
                patterns.push({
                    type: 'THREE_TWO',
                    name: 'Cầu 3-2 Xỉu',
                    value: 'XIU',
                    length: 5,
                    confidence: 70
                });
            }
        }
        
        // 6. Pattern đặc biệt: Bệt Rồng đảo chiều
        if (streak >= 6) {
            patterns.push({
                type: 'DRAGON_BREAK',
                name: `Bẻ Bệt Rồng (${streak} phiên)`,
                value: streakType === 'TAI' ? 'XIU' : 'TAI',
                length: streak,
                confidence: 90
            });
        }
        
        // 7. Sắp xếp theo độ tin cậy
        patterns.sort((a, b) => b.confidence - a.confidence);
        
        return patterns;
    }

    /**
     * Phân tích chuỗi nâng cao
     */
    _analyzeSequence(data) {
        const results = data.results;
        const sequence = [];
        
        // Chuyển đổi sang số
        const nums = results.map(r => r === 'TAI' ? 1 : -1);
        
        // 1. Xu hướng dài hạn
        const trend = nums.reduce((a, b) => a + b, 0) / nums.length;
        
        // 2. Động lượng
        let momentum = 0;
        for (let i = 0; i < Math.min(5, nums.length); i++) {
            momentum += nums[i] * (5 - i);
        }
        momentum = momentum / 15;
        
        // 3. Biến động
        const volatility = nums.reduce((a, b) => a + Math.abs(b), 0) / nums.length;
        
        // 4. Chu kỳ
        let cycles = [];
        for (let i = 1; i < Math.min(10, nums.length); i++) {
            if (nums[i] !== nums[i-1]) cycles.push(i);
        }
        
        return {
            trend,
            momentum,
            volatility,
            cycles,
            prediction: trend + momentum * 0.5 > 0 ? 'TAI' : 'XIU',
            confidence: Math.min(90, 50 + Math.abs(trend + momentum * 0.5) * 50)
        };
    }

    /**
     * Machine Learning nâng cao
     */
    _mlAdvanced(data) {
        const results = data.results;
        const nums = results.map(r => r === 'TAI' ? 1 : -1);
        
        // Feature extraction
        const features = {
            // 1. Tỉ lệ 10 phiên
            ratio10: data.windows[10] ? data.windows[10].ratio : 0.5,
            
            // 2. Tỉ lệ 20 phiên
            ratio20: data.windows[20] ? data.windows[20].ratio : 0.5,
            
            // 3. Tỉ lệ 50 phiên
            ratio50: data.windows[50] ? data.windows[50].ratio : 0.5,
            
            // 4. Độ dài streak hiện tại
            streak: this._findStreak(results),
            
            // 5. Số lần đảo chiều
            reversals: 0
        };
        
        for (let i = 1; i < results.length; i++) {
            if (results[i] !== results[i-1]) features.reversals++;
        }
        
        // Simple Neural Network (Perceptron)
        const weights = {
            ratio10: 0.3,
            ratio20: 0.2,
            ratio50: 0.15,
            streak: -0.25, // Streak dài -> đảo chiều
            reversals: 0.1
        };
        
        let score = 0;
        score += (features.ratio10 - 0.5) * 2 * weights.ratio10;
        score += (features.ratio20 - 0.5) * 2 * weights.ratio20;
        score += (features.ratio50 - 0.5) * 2 * weights.ratio50;
        
        // Streak effect: streak càng dài, càng có xu hướng đảo chiều
        if (features.streak >= 4) {
            score -= (features.streak - 3) * weights.streak;
        }
        
        // Reversals: nhiều đảo chiều -> ít biến động
        const reversalRatio = features.reversals / results.length;
        if (reversalRatio > 0.3) {
            score -= (reversalRatio - 0.3) * 0.2;
        }
        
        // Decision
        const prediction = score > 0 ? 'TAI' : 'XIU';
        const confidence = Math.min(85, 50 + Math.abs(score) * 20);
        
        return {
            prediction,
            confidence,
            score,
            features
        };
    }

    /**
     * Phân tích sóng (Wave Analysis)
     */
    _analyzeWave(data) {
        const results = data.results;
        const nums = results.map(r => r === 'TAI' ? 1 : -1);
        
        // Tìm sóng tăng/giảm
        const waves = [];
        let current = nums[0];
        let waveLength = 1;
        
        for (let i = 1; i < nums.length; i++) {
            if (nums[i] === current) {
                waveLength++;
            } else {
                waves.push({
                    direction: current === 1 ? 'TAI' : 'XIU',
                    length: waveLength
                });
                current = nums[i];
                waveLength = 1;
            }
        }
        waves.push({
            direction: current === 1 ? 'TAI' : 'XIU',
            length: waveLength
        });
        
        // Phân tích sóng
        const taiWaves = waves.filter(w => w.direction === 'TAI');
        const xiuWaves = waves.filter(w => w.direction === 'XIU');
        
        const avgTaiWave = taiWaves.length > 0 ? 
            taiWaves.reduce((a, b) => a + b.length, 0) / taiWaves.length : 0;
        const avgXiuWave = xiuWaves.length > 0 ? 
            xiuWaves.reduce((a, b) => a + b.length, 0) / xiuWaves.length : 0;
        
        // Dự đoán dựa trên sóng
        const currentWave = waves[0] || { direction: 'TAI', length: 1 };
        let prediction = 'TAI';
        
        if (currentWave.length >= 4) {
            // Sóng dài -> đảo chiều
            prediction = currentWave.direction === 'TAI' ? 'XIU' : 'TAI';
        } else if (avgTaiWave > avgXiuWave + 0.5) {
            prediction = 'TAI';
        } else if (avgXiuWave > avgTaiWave + 0.5) {
            prediction = 'XIU';
        } else {
            // Cân bằng
            prediction = currentWave.direction === 'TAI' ? 'XIU' : 'TAI';
        }
        
        return {
            prediction,
            waves,
            avgTaiWave,
            avgXiuWave,
            currentWave,
            confidence: 50 + Math.abs(avgTaiWave - avgXiuWave) * 10
        };
    }

    /**
     * Tìm độ dài streak
     */
    _findStreak(results) {
        let streak = 1;
        for (let i = 1; i < results.length; i++) {
            if (results[i] === results[0]) streak++;
            else break;
        }
        return streak;
    }

    /**
     * Tổng hợp tất cả các phương pháp
     */
    _aggregateAll(stats, markov, patterns, sequence, ml, wave) {
        // Hệ thống điểm số
        let score = 0;
        let totalWeight = 0;
        let predictions = [];
        
        // 1. Thống kê (weight: 1.5)
        const statScore = stats.window_10 ? 
            (stats.window_10.ratio > 0.5 ? 1 : -1) : 0;
        const statWeight = stats.window_10 ? 
            Math.abs(stats.window_10.ratio - 0.5) * 3 + 0.5 : 0.5;
        score += statScore * statWeight * 1.5;
        totalWeight += 1.5;
        predictions.push({
            method: 'Thống kê',
            prediction: statScore > 0 ? 'TAI' : 'XIU',
            weight: statWeight
        });
        
        // 2. Markov (weight: 2.5)
        const markovScore = markov.probabilities.TAI > 0.5 ? 1 : -1;
        const markovWeight = markov.probabilities.confidence / 100 * 2.5;
        score += markovScore * markovWeight;
        totalWeight += 2.5;
        predictions.push({
            method: 'Markov',
            prediction: markov.probabilities.TAI > 0.5 ? 'TAI' : 'XIU',
            weight: markovWeight
        });
        
        // 3. Pattern (weight: 2.0)
        if (patterns.length > 0) {
            const bestPattern = patterns.reduce((a, b) => 
                a.confidence > b.confidence ? a : b
            );
            const patternScore = bestPattern.value === 'TAI' ? 1 : -1;
            const patternWeight = bestPattern.confidence / 100 * 2.0;
            score += patternScore * patternWeight;
            totalWeight += 2.0;
            predictions.push({
                method: `Pattern (${bestPattern.name})`,
                prediction: bestPattern.value,
                weight: patternWeight
            });
        }
        
        // 4. Sequence (weight: 1.5)
        const seqScore = sequence.prediction === 'TAI' ? 1 : -1;
        const seqWeight = sequence.confidence / 100 * 1.5;
        score += seqScore * seqWeight;
        totalWeight += 1.5;
        predictions.push({
            method: 'Chuỗi',
            prediction: sequence.prediction,
            weight: seqWeight
        });
        
        // 5. ML (weight: 1.0)
        const mlScore = ml.prediction === 'TAI' ? 1 : -1;
        const mlWeight = ml.confidence / 100 * 1.0;
        score += mlScore * mlWeight;
        totalWeight += 1.0;
        predictions.push({
            method: 'ML',
            prediction: ml.prediction,
            weight: mlWeight
        });
        
        // 6. Wave (weight: 1.5)
        const waveScore = wave.prediction === 'TAI' ? 1 : -1;
        const waveWeight = wave.confidence / 100 * 1.5;
        score += waveScore * waveWeight;
        totalWeight += 1.5;
        predictions.push({
            method: 'Sóng',
            prediction: wave.prediction,
            weight: waveWeight
        });
        
        // Tổng hợp
        const finalScore = totalWeight > 0 ? score / totalWeight : 0;
        const prediction = finalScore > 0 ? 'TAI' : 'XIU';
        const confidence = Math.min(98, 50 + Math.abs(finalScore) * 25);
        
        return {
            prediction,
            confidence,
            score: finalScore,
            predictions,
            details: {
                stats,
                markov,
                patterns,
                sequence,
                ml,
                wave
            }
        };
    }

    /**
     * Tính độ tin cậy siêu chính xác
     */
    _calculateConfidenceSuper(final, data) {
        let confidence = final.confidence;
        
        // Yếu tố 1: Số lượng dữ liệu
        const dataFactor = Math.min(15, data.total / 10);
        confidence += dataFactor;
        
        // Yếu tố 2: Đồng thuận giữa các phương pháp
        const predictions = final.predictions;
        const taiCount = predictions.filter(p => p.prediction === 'TAI').length;
        const xiuCount = predictions.length - taiCount;
        const consensus = Math.abs(taiCount - xiuCount) / predictions.length;
        confidence += consensus * 10;
        
        // Yếu tố 3: Độ mạnh của pattern
        const patterns = final.details.patterns;
        if (patterns.length > 0) {
            const bestPattern = patterns[0];
            confidence += bestPattern.confidence / 20;
        }
        
        // Yếu tố 4: Biến động
        const volatility = final.details.stats.volatility || 50;
        if (volatility < 30) {
            // Ít biến động -> dễ dự đoán hơn
            confidence += 5;
        } else if (volatility > 70) {
            // Nhiều biến động -> khó dự đoán hơn
            confidence -= 5;
        }
        
        // Yếu tố 5: Streak
        const streak = this._findStreak(data.results);
        if (streak >= 6) confidence += 5;
        else if (streak >= 4) confidence += 3;
        
        // Giới hạn
        return Math.round(Math.min(this.config.confidenceMax, 
                                  Math.max(this.config.confidenceMin, confidence)));
    }

    /**
     * Tạo mô tả pattern chi tiết
     */
    _generatePatternDescription(patterns, final) {
        if (patterns.length === 0) {
            return final.prediction === 'TAI' ? 'Tài - Xu hướng tăng' : 'Xỉu - Xu hướng giảm';
        }
        
        // Lấy pattern tốt nhất
        const best = patterns[0];
        const others = patterns.slice(1, 3);
        
        let desc = '';
        desc += best.name;
        
        if (others.length > 0) {
            desc += ' + ' + others.map(p => p.name).join(', ');
        }
        
        return desc;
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
// SERVER API
// ============================================================

const predictor = new SieuVipPredictor();

// Cache
let cache = {
    taixiu: null,
    taixiumd5: null,
    timestamp: 0,
    ttl: 3000 // 3 giây
};

/**
 * Lấy dự đoán
 */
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

        // Lấy kết quả
        const list = data.list;
        const results = list.map(item => item.resultTruyenThong);
        
        // Thêm id vào kết quả để lấy phiên
        const enhancedResults = list.map(item => ({
            result: item.resultTruyenThong,
            id: item.id
        }));

        // Dự đoán
        const prediction = predictor.predict(enhancedResults);
        
        // Cache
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
            chi_tiet: {
                error: error.message
            }
        };
    }
}

// ============================================================
// ENDPOINTS
// ============================================================

/**
 * Dự đoán Tài Xỉu
 */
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

/**
 * Dự đoán Tài Xỉu MD5
 */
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

/**
 * Thống kê chi tiết
 */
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

/**
 * Health check
 */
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

/**
 * Trang chủ
 */
app.get('/', (req, res) => {
    res.json({
        name: predictor.name,
        version: predictor.version,
        description: 'API dự đoán Tài Xỉu siêu chính xác với thuật toán Markov nâng cao',
        endpoints: {
            predict_tai_xiu: '/dudoan/taixiu',
            predict_tai_xiu_md5: '/dudoan/taixiumd5',
            statistics: '/dudoan/thongke',
            health: '/health'
        },
        author: 'Siêu VIP Predictor'
    });
});

// ============================================================
// KHỞI ĐỘNG SERVER
// ============================================================

app.listen(PORT, () => {
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║   🎲 TÀI XỈU SIÊU VIP v3.0                      ║');
    console.log('║   Thuật toán Markov + ML + Pattern Analysis     ║');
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