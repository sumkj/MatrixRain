// ============================================
// Matrix Dontyo (p5.js Cinematic Sequence v3)
// 夏目漱石『草枕』テキストソース
// ============================================

// --- 定数（状態・時間） ---
const STATE_RAIN = 0; // 通常の雨（上から降り注ぐ）
const STATE_LOCK = 1; // 画面を埋め尽くして揃える（雨が揃うまで待つ）
const STATE_WAIT = 2; // 揃ったまま待機
const STATE_FALL = 3; // ランダムに落ちていく
const STATE_MESSAGE = 4; // メッセージ表示
const STATE_FADE = 5; // 暗転フェードアウト
const STATE_RESTART = 6; // ループ

let currentState = STATE_RAIN;
let stateStartTime = 0;

// 【演出のタイミング（ミリ秒）】
const DURATION_RAIN = 15000; // 雨の降る時間（15秒）
const DURATION_WAIT = 2000;  // 揃ってから静止する時間（2秒）
const DURATION_FALL = 3500;  // すべての列が落ちきるまでの猶予（約3.5秒）
const DURATION_MESSAGE = 6000;  // メッセージが表示される時間（6秒）
const DURATION_FADE = 4000;  // フェードアウトにかかる時間（4秒）

let streams = [];
let symbolSize = 16;
let textPool = "";
let highlightChars = "詩生画出来時";
let messageStr = "詩が生れて、画が出来る時。";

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

// ブラウザのサイズが変更されたら、キャンバスを適応させる
function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

// すべての列（ストリーム）を初期化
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

// メインループ（毎フレーム実行）
function draw() {
    background(0); // 毎フレーム黒でリセット

    let currentTime = millis() - stateStartTime;

    // --- STATE_RAIN: デジタルレイン状態 ---
    if (currentState === STATE_RAIN) {
        for (let stream of streams) {
            stream.render();
        }

        // 雨の時間が経過したら、LOCK状態（敷き詰め開始）へ
        if (currentTime > DURATION_RAIN) {
            currentState = STATE_LOCK;
            for (let stream of streams) {
                stream.isLocked = false;
            }
            stateStartTime = millis(); // ロック開始時間を一応記録
        }
    }

    // --- STATE_LOCK: 全ての列が下部でストップして壁になる ---
    else if (currentState === STATE_LOCK) {
        let allLocked = true;
        for (let stream of streams) {
            stream.render();
            if (!stream.isLocked) {
                allLocked = false;
            }
        }

        // 全部の列が下まで到達し「壁」になったら次へ
        if (allLocked) {
            currentState = STATE_WAIT;
            stateStartTime = millis();
        }
    }

    // --- STATE_WAIT: 揃った文字の壁で待機 ---
    else if (currentState === STATE_WAIT) {
        for (let stream of streams) {
            stream.render();
        }

        // 2秒経ったら、落下状態へ
        if (currentTime > DURATION_WAIT) {
            currentState = STATE_FALL;
            stateStartTime = millis();

            // 落下パラメーターを個別にセット
            for (let stream of streams) {
                stream.fallDelay = random(0, 2000); // 0秒〜2秒の間でランダムに落ち始める
                stream.fallSpeed = random(12, 30);  // 落下スピード（速め）
            }
        }
    }

    // --- STATE_FALL: ランダムにドサッと落ちていく ---
    else if (currentState === STATE_FALL) {
        for (let stream of streams) {
            stream.render();
        }

        if (currentTime > DURATION_FALL) {
            currentState = STATE_MESSAGE;
            stateStartTime = millis();
            initStreams(); // メッセージの背景用に雨を再生成する
        }
    }

    // --- STATE_MESSAGE: 背景黒、メッセージだけが浮かび上がる ---
    else if (currentState === STATE_MESSAGE) {
        // 背景でゆっくり雨を降らせる
        for (let stream of streams) {
            stream.render();
        }

        // メッセージのフェードイン処理
        let alpha = map(currentTime, 0, 2000, 0, 255);
        alpha = constrain(alpha, 0, 255);

        // メッセージを画面中央に描画
        drawMessageCenter(alpha);

        // 指定時間表示したら次へ
        if (currentTime > DURATION_MESSAGE) {
            currentState = STATE_FADE;
            stateStartTime = millis();
        }
    }

    // --- STATE_FADE: 全体が暗転 ---
    else if (currentState === STATE_FADE) {
        // 背景でゆっくり雨を降らせる
        for (let stream of streams) {
            stream.render();
        }

        // メッセージ自体はMAX不透明度で描き、全体の上から黒幕をかぶせる
        drawMessageCenter(255);
        
        // 画面全体が暗くなっていく
        let blackoutAlpha = map(currentTime, 0, DURATION_FADE, 0, 255);
        blackoutAlpha = constrain(blackoutAlpha, 0, 255);
        
        push();
        fill(0, blackoutAlpha);
        rectMode(CORNER);
        rect(0, 0, width, height);
        pop();

        // 暗転しきったら、最初からやりなおし
        if (currentTime > DURATION_FADE) {
            currentState = STATE_RESTART;
            stateStartTime = millis();
        }
    }

    // --- STATE_RESTART: 全てリセットして雨の最初に戻る ---
    else if (currentState === STATE_RESTART) {
        initStreams(); // 列を全リセット
        currentState = STATE_RAIN;
        stateStartTime = millis();
    }
}

