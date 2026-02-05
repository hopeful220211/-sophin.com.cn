// DOM 元素
const audio = document.getElementById('audio');
const playBtn = document.getElementById('play-btn');
const btnText = document.getElementById('btn-text');
const iconPlay = document.querySelector('.icon-play');
const iconPause = document.querySelector('.icon-pause');
const progressContainer = document.getElementById('progress-container');
const progressBar = document.getElementById('progress-bar');
const progressKnob = document.getElementById('progress-knob');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const volumeSlider = document.getElementById('volume-slider');

// 音频上下文和分析器
let audioContext;
let analyser;
let source;
let dataArray;
let isInitialized = false;

// Apple 红色
const APPLE_RED = '#FA2D48';
const APPLE_RED_RGB = { r: 250, g: 45, b: 72 };

// 初始化音频分析器
function initAudioContext() {
    if (isInitialized) return;

    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    source = audioContext.createMediaElementSource(audio);

    source.connect(analyser);
    analyser.connect(audioContext.destination);

    analyser.fftSize = 128;
    const bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);

    isInitialized = true;
}

// 设置 Canvas 尺寸
function setCanvasSize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
}

// 绘制波形可视化 - Apple 风格
function draw() {
    const width = canvas.width / window.devicePixelRatio;
    const height = canvas.height / window.devicePixelRatio;

    ctx.clearRect(0, 0, width, height);

    if (!isInitialized || !document.body.classList.contains('playing')) {
        // 绘制静态波形
        drawStaticWave(width, height);
        requestAnimationFrame(draw);
        return;
    }

    analyser.getByteFrequencyData(dataArray);

    const barCount = 48;
    const totalBarWidth = width * 0.85;
    const barWidth = totalBarWidth / barCount;
    const barGap = 3;
    const startX = (width - totalBarWidth) / 2;

    for (let i = 0; i < barCount; i++) {
        const dataIndex = Math.floor(i * dataArray.length / barCount);
        const value = dataArray[dataIndex];
        const normalizedValue = value / 255;

        // 最小高度和最大高度
        const minHeight = 4;
        const maxHeight = height * 0.8;
        const barHeight = minHeight + normalizedValue * (maxHeight - minHeight);

        const x = startX + i * barWidth;
        const y = (height - barHeight) / 2;

        // 渐变效果 - 根据音量调整透明度
        const alpha = 0.4 + normalizedValue * 0.6;
        ctx.fillStyle = `rgba(${APPLE_RED_RGB.r}, ${APPLE_RED_RGB.g}, ${APPLE_RED_RGB.b}, ${alpha})`;

        // 圆角矩形
        const radius = Math.min((barWidth - barGap) / 2, 3);
        roundRect(ctx, x, y, barWidth - barGap, barHeight, radius);
    }

    requestAnimationFrame(draw);
}

// 绘制静态波形
function drawStaticWave(width, height) {
    const barCount = 48;
    const totalBarWidth = width * 0.85;
    const barWidth = totalBarWidth / barCount;
    const barGap = 3;
    const startX = (width - totalBarWidth) / 2;

    for (let i = 0; i < barCount; i++) {
        const barHeight = 4;
        const x = startX + i * barWidth;
        const y = (height - barHeight) / 2;

        ctx.fillStyle = 'rgba(134, 134, 139, 0.3)';
        const radius = Math.min((barWidth - barGap) / 2, 2);
        roundRect(ctx, x, y, barWidth - barGap, barHeight, radius);
    }
}

// 绘制圆角矩形
function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

// 格式化时间
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// 更新进度条
function updateProgress() {
    const percent = (audio.currentTime / audio.duration) * 100;
    progressBar.style.width = `${percent}%`;
    progressKnob.style.left = `${percent}%`;
    currentTimeEl.textContent = formatTime(audio.currentTime);
}

// 设置进度
function setProgress(e) {
    const rect = progressContainer.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const duration = audio.duration;
    if (duration) {
        audio.currentTime = (clickX / width) * duration;
    }
}

// 播放/暂停切换
function togglePlay() {
    if (!isInitialized) {
        initAudioContext();
    }

    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }

    if (audio.paused) {
        audio.play();
        document.body.classList.add('playing');
        iconPlay.style.display = 'none';
        iconPause.style.display = 'block';
        btnText.textContent = '暂停';
    } else {
        audio.pause();
        document.body.classList.remove('playing');
        iconPlay.style.display = 'block';
        iconPause.style.display = 'none';
        btnText.textContent = '播放';
    }
}

// 音频加载完成
function onLoadedMetadata() {
    durationEl.textContent = formatTime(audio.duration);
}

// 音频播放结束
function onEnded() {
    document.body.classList.remove('playing');
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
    btnText.textContent = '播放';
    progressBar.style.width = '0%';
    progressKnob.style.left = '0%';
    audio.currentTime = 0;
}

// 音量控制
function setVolume(e) {
    audio.volume = e.target.value / 100;
}

// 进度条拖拽
let isDragging = false;

progressContainer.addEventListener('mousedown', (e) => {
    isDragging = true;
    setProgress(e);
});

document.addEventListener('mousemove', (e) => {
    if (isDragging) {
        setProgress(e);
    }
});

document.addEventListener('mouseup', () => {
    isDragging = false;
});

// 事件监听
playBtn.addEventListener('click', togglePlay);
audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('loadedmetadata', onLoadedMetadata);
audio.addEventListener('ended', onEnded);
progressContainer.addEventListener('click', setProgress);
volumeSlider.addEventListener('input', setVolume);
window.addEventListener('resize', setCanvasSize);

// 键盘控制
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
    }
});

// 初始化
setCanvasSize();
audio.volume = 0.8;
draw();

// 错误处理
audio.addEventListener('error', () => {
    btnText.textContent = '添加音乐';
});
