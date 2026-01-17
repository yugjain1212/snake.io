import { Snake } from './Snake';
import { Food } from './Food';
import { GAME_CONFIG } from './config';
import { getDistance, randomRange } from '../utils/math';
import { LeaderboardEntry } from '../types';

export class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  
  width: number = 0;
  height: number = 0;
  
  player: Snake;
  bots: Snake[] = [];
  foods: Food[] = [];
  
  cameraX: number = 0;
  cameraY: number = 0;
  
  isRunning: boolean = false;
  lastTime: number = 0;
  
  mousePos: { x: number, y: number } = { x: 0, y: 0 };
  
  // Callbacks for React
  onScoreUpdate?: (score: number) => void;
  onLeaderboardUpdate?: (leaderboard: LeaderboardEntry[]) => void;
  onGameOver?: (score: number) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false }); // Optimize for no transparency
    if (!context) throw new Error('Could not get canvas context');
    this.ctx = context;
    
    // Setup resize listener
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    // Init World
    this.init();
  }

  init() {
    this.player = new Snake('player', 'You', GAME_CONFIG.WORLD_WIDTH / 2, GAME_CONFIG.WORLD_HEIGHT / 2, true);
    this.bots = [];
    this.foods = [];

    // Create Bots
    for (let i = 0; i < GAME_CONFIG.BOT_COUNT; i++) {
      this.spawnBot();
    }

    // Create Food
    for (let i = 0; i < GAME_CONFIG.FOOD_COUNT; i++) {
      this.foods.push(new Food());
    }

    this.isRunning = true;
    requestAnimationFrame(this.loop.bind(this));
  }
  
  spawnBot() {
      const x = randomRange(0, GAME_CONFIG.WORLD_WIDTH);
      const y = randomRange(0, GAME_CONFIG.WORLD_HEIGHT);
      const names = ['Viper', 'Python', 'Anaconda', 'Cobra', 'Mamba', 'Sidewinder', 'Boa', 'Noodle', 'Snek', 'Worm'];
      const name = names[Math.floor(Math.random() * names.length)];
      this.bots.push(new Snake(`bot_${Date.now()}_${Math.random()}`, name, x, y));
  }

  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  handleInput(mouseX: number, mouseY: number) {
    // Mouse coordinates are screen relative. Convert to world relative?
    // Actually snake target angle relies on screen center for the player.
    this.mousePos = { x: mouseX, y: mouseY };
  }

  handleBoost(boosting: boolean) {
    if (this.player && !this.player.isDead) {
      this.player.setBoosting(boosting);
    }
  }

  loop(timestamp: number) {
    if (!this.isRunning) return;
    
    // Calculate delta if needed, but for now fixed step is fine or just per frame
    // using timestamp for visual effects
    this.update();
    this.draw(timestamp);
    
    requestAnimationFrame(this.loop.bind(this));
  }

  update() {
    if (this.player.isDead) return;

    // 1. Update Player Target
    // The player steers towards the mouse relative to the center of the screen
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    // We add camera pos to convert screen mouse to world target, 
    // BUT snake logic takes a target point. 
    // Easiest: player target is simply current world pos + mouse offset vector
    const targetX = this.player.x + (this.mousePos.x - centerX);
    const targetY = this.player.y + (this.mousePos.y - centerY);
    this.player.setTarget(targetX, targetY);

    // 2. Update All Snakes
    const allSnakes = [this.player, ...this.bots];
    
    // Update logic and physics
    allSnakes.forEach(snake => {
      snake.update(GAME_CONFIG.WORLD_WIDTH, GAME_CONFIG.WORLD_HEIGHT, this.foods, allSnakes);
      
      // Boundary check (Death at walls)
      if (snake.x < 0 || snake.x > GAME_CONFIG.WORLD_WIDTH || snake.y < 0 || snake.y > GAME_CONFIG.WORLD_HEIGHT) {
        this.killSnake(snake);
      }
    });

    // 3. Collision Detection (Snake vs Snake)
    // Naive O(N^2) check is fine for < 20 snakes
    for (const snake of allSnakes) {
      if (snake.isDead) continue;
      
      const head = snake.getHead();

      for (const other of allSnakes) {
        if (snake.id === other.id || other.isDead) continue;

        // Check head vs other body
        // We iterate through path points. 
        // Optimization: Check bounding box first or distance to head first
        if (getDistance(snake, other) > (snake.length * 10 + other.length * 10)) continue; // Rough check

        let collided = false;
        // Check every few points for performance
        const step = 2; 
        for (let i = 0; i < other.path.length; i += step) {
          const segment = other.path[i];
          const dist = getDistance(head, segment);
          // Collision radius = sum of radii
          if (dist < (snake.width / 2 + other.width / 2)) {
            collided = true;
            break;
          }
        }

        if (collided) {
          this.killSnake(snake);
          break; // Stop checking this snake
        }
      }
    }

    // 4. Food Consumption
    // Use spatial partition or grid if food count is high (>1000). For 400, brute force is okay-ish?
    // Let's do a simple check.
    for (const snake of allSnakes) {
        if (snake.isDead) continue;
        
        // Filter in place
        for (let i = this.foods.length - 1; i >= 0; i--) {
            const f = this.foods[i];
            // Quick distance check
            if (Math.abs(snake.x - f.x) > snake.width + f.radius + 10) continue;
            if (Math.abs(snake.y - f.y) > snake.width + f.radius + 10) continue;

            if (getDistance(snake, f) < (snake.width / 2 + f.radius)) {
                // EAT
                snake.grow(f.value);
                this.foods.splice(i, 1);
                
                // Spawn new food somewhere to keep map populated
                if (Math.random() > 0.5) {
                   this.foods.push(new Food());
                }
            }
        }
    }
    
    // 5. Cleanup Dead Bots & Respawn
    this.bots = this.bots.filter(b => {
        if (b.isDead) {
             // Optional: Respawn logic
             setTimeout(() => {
                 if (this.isRunning) this.spawnBot();
             }, 2000);
             return false;
        }
        return true;
    });

    // 6. Update Camera
    // Camera follows player smoothly
    this.cameraX = this.player.x - this.width / 2;
    this.cameraY = this.player.y - this.height / 2;
    
    // 7. Callbacks
    if (this.onScoreUpdate) this.onScoreUpdate(Math.floor(this.player.length));
    
    // Throttle leaderboard updates
    if (Math.random() < 0.05 && this.onLeaderboardUpdate) {
        const sorted = [...allSnakes].sort((a, b) => b.length - a.length).slice(0, 5);
        this.onLeaderboardUpdate(sorted.map(s => ({
            id: s.id,
            name: s.name,
            score: Math.floor(s.length),
            isPlayer: s.isPlayer,
            color: s.color
        })));
    }
  }
  
  killSnake(snake: Snake) {
      snake.isDead = true;
      // Drop food
      const foodCount = Math.floor(snake.length / 2);
      for (let i = 0; i < snake.path.length; i+=2) {
          if (Math.random() > 0.5) {
              const pos = snake.path[i];
              // Offset slightly
              const rX = randomRange(-10, 10);
              const rY = randomRange(-10, 10);
              this.foods.push(new Food(pos.x + rX, pos.y + rY, 5, snake.color)); // Value 5 for dead snake bits
          }
      }
      
      if (snake.isPlayer) {
          this.isRunning = false;
          if (this.onGameOver) this.onGameOver(Math.floor(this.player.length));
      }
  }

  draw(time: number) {
    // Clear Background
    this.ctx.fillStyle = '#0f172a'; // Dark blue/slate
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.save();
    
    // Apply Camera Transform
    this.ctx.translate(-this.cameraX, -this.cameraY);

    // Draw Grid
    this.drawGrid();
    
    // Draw World Borders
    this.ctx.strokeStyle = '#334155';
    this.ctx.lineWidth = 10;
    this.ctx.strokeRect(0, 0, GAME_CONFIG.WORLD_WIDTH, GAME_CONFIG.WORLD_HEIGHT);

    // Draw Food
    this.foods.forEach(f => f.draw(this.ctx, time));

    // Draw Bots
    this.bots.forEach(b => b.draw(this.ctx));

    // Draw Player
    if (!this.player.isDead) {
        this.player.draw(this.ctx);
    }

    this.ctx.restore();
  }

  drawGrid() {
    const gridSize = 100;
    this.ctx.lineWidth = 1;
    this.ctx.strokeStyle = '#1e293b'; // Slate 800

    // Calculate visible grid area based on camera
    const startX = Math.floor(this.cameraX / gridSize) * gridSize;
    const startY = Math.floor(this.cameraY / gridSize) * gridSize;
    const endX = startX + this.width + gridSize;
    const endY = startY + this.height + gridSize;

    this.ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSize) {
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
    }
    this.ctx.stroke();
  }
}