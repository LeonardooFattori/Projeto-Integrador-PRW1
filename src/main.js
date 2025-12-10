import {Player} from '../src/player.js';
import {InputHandler} from '../src/input.js';
import {Background} from '../src/background.js';
import {FlyingEnemy,ClimbingEnemy,GroundEnemy} from '../src/enemies.js';
import {UI} from '../src/UI.js';

window.addEventListener('load', () => {
    const canvas = document.getElementById('canvas1');
    const ctx = canvas.getContext('2d');
    canvas.width = 900;
    canvas.height = 500;

    class Game {
        constructor(width, height) {
            this.width = width;
            this.height = height;
            this.groundMargin = 80;
            this.speed = 0;
            
            this.difficulty = 'medium'; 
            this.difficultySettings = {
                easy: {
                    maxSpeed: 3,
                    enemyInterval: 1500,
                    lives: 7
                },
                medium: {
                    maxSpeed: 4,
                    enemyInterval: 1000,
                    lives: 5
                },
                hard: {
                    maxSpeed: 6,
                    enemyInterval: 600,
                    lives: 3
                }
            };
            this.applyDifficulty(this.difficulty);

            this.background = new Background(this);
            this.player = new Player(this);
            this.input = new InputHandler(this);
            this.UI = new UI(this);

            this.enemies = [];
            this.particles = [];
            this.collisions = [];

            this.enemyTimer = 0;

            this.maxParticles = 200;
            this.debug = false;
            this.score = 0;
            this.fontColor = 'black';
            this.time = 0;
            this.winningScore = 25;
            this.gameOver = false;

            this.player.currentState = this.player.states[0];
            this.player.currentState.enter();

            this.audio = {
                boom: document.getElementById('boom_sfx'),
                started: false,
                start() {
                    if (this.started || !this.boom) return;
                    this.started = true;
                    this.boom.play().then(() => {
                        this.boom.pause();
                        this.boom.currentTime = 0;
                    }).catch(() => {});
                },
                playBoom() {
                    if (!this.boom) return;
                    const sfx = this.boom.cloneNode();
                    sfx.volume = 0.9;
                    sfx.play().catch(() => {});
                }
            };
        }

        applyDifficulty(level) {
            const settings = this.difficultySettings[level];
            if (settings) {
                this.difficulty = level;
                this.maxSpeed = settings.maxSpeed;
                this.enemyInterval = settings.enemyInterval;
                this.lives = settings.lives;
            }
        }

        update(deltaTime) {
            this.time += deltaTime;
            if (this.time > this.maxTime) this.gameOver = true;

            this.background.update();
            this.player.update(this.input.keys, deltaTime);

            if (this.enemyTimer > this.enemyInterval) {
                this.addEnemy();
                this.enemyTimer = 0;
            } else {
                this.enemyTimer += deltaTime;
            }

            this.enemies.forEach(e => e.update(deltaTime));
            this.particles.forEach(p => p.update(deltaTime));
            this.collisions.forEach(c => c.update(deltaTime));

            if (this.particles.length > this.maxParticles) {
                this.particles.length = this.maxParticles;
            }

            this.enemies = this.enemies.filter(e => !e.markedForDeletion);
            this.particles = this.particles.filter(p => !p.markedForDeletion);
            this.collisions = this.collisions.filter(c => !c.markedForDeletion);
        }

        draw(context) {
            this.background.draw(context);
            this.player.draw(context);
            this.enemies.forEach(e => e.draw(context));
            this.particles.forEach(p => p.draw(context));
            this.collisions.forEach(c => c.draw(context));
            this.UI.draw(context);
        }

        addEnemy() {
            if (this.speed > 0 && Math.random() < 0.5) this.enemies.push(new GroundEnemy(this));
            else if (this.speed > 0) this.enemies.push(new ClimbingEnemy(this));
            this.enemies.push(new FlyingEnemy(this));
        }
    }

    const game = new Game(canvas.width, canvas.height);
    let lastTime = 0;

    const menuContainer = document.getElementById('pre-game-menu');
    const startGameBtn = document.getElementById('start-game-btn');
    const difficultyButtons = document.querySelectorAll('.difficulty-option');
    
    const skinNames = ['default', 'red', 'green', 'blue'];
    let currentSkinIndex = 0;
    const currentSkinNameDisplay = document.getElementById('current-skin-name');
    const prevSkinBtn = document.getElementById('prev-skin-btn');
    const nextSkinBtn = document.getElementById('next-skin-btn');

    function updateSkinDisplay(index) {
        const skin = skinNames[index];
        game.player.setSkin(skin);
        currentSkinNameDisplay.textContent = skin.charAt(0).toUpperCase() + skin.slice(1);
    }

    prevSkinBtn.addEventListener('click', () => {
        currentSkinIndex = (currentSkinIndex - 1 + skinNames.length) % skinNames.length;
        updateSkinDisplay(currentSkinIndex);
    });

    nextSkinBtn.addEventListener('click', () => {
        currentSkinIndex = (currentSkinIndex + 1) % skinNames.length;
        updateSkinDisplay(currentSkinIndex);
    });

    let selectedDifficulty = 'medium'; 

    difficultyButtons.forEach(button => {
        button.addEventListener('click', () => {
            difficultyButtons.forEach(btn => btn.classList.remove('selected'));
            button.classList.add('selected');
            selectedDifficulty = button.dataset.difficulty;
        });
    });

    function animate(timeStamp) {
        const deltaTime = timeStamp - lastTime;
        lastTime = timeStamp;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        game.update(deltaTime);
        game.draw(ctx);
        if (!game.gameOver) requestAnimationFrame(animate);
    }
    
    startGameBtn.addEventListener('click', () => {
        game.applyDifficulty(selectedDifficulty); 
        if (menuContainer) {
            menuContainer.style.display = 'none';
        }
        canvas.classList.add('game-active');
        animate(0); 
    });

    updateSkinDisplay(currentSkinIndex);
});