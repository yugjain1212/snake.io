import { Point } from '../types';
import { GAME_CONFIG } from './config';
import { randomRange } from '../utils/math';

export class Food {
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
  pulsateOffset: number;

  constructor(x?: number, y?: number, value: number = GAME_CONFIG.FOOD_VALUE, color?: string) {
    this.x = x ?? randomRange(0, GAME_CONFIG.WORLD_WIDTH);
    this.y = y ?? randomRange(0, GAME_CONFIG.WORLD_HEIGHT);
    this.radius = GAME_CONFIG.FOOD_RADIUS + (value > 1 ? 2 : 0);
    this.value = value;
    this.pulsateOffset = Math.random() * Math.PI * 2;
    
    if (color) {
      this.color = color;
    } else {
      // Pick a random vibrant color
      const colors = GAME_CONFIG.COLORS;
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number) {
    // Pulsating effect
    const scale = 1 + Math.sin(time * 0.005 + this.pulsateOffset) * 0.1;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);
    
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = this.color;
    ctx.fill();
    ctx.closePath();

    ctx.restore();
  }
}