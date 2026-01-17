import { Point } from '../types';
import { GAME_CONFIG } from './config';
import { getDistance, getAngle, lerpAngle, randomRange, randomInt } from '../utils/math';
import { Food } from './Food';

export class Snake {
  id: string;
  name: string;
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  length: number;
  width: number;
  color: string;
  isPlayer: boolean;
  isDead: boolean = false;
  isBoosting: boolean = false;
  
  // Path history for body segments
  // We store points more frequently than we render segments to make it smooth
  path: Point[] = [];
  
  private boostTimer: number = 0;
  private turnSpeed: number = GAME_CONFIG.TURN_SPEED;
  
  // AI State
  private aiState: 'WANDER' | 'SEEK' | 'AVOID' = 'WANDER';
  private aiTarget: Point | null = null;
  private aiChangeDirTimer: number = 0;

  constructor(id: string, name: string, x: number, y: number, isPlayer: boolean = false) {
    this.id = id;
    this.name = name;
    this.x = x;
    this.y = y;
    this.isPlayer = isPlayer;
    this.angle = randomRange(0, Math.PI * 2);
    this.targetAngle = this.angle;
    this.length = GAME_CONFIG.INITIAL_SNAKE_LENGTH;
    this.width = GAME_CONFIG.SNAKE_WIDTH;
    this.speed = GAME_CONFIG.SNAKE_SPEED_NORMAL;
    this.color = isPlayer ? '#FFFFFF' : GAME_CONFIG.COLORS[Math.floor(Math.random() * GAME_CONFIG.COLORS.length)];

    // Initialize path
    for (let i = 0; i < this.length * GAME_CONFIG.SEGMENT_DISTANCE; i++) {
        this.path.push({ x: x, y: y });
    }
  }

  update(worldWidth: number, worldHeight: number, foods: Food[], otherSnakes: Snake[]) {
    if (this.isDead) return;

    // AI Logic
    if (!this.isPlayer) {
      this.updateAI(foods, otherSnakes);
    }

    // Handle Speed & Boosting
    if (this.isBoosting && this.length > GAME_CONFIG.INITIAL_SNAKE_LENGTH) {
      this.speed = GAME_CONFIG.SNAKE_SPEED_BOOST;
      this.boostTimer++;
      if (this.boostTimer > GAME_CONFIG.BOOST_COST_RATE) {
        this.length = Math.max(GAME_CONFIG.INITIAL_SNAKE_LENGTH, this.length - 1);
        this.boostTimer = 0;
        // Ideally drop food here, but handled in GameEngine for simplicity
      }
    } else {
      this.speed = GAME_CONFIG.SNAKE_SPEED_NORMAL;
      this.isBoosting = false;
    }

    // Smooth Turning
    this.angle = lerpAngle(this.angle, this.targetAngle, this.turnSpeed);

    // Update Position
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;

    // Boundary Wrap/Clamp
    // For snake.io style, boundaries are usually walls or kill zones. Let's make them walls that kill or wrap.
    // Let's implement clamp within world. If hit edge, simple death check is usually done in game loop.
    // But we need to keep x/y updated for drawing.
    
    // Store path history
    // We add new head position to the front
    this.path.unshift({ x: this.x, y: this.y });
    
    // Limit path size based on length
    // The number of points we need = length * SEGMENT_DISTANCE
    const requiredHistory = Math.floor(this.length * GAME_CONFIG.SEGMENT_DISTANCE);
    
    // Trim excess
    if (this.path.length > requiredHistory) {
      this.path.splice(requiredHistory);
    }
  }

  setTarget(targetX: number, targetY: number) {
    this.targetAngle = getAngle({ x: this.x, y: this.y }, { x: targetX, y: targetY });
  }

  setBoosting(boosting: boolean) {
    this.isBoosting = boosting;
  }

  grow(amount: number) {
    this.length += amount;
  }

  getHead(): Point {
    return { x: this.x, y: this.y };
  }

  // AI Logic
  private updateAI(foods: Food[], snakes: Snake[]) {
    this.aiChangeDirTimer--;

    // 1. Avoid Collisions (High Priority)
    let avoidanceVector = { x: 0, y: 0 };
    let avoidCount = 0;
    const detectionRadius = 150;

    // Check world boundaries
    if (this.x < detectionRadius) avoidanceVector.x += 1;
    if (this.x > GAME_CONFIG.WORLD_WIDTH - detectionRadius) avoidanceVector.x -= 1;
    if (this.y < detectionRadius) avoidanceVector.y += 1;
    if (this.y > GAME_CONFIG.WORLD_HEIGHT - detectionRadius) avoidanceVector.y -= 1;

    // Check other snakes
    for (const snake of snakes) {
      if (snake.id === this.id || snake.isDead) continue;
      
      // Check head closeness
      const distToHead = getDistance(this, snake);
      if (distToHead < detectionRadius) {
         avoidanceVector.x += (this.x - snake.x) / distToHead;
         avoidanceVector.y += (this.y - snake.y) / distToHead;
         avoidCount++;
      }

      // Check body parts (sampling a few points to save perf)
      for (let i = 0; i < snake.path.length; i += 5) {
        const seg = snake.path[i];
        const dist = getDistance(this, seg);
        if (dist < detectionRadius) {
             avoidanceVector.x += (this.x - seg.x) / dist;
             avoidanceVector.y += (this.y - seg.y) / dist;
             avoidCount++;
        }
      }
    }

    if (avoidCount > 0 || avoidanceVector.x !== 0 || avoidanceVector.y !== 0) {
       this.aiState = 'AVOID';
       this.targetAngle = Math.atan2(avoidanceVector.y, avoidanceVector.x);
       this.isBoosting = true; // Panic boost
       return;
    }

    this.isBoosting = false;

    // 2. Seek Food (Medium Priority)
    if (this.aiState !== 'AVOID') {
      let nearestFood: Food | null = null;
      let minDist = Infinity;
      const searchRadius = 400;

      for (const food of foods) {
        const dist = getDistance(this, food);
        if (dist < searchRadius && dist < minDist) {
          minDist = dist;
          nearestFood = food;
        }
      }

      if (nearestFood) {
        this.aiState = 'SEEK';
        this.setTarget(nearestFood.x, nearestFood.y);
      } else {
        this.aiState = 'WANDER';
      }
    }

    // 3. Wander (Low Priority)
    if (this.aiState === 'WANDER') {
      if (this.aiChangeDirTimer <= 0) {
        // Pick a random point ahead
        const wanderDist = 200;
        const wanderAngle = this.angle + randomRange(-1, 1);
        this.aiTarget = {
          x: this.x + Math.cos(wanderAngle) * wanderDist,
          y: this.y + Math.sin(wanderAngle) * wanderDist
        };
        // Keep inside bounds
        this.aiTarget.x = Math.max(0, Math.min(GAME_CONFIG.WORLD_WIDTH, this.aiTarget.x));
        this.aiTarget.y = Math.max(0, Math.min(GAME_CONFIG.WORLD_HEIGHT, this.aiTarget.y));
        
        this.setTarget(this.aiTarget.x, this.aiTarget.y);
        this.aiChangeDirTimer = randomInt(20, 60);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.path.length === 0) return;

    // Draw Body
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Shadow/Glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = this.color;

    // Draw from tail to head
    // We only draw points at intervals to create the segment look
    // Or we can draw a continuous line. Snake.io usually has segments.
    // Let's draw circles at intervals.
    
    const segmentStep = GAME_CONFIG.SEGMENT_DISTANCE;
    
    // Draw body segments
    for (let i = this.path.length - 1; i >= 0; i -= segmentStep) {
        const point = this.path[i];
        
        // Calculate size: slightly taper tail
        let size = this.width;
        // Simple taper at the very end
        if (i > this.path.length - 10) {
             size *= (this.path.length - i) / 10;
        }

        ctx.beginPath();
        ctx.fillStyle = this.color;
        // Make the player slightly distinctive
        if (this.isPlayer) {
            ctx.fillStyle = i < segmentStep * 2 ? '#ffffff' : this.color; // White head
        }
        
        ctx.arc(point.x, point.y, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.closePath();
    }
    
    // Draw Eyes on Head
    const head = this.path[0];
    if (head) {
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(this.angle);
        
        ctx.shadowBlur = 0; // No glow for eyes
        ctx.fillStyle = 'white';
        
        // Left Eye
        ctx.beginPath();
        ctx.ellipse(6, -6, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Right Eye
        ctx.beginPath();
        ctx.ellipse(6, 6, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pupils
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(8, -6, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(8, 6, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    ctx.shadowBlur = 0;
  }
}