// メッセージを画面中央に描画する関数
function drawMessageCenter(alpha) {
    let msgSize = min(width * 0.04, 48); // 画面サイズに合わせてメッセージスケールを変える
    textSize(msgSize);

    // 背景を暗くして読みやすくする
    push();
    fill(0, alpha * 0.7);
    rectMode(CENTER);
    rect(width / 2, height / 2, width, msgSize * 2);
    pop();

    // 文字の描画
    textAlign(CENTER, CENTER);
    fill(red(highlightColor), green(highlightColor), blue(highlightColor), alpha);

    // グロー効果（文字発光）
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = highlightColor.toString();

    text(messageStr, width / 2, height / 2);

    // 設定をリセット
    drawingContext.shadowBlur = 0;
    textSize(symbolSize);
    textAlign(LEFT, TOP);
}

// ===================================
// クラス定義：列（Stream）と文字（MatrixSymbol）
// ===================================

// --- 1列の雨（ストリーム）を管理するクラス ---
class Stream {
    constructor(x) {
        this.x = x;
        this.isLocked = false;
        this.fallDelay = 0;
        this.fallSpeed = 0;
        this.reset();
    }

    reset() {
        this.symbols = [];
        this.totalSymbols = round(random(10, 40));  // 尾の長さ
        this.speed = random(2, 6);                  // 落ちるスピード
        this.headY = random(-2000, 0);              // 初期位置（画面外のランダムな高さ）
        this.isLocked = false;

        let hasHead = (random(1) > 0.5);            // 50%の確率で先頭が明るい文字になる

        for (let i = 0; i < this.totalSymbols; i++) {
            let isHead = (i === 0 && hasHead);
            this.symbols.push(new MatrixSymbol(isHead));
        }
    }

    render() {
        // 描画ロジック
        let baseAlphaRatio = 0;

        // LOCK状態やWAIT状態で壁になったときは、先頭などを特別視せず均一に近い壁にする
        let isSolidWall = (currentState === STATE_LOCK && this.isLocked) || currentState === STATE_WAIT || currentState === STATE_FALL;

        for (let i = 0; i < this.symbols.length; i++) {
            let sym = this.symbols[i];
            let symY = this.headY - (i * symbolSize);

            // 画面内にあるときだけ描画して軽くする
            if (symY > -symbolSize && symY <= height + symbolSize) {
                let alphaRatio;
                if (isSolidWall) {
                    // 壁の場合は毎フレーム光らせないため、場所(i)に依存した固定の濃淡を付ける
                    let pseudoRandom = ((i * 137) % 40) / 100.0; // 0.0 ~ 0.39 の疑似乱数
                    alphaRatio = 0.6 + pseudoRandom;            // 全体で0.6~1.0程度の明るさ
                } else {
                    // 通常時：しっぽに行くほど徐々に透明になる
                    alphaRatio = 1.0 - (i / this.totalSymbols);
                }
                sym.render(this.x, symY, alphaRatio);
            }

            // --- 変更点(v3): 移動が止まっている（壁としてロックされている）時はチカチカ変化させない ---
            if (!isSolidWall) {
                sym.updateValue();
            }
        }

        // 動的な位置の更新（STATEによってふるまいが変わる）
        let currentTime = millis() - stateStartTime;

        if (currentState === STATE_RAIN || currentState === STATE_MESSAGE || currentState === STATE_FADE) {
            let actualSpeed = this.speed;

            // メッセージやフェードアウトの時はスピードを半分にする
            if (currentState === STATE_MESSAGE || currentState === STATE_FADE) {
                actualSpeed *= 0.5;
            }

            this.headY += actualSpeed;

            // しっぽまで全て画面を通り過ぎたらリセット
            if (this.headY - (this.totalSymbols * symbolSize) > height) {
                this.reset();
            }

        } else if (currentState === STATE_LOCK) {
            if (!this.isLocked) {
                this.headY += this.speed;
                // 下のフチに到達したらロックして長さを固定する
                if (this.headY >= height + symbolSize) {
                    this.headY = height + symbolSize;
                    this.isLocked = true;
                    // 列を上までびっしり埋めるために要素を追加
                    let neededSymbols = ceil((height + symbolSize * 2) / symbolSize);
                    while (this.totalSymbols < neededSymbols) {
                        this.symbols.push(new MatrixSymbol(false));
                        this.totalSymbols++;
                    }
                }
            }
        } else if (currentState === STATE_FALL) {
            // タイマーがfallDelayを超えたら急速落下する
            if (currentTime > this.fallDelay) {
                this.headY += this.fallSpeed;
            }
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

        // 発光エフェクトの影
        if (this.isHead || this.isHighlight) {
            drawingContext.shadowBlur = 10;
            drawingContext.shadowColor = this.isHighlight ? highlightColor.toString() : '#FFF';
        } else {
            drawingContext.shadowBlur = 0;
        }

        if (this.isHead && currentState === STATE_RAIN) {
            // 雨の時の先頭は発光しているような青白色
            fill(200, 255, 255, a);
        } else if (this.isHighlight) {
            // ピンク色のハイライト
            fill(red(highlightColor), green(highlightColor), blue(highlightColor), a);
        } else {
            // 基本の青い文字
            fill(red(baseColor), green(baseColor), blue(baseColor), a);
        }

        text(this.value, x, y);
        drawingContext.shadowBlur = 0; // 他に影響しないようにリセット
    }
}
