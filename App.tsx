import React, { useState, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { LeaderboardEntry } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER'>('START');
  const [score, setScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [finalScore, setFinalScore] = useState(0);

  const startGame = () => {
    setScore(0);
    setGameState('PLAYING');
  };

  const handleScoreUpdate = useCallback((newScore: number) => {
    setScore(newScore);
  }, []);

  const handleLeaderboardUpdate = useCallback((data: LeaderboardEntry[]) => {
    setLeaderboard(data);
  }, []);

  const handleGameOver = useCallback((fScore: number) => {
    setFinalScore(fScore);
    setGameState('GAMEOVER');
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden font-sans text-white select-none">
      
      {gameState === 'PLAYING' && (
        <>
            <GameCanvas 
                onScoreUpdate={handleScoreUpdate}
                onLeaderboardUpdate={handleLeaderboardUpdate}
                onGameOver={handleGameOver}
            />
            
            {/* HUD */}
            <div className="absolute top-4 left-4 z-10 pointer-events-none">
                <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">Score</div>
                <div className="text-4xl font-black text-cyan-400 drop-shadow-lg">{score}</div>
            </div>

            <div className="absolute top-4 right-4 z-10 w-48 bg-black/30 backdrop-blur-sm rounded-lg p-3 pointer-events-none border border-white/10">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 border-b border-white/10 pb-1">Leaderboard</div>
                <ul className="space-y-1">
                    {leaderboard.map((entry, idx) => (
                        <li key={entry.id} className={`flex justify-between items-center text-sm ${entry.isPlayer ? 'text-yellow-400 font-bold' : 'text-gray-300'}`}>
                            <span className="truncate max-w-[100px]">{idx + 1}. {entry.name}</span>
                            <span>{entry.score}</span>
                        </li>
                    ))}
                </ul>
            </div>
            
            <div className="absolute bottom-4 left-4 text-xs text-white/30 z-10 pointer-events-none">
                <p>Mouse to Move • Click/Space to Boost</p>
            </div>
        </>
      )}

      {/* Main Menu */}
      {gameState === 'START' && (
        <div className="absolute inset-0 flex items-center justify-center z-50 bg-slate-900 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
            <div className="relative text-center p-10 max-w-lg w-full">
                {/* Glow Effect Background */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-500/20 rounded-full blur-[100px] -z-10"></div>
                
                <h1 className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-6 drop-shadow-2xl">
                    SNAKE.IO
                </h1>
                <p className="text-slate-400 text-lg mb-8">Slither, Eat, Grow, Survive.</p>
                
                <button 
                    onClick={startGame}
                    className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-200 bg-cyan-600 rounded-full hover:bg-cyan-500 hover:scale-105 hover:shadow-[0_0_40px_rgba(8,145,178,0.6)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-slate-900"
                >
                    <span className="relative">PLAY NOW</span>
                    <div className="absolute inset-0 rounded-full ring-4 ring-white/20 group-hover:ring-white/40 transition-all"></div>
                </button>
            </div>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === 'GAMEOVER' && (
        <div className="absolute inset-0 flex items-center justify-center z-50 bg-slate-900/90 backdrop-blur-md">
             <div className="text-center p-8 border border-white/10 rounded-2xl bg-black/40 shadow-2xl animate-in fade-in zoom-in duration-300">
                <h2 className="text-5xl font-black text-white mb-2">GAME OVER</h2>
                <div className="text-xl text-gray-400 mb-6">You were eaten!</div>
                
                <div className="flex flex-col items-center justify-center mb-8 space-y-2">
                    <span className="text-sm uppercase tracking-widest text-gray-500">Final Score</span>
                    <span className="text-6xl font-black text-yellow-400">{finalScore}</span>
                </div>
                
                <button 
                    onClick={startGame}
                    className="px-8 py-3 bg-white text-slate-900 font-bold rounded-full hover:bg-gray-200 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                >
                    PLAY AGAIN
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;