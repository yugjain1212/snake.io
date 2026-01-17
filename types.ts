export interface Point {
  x: number;
  y: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface GameState {
  score: number;
  isGameOver: boolean;
  leaderboard: LeaderboardEntry[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  isPlayer: boolean;
  color: string;
}

export enum GameEvent {
  GAME_OVER = 'GAME_OVER',
  SCORE_UPDATE = 'SCORE_UPDATE',
  LEADERBOARD_UPDATE = 'LEADERBOARD_UPDATE'
}