/**
 * 404 - Lost in the Internet Void
 * A gamified 404 experience
 */

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.score = 0;
        this.targetScore = 5;
        this.gameState = 'intro'; // intro, playing, won
        this.particles = [];
        this.fragments = [];
        this.obstacles = [];
        this.brokenLinks = [];
        this.timer = 0;
        this.glitchIntensity = 0;
        this.lastTime = 0;
        this.parallaxX = 0;
        this.parallaxY = 0;

        // Player properties
        this.player = {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
            targetX: window.innerWidth / 2,
            targetY: window.innerHeight / 2,
            radius: 20,
            rotation: 0,
            color: '#00f2ff',
            glitchTick: 0
        };

        // Inputs
        this.keys = {};
        this.mousePos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

        // Audio
        this.audioCtx = null;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Event Listeners
        window.addEventListener('keydown', (e) => this.keys[e.key] = true);
        window.addEventListener('keyup', (e) => this.keys[e.key] = false);
        window.addEventListener('mousemove', (e) => {
            if (this.gameState === 'playing') {
                this.player.targetX = e.clientX;
                this.player.targetY = e.clientY;
            }
            this.mousePos.x = e.clientX;
            this.mousePos.y = e.clientY;
        });
        window.addEventListener('touchstart', (e) => {
            if (this.gameState === 'playing') {
                this.player.targetX = e.touches[0].clientX;
                this.player.targetY = e.touches[0].clientY;
            }
            this.mousePos.x = e.touches[0].clientX;
            this.mousePos.y = e.touches[0].clientY;
        });

        const startBtn = document.getElementById('start-btn');
        const homeBtn = document.getElementById('home-btn');

        startBtn.addEventListener('click', () => this.startGame());
        homeBtn.addEventListener('click', () => this.goHome());

        // Hover sounds
        [startBtn, homeBtn].forEach(btn => {
            btn.addEventListener('mouseenter', () => this.playHoverSound());
        });

        // Initial background elements
        this.createBackgroundElements();

        // Start animation loop
        requestAnimationFrame((t) => this.loop(t));
    }

    playHoverSound() {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, this.audioCtx.currentTime);
        gain.gain.setValueAtTime(0.05, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.1);
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    startGame() {
        this.initAudio();
        this.gameState = 'playing';
        document.getElementById('intro-overlay').classList.add('hidden');
        this.score = 0;
        this.updateHUD();
        this.playStartSound();
        this.startAmbientHum();
    }

    startAmbientHum() {
        if (!this.audioCtx) return;
        this.humOsc = this.audioCtx.createOscillator();
        this.humGain = this.audioCtx.createGain();
        this.humOsc.type = 'sawtooth';
        this.humOsc.frequency.setValueAtTime(40, this.audioCtx.currentTime);

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(100, this.audioCtx.currentTime);

        this.humGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
        this.humGain.gain.linearRampToValueAtTime(0.02, this.audioCtx.currentTime + 2);

        this.humOsc.connect(filter);
        filter.connect(this.humGain);
        this.humGain.connect(this.audioCtx.destination);
        this.humOsc.start();
    }

    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playStartSound() {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, this.audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.1);
    }

    playCollectSound() {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, this.audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.1);
    }

    createBackgroundElements() {
        this.bgFragments = [];
        for (let i = 0; i < 20; i++) {
            this.bgFragments.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 50 + 20,
                speed: Math.random() * 0.5 + 0.1,
                opacity: Math.random() * 0.3,
                text: Math.random() > 0.5 ? '404' : 'ERROR'
            });
        }
    }

    spawnFragment() {
        if (this.fragments.length < 2 && this.score < this.targetScore) {
            this.fragments.push({
                x: Math.random() * (this.canvas.width - 100) + 50,
                y: Math.random() * (this.canvas.height - 100) + 50,
                size: 30,
                rotation: 0,
                pulse: 0
            });
        }
    }

    spawnObstacle() {
        if (this.obstacles.length < 5 && Math.random() < 0.02) {
            this.obstacles.push({
                x: this.canvas.width + 100,
                y: Math.random() * this.canvas.height,
                width: Math.random() * 40 + 20,
                height: Math.random() * 40 + 20,
                speed: Math.random() * 3 + 2,
                glitchOffset: 0
            });
        }
    }

    spawnBrokenLink() {
        if (this.brokenLinks.length < 3 && Math.random() < 0.01) {
            const urls = ['http://lost.void', '404/not_found', 'error.log', 'undefined/null'];
            this.brokenLinks.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                text: urls[Math.floor(Math.random() * urls.length)],
                opacity: 0,
                targetOpacity: 0.6,
                life: 1
            });
        }
    }

    update(deltaTime) {
        if (this.gameState === 'intro') {
            this.parallaxX += (this.mousePos.x - window.innerWidth / 2 - this.parallaxX) * 0.05;
            this.parallaxY += (this.mousePos.y - window.innerHeight / 2 - this.parallaxY) * 0.05;
            return;
        }

        if (this.gameState === 'playing') {
            // Keyboard Movement
            const speed = 8;
            if (this.keys['ArrowUp'] || this.keys['w']) this.player.targetY -= speed;
            if (this.keys['ArrowDown'] || this.keys['s']) this.player.targetY += speed;
            if (this.keys['ArrowLeft'] || this.keys['a']) this.player.targetX -= speed;
            if (this.keys['ArrowRight'] || this.keys['d']) this.player.targetX += speed;

            // Constrain target to screen
            this.player.targetX = Math.max(0, Math.min(this.canvas.width, this.player.targetX));
            this.player.targetY = Math.max(0, Math.min(this.canvas.height, this.player.targetY));

            // Player follow target
            const dx = this.player.targetX - this.player.x;
            const dy = this.player.targetY - this.player.y;
            this.player.x += dx * 0.1;
            this.player.y += dy * 0.1;

            // Sync parallax
            this.parallaxX = (this.player.x - window.innerWidth / 2) * 0.1;
            this.parallaxY = (this.player.y - window.innerHeight / 2) * 0.1;

            // Spawn
            this.spawnFragment();
            this.spawnObstacle();
            this.spawnBrokenLink();

            // Random background glitch
            if (Math.random() < 0.005) this.glitchIntensity = 10;
            if (this.glitchIntensity > 0) this.glitchIntensity *= 0.9;

            // Update Broken Links
            this.brokenLinks.forEach((link, index) => {
                link.opacity += (link.targetOpacity - link.opacity) * 0.05;

                const dist = Math.hypot(link.x - this.player.x, link.y - this.player.y);
                if (dist < 100) {
                    this.createExplosion(link.x, link.y, '#ffffff', 5);
                    this.brokenLinks.splice(index, 1);
                    this.playHoverSound();
                }
            });
            this.fragments.forEach((f, index) => {
                f.rotation += 0.02;
                f.pulse += 0.05;

                // Collision
                const dist = Math.hypot(f.x - this.player.x, f.y - this.player.y);
                if (dist < this.player.radius + f.size / 2) {
                    this.collectFragment(index);
                }
            });

            // Update Obstacles
            this.obstacles.forEach((o, index) => {
                o.x -= o.speed;
                o.glitchOffset = Math.sin(Date.now() * 0.1) * 5;

                // Collision
                if (this.player.x + this.player.radius > o.x &&
                    this.player.x - this.player.radius < o.x + o.width &&
                    this.player.y + this.player.radius > o.y &&
                    this.player.y - this.player.radius < o.y + o.height) {
                    this.hitObstacle();
                }

                if (o.x < -100) this.obstacles.splice(index, 1);
            });

            // Update Particles
            this.particles.forEach((p, index) => {
                p.x += p.vx;
                p.y += p.vy;
                p.life -= 0.02;
                if (p.life <= 0) this.particles.splice(index, 1);
            });

            // Check Win
            if (this.score >= this.targetScore) {
                this.winGame();
            }
        }
    }

    collectFragment(index) {
        const f = this.fragments[index];
        this.createExplosion(f.x, f.y, '#00f2ff');
        this.fragments.splice(index, 1);
        this.score++;
        this.updateHUD();
        this.playCollectSound();
    }

    hitObstacle() {
        this.createExplosion(this.player.x, this.player.y, '#ff00ff');
        // Subtract score or just pulse red
        this.player.glitchTick = 20;
    }

    createExplosion(x, y, color, count = 15) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1,
                color: color,
                size: Math.random() * 3 + 1
            });
        }
    }

    updateHUD() {
        document.getElementById('score').innerText = this.score;
    }

    winGame() {
        this.gameState = 'won';
        document.getElementById('win-overlay').classList.remove('hidden');
        this.playWinSound();
        if (this.humGain) {
            this.humGain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 1);
            setTimeout(() => this.humOsc.stop(), 1000);
        }
    }

    playWinSound() {
        if (!this.audioCtx) return;
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime + i * 0.1);
            gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + i * 0.1 + 0.3);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(this.audioCtx.currentTime + i * 0.1);
            osc.stop(this.audioCtx.currentTime + i * 0.1 + 0.3);
        });
    }

    goHome() {
        document.getElementById('curtain').classList.add('active');
        setTimeout(() => {
            window.location.href = 'https://www.google.com';
        }, 1000);
    }

    draw() {
        // Clear with occasional glitch offset
        let gx = 0, gy = 0;
        if (this.glitchIntensity > 1) {
            gx = (Math.random() - 0.5) * this.glitchIntensity;
            gy = (Math.random() - 0.5) * this.glitchIntensity;
        }

        this.ctx.fillStyle = '#050505';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();
        this.ctx.translate(gx, gy);

        this.drawGrid();
        this.drawBackgroundElements();

        if (this.gameState === 'playing' || this.gameState === 'won') {
            this.drawBrokenLinks();
            this.drawParticles();
            this.drawFragments();
            this.drawObstacles();
            this.drawPlayer();
        }

        if (this.gameState === 'intro') {
            this.drawIntroSpecial();
        }

        this.ctx.restore();
    }

    drawBrokenLinks() {
        this.brokenLinks.forEach(link => {
            this.ctx.save();
            this.ctx.globalAlpha = link.opacity;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '12px Outfit';
            this.ctx.fillText(link.text, link.x, link.y);
            this.ctx.restore();
        });
        this.ctx.globalAlpha = 1;
    }

    drawGrid() {
        const size = 50;
        const offsetX = -this.parallaxX % size;
        const offsetY = -this.parallaxY % size;

        this.ctx.strokeStyle = 'rgba(0, 242, 255, 0.05)';
        this.ctx.lineWidth = 1;

        for (let x = offsetX; x < this.canvas.width; x += size) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = offsetY; y < this.canvas.height; y += size) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawBackgroundElements() {
        this.bgFragments.forEach(f => {
            f.y -= f.speed;
            if (f.y < -50) f.y = this.canvas.height + 50;

            this.ctx.save();
            this.ctx.translate(f.x - this.parallaxX * 0.5, f.y - this.parallaxY * 0.5);
            this.ctx.font = `${f.size}px Outfit`;
            this.ctx.fillStyle = `rgba(0, 242, 255, ${f.opacity})`;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(f.text, 0, 0);
            this.ctx.restore();
        });
    }

    drawPlayer() {
        this.ctx.save();
        this.ctx.translate(this.player.x, this.player.y);

        // Tilt based on movement
        const dx = this.player.targetX - this.player.x;
        this.ctx.rotate(dx * 0.01);

        // Glitch effect
        if (this.player.glitchTick > 0) {
            this.ctx.translate((Math.random() - 0.5) * 15, 0);
            this.player.glitchTick--;
            this.ctx.filter = 'hue-rotate(90deg)';
        }

        // Glow
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = this.player.color;

        // Player Body - Pixel Explorer Style
        this.ctx.fillStyle = this.player.color;

        // Head / Helmet
        this.ctx.beginPath();
        this.ctx.roundRect(-15, -25, 30, 22, 5);
        this.ctx.fill();

        // Visor
        this.ctx.fillStyle = '#050505';
        this.ctx.fillRect(-10, -18, 20, 8);
        this.ctx.fillStyle = 'rgba(0, 242, 255, 0.5)';
        this.ctx.fillRect(2, -16, 4, 4); // Visor reflection

        // Antenna
        this.ctx.strokeStyle = this.player.color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -25);
        this.ctx.lineTo(0, -35);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.arc(0, -37, 3, 0, Math.PI * 2);
        this.ctx.fill();

        // Backpack / Jetpack
        this.ctx.fillStyle = 'rgba(0, 242, 255, 0.3)';
        this.ctx.fillRect(-18, -10, 6, 25);
        this.ctx.fillRect(12, -10, 6, 25);

        // Body
        this.ctx.fillStyle = this.player.color;
        this.ctx.beginPath();
        this.ctx.roundRect(-12, -3, 24, 25, 4);
        this.ctx.fill();

        // Detail on body
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.fillRect(-5, 5, 10, 2);
        this.ctx.fillRect(-5, 10, 10, 2);

        this.ctx.restore();
    }

    drawFragments() {
        this.fragments.forEach(f => {
            this.ctx.save();
            this.ctx.translate(f.x, f.y);
            this.ctx.rotate(f.rotation);

            const scale = 1 + Math.sin(f.pulse) * 0.1;
            this.ctx.scale(scale, scale);

            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = '#00f2ff';
            this.ctx.fillStyle = '#00f2ff';
            this.ctx.font = 'bold 20px Press Start 2P';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('404', 0, 7);

            this.ctx.restore();
        });
    }

    drawObstacles() {
        this.obstacles.forEach(o => {
            this.ctx.save();
            this.ctx.translate(o.x, o.y);

            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#ff00ff';
            this.ctx.fillStyle = '#ff00ff';

            // Glitching rectangle
            this.ctx.fillRect(o.glitchOffset, 0, o.width, o.height);
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.fillRect(-o.glitchOffset, o.height / 2, o.width, 2);

            this.ctx.restore();
        });
    }

    drawParticles() {
        this.particles.forEach(p => {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1;
    }

    drawIntroSpecial() {
        // Just draw some cool floating stuff around the center
    }

    loop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }
}

// Start game instance
window.onload = () => {
    new Game();
};
