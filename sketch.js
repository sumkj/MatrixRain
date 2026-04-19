// State definitions for the cinematic sequence
const STATE_RAIN = 0;
const STATE_MESSAGE = 1;
const STATE_FADE = 2;
const STATE_RESTART = 3;

let currentState = STATE_RAIN;
let stateStartTime = 0;

// タイミング（ミリ秒単位）
// 15秒間雨 → 6秒間メッセージ → 4秒間暗転
const DURATION_RAIN = 15000;      
const DURATION_MESSAGE = 6000;    
const DURATION_FADE = 4000;       

let streams = [];
let symbolSize = 16;
let textPool = "";
let highlightChars = "詩生画出来";
let messageStr = "詩が生れて、画えが出来る。";

let baseColor;
let highlightColor;

function setup() {
    createCanvas(windowWidth, windowHeight);
    
    // data.jsから漱石の文章を読み込み
    if (typeof SOSEKI_TEXT !== 'undefined') {
        textPool = SOSEKI_TEXT;
    } else {
        textPool = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖ";
    }

    baseColor = color('#00BFFF');
    highlightColor = color('#F81983');
    
    textFont('monospace');
    textSize(symbolSize);
    textAlign(LEFT, TOP);
    
    initStreams();
    stateStartTime = millis();
}

function initStreams() {
    streams = [];
    let x = 0;
    while (x <= width) {
        let stream = new Stream(x);
        // 最初は画面全体に雨が存在するように、あらかじめY座標を満遍なく散らす
        stream.headY = random(0, height + 1000);
        streams.push(stream);
        x += symbolSize;
    }
}

function draw() {
    background(0); // 毎フレーム黒でリセットすることで残像（ゴースト）を防ぐ
    
    let currentTime = millis() - stateStartTime;
    
    // --- STATE 0: デジタルレイン状態 ---
    if (currentState === STATE_RAIN) {
        
        for (let stream of streams) {
            stream.render();
        }
        
        if (currentTime > DURATION_RAIN) {
            currentState = STATE_MESSAGE;
            stateStartTime = millis();
        }
        
    // --- STATE 1: デジタルレインとメッセージ表示 ---
    } else if (currentState === STATE_MESSAGE) {
        
        // 雨は降り続けるが、徐々に速度や発生を抑えたり、そのまま降らせたりする
        // 今回はそのまま降らせて背景にします
        for (let stream of streams) {
            stream.render();
        }
        
        // 横文字メッセージをフェードイン
        // 最初の2秒間でフェードインする
        let alpha = min(255, (currentTime / 2000) * 255);
        
        textAlign(CENTER, CENTER);
        
        // デバイスの幅に応じてメッセージサイズを調整
        let msgSize = min(width * 0.05, 60); 
        textSize(msgSize);
        fill(red(highlightColor), green(highlightColor), blue(highlightColor), alpha);
        
        // メッセージの背景をわずかに暗くして読みやすくする演出（オプション）
        push();
        fill(0, alpha * 0.7);
        rectMode(CENTER);
        rect(width/2, height/2, width, msgSize * 2);
        pop();
        
        text(messageStr, width / 2, height / 2);
        
        // その他の描画用に揃え方を戻す
        textAlign(LEFT, TOP);
        textSize(symbolSize);
        
        if (currentTime > DURATION_MESSAGE) {
            currentState = STATE_FADE;
            stateStartTime = millis();
        }
        
    // --- STATE 2: フェードアウト（暗転） ---
    } else if (currentState === STATE_FADE) {
        // パラパラと雨やメッセージを残しつつ、全体に黒いフィルタをかけていく
        for (let stream of streams) {
            stream.render();
        }
        
        textAlign(CENTER, CENTER);
        let msgSize = min(width * 0.05, 60);
        textSize(msgSize);
        fill(red(highlightColor), green(highlightColor), blue(highlightColor), 255);
        text(messageStr, width / 2, height / 2);
        textAlign(LEFT, TOP);
        textSize(symbolSize);
        
        // ここからフェードアウト（黒を徐々に濃くする）
        let fadeAlpha = min(255, (currentTime / DURATION_FADE) * 255);
        fill(0, fadeAlpha);
        rect(0, 0, width, height);
        
        if (currentTime > DURATION_FADE) {
            currentState = STATE_RESTART;
            stateStartTime = millis();
        }
        
    // --- STATE 3: リスタート（ループ） ---
    } else if (currentState === STATE_RESTART) {
        background(0);
        initStreams(); // 雨の位置をすべて再配置して綺麗にやり直す
        currentState = STATE_RAIN;
        stateStartTime = millis();
    }
}


// --- 1列の雨（ストリーム）を管理するクラス ---
class Stream {
    constructor(x) {
        this.x = x;
        this.reset();
    }
    
    reset() {
        this.symbols = [];
        this.totalSymbols = round(random(10, 40));  // 尾の長さ
        this.speed = random(2, 6);                  // 落ちるスピード
        this.headY = random(-2000, 0);              // 初期位置（画面外のランダムな高さ）
        
        let hasHead = (random(1) > 0.5);            // 50%の確率で先頭が明るい白い文字になる
        
        for (let i = 0; i < this.totalSymbols; i++) {
            let isHead = (i === 0 && hasHead);
            this.symbols.push(new MatrixSymbol(isHead));
        }
    }
    
    render() {
        // 描画
        for (let i = 0; i < this.symbols.length; i++) {
            let sym = this.symbols[i];
            
            // 先頭(i=0)からしっぽに向けてY座標を一つ分ずつ上にずらして描画する
            let symY = this.headY - (i * symbolSize);
            
            // 画面内にあるときだけ描画して軽くする
            if (symY > -symbolSize && symY <= height + symbolSize) {
                // しっぽに行くほど徐々に透明になる
                let alphaRatio = 1.0 - (i / this.totalSymbols);
                sym.render(this.x, symY, alphaRatio);
            }
            // ランダムなタイミングで文字をチカチカ入れ替える
            sym.updateValue();
        }
        
        // 下へ移動
        this.headY += this.speed;
        
        // ストリームの「しっぽ」まで全てが画面下部を通り過ぎたら、上空へリセットする
        if (this.headY - (this.totalSymbols * symbolSize) > height) {
            this.reset();
        }
    }
}

// --- 1文字を表すクラス ---
class MatrixSymbol {
    constructor(isHead) {
        this.isHead = isHead;
        this.value = '';
        this.switchInterval = round(random(5, 40)); // 文字が変わる頻度
        this.isHighlight = false;
        this.setRandomValue();
    }
    
    setRandomValue() {
        this.value = textPool.charAt(floor(random(0, textPool.length)));
        this.isHighlight = highlightChars.includes(this.value);
    }
    
    updateValue() {
        if (frameCount % this.switchInterval == 0) {
            this.setRandomValue();
        }
    }

    render(x, y, alphaRatio) {
        let a = alphaRatio * 255;
        
        if (this.isHead) {
            // 先頭は発光しているような青白色
            fill(200, 255, 255, a);
        } else if (this.isHighlight) {
            // ピンク色のハイライト
            fill(red(highlightColor), green(highlightColor), blue(highlightColor), a);
        } else {
            // 基本の青い文字
            fill(red(baseColor), green(baseColor), blue(baseColor), a);
        }
        
        text(this.value, x, y);
    }
}

// ブラウザのサイズが変更されたら、キャンバスを適応させて雨を再生成する
function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    background(0);
    initStreams();
}
