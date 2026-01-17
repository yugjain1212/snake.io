import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/GameEngine';
import { LeaderboardEntry } from '../types';

interface GameCanvasProps {
  onScoreUpdate: (score: number) => void;
  onLeaderboardUpdate: (data: LeaderboardEntry[]) => void;
  onGameOver: (finalScore: number) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ onScoreUpdate, onLeaderboardUpdate, onGameOver }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize Engine
    const engine = new GameEngine(canvasRef.current);
    engineRef.current = engine;

    // Hook up callbacks
    engine.onScoreUpdate = onScoreUpdate;
    engine.onLeaderboardUpdate = onLeaderboardUpdate;
    engine.onGameOver = onGameOver;

    // Input Handling
    const handleMouseMove = (e: MouseEvent) => {
      engine.handleInput(e.clientX, e.clientY);
    };

    const handleMouseDown = () => {
        engine.handleBoost(true);
    };

    const handleMouseUp = () => {
        engine.handleBoost(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.code === 'Space') engine.handleBoost(true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') engine.handleBoost(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      // Cleanup
      engine.isRunning = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full cursor-crosshair block"
    />
  );
};

export default GameCanvas;