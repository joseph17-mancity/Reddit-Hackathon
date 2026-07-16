import './index.css';

import { StrictMode, useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { navigateTo } from '@devvit/web/client';

// Types
interface LeaderboardEntry {
  name: string;
  score: number;
}

const CHARACTERS = [
  { id: 'default', name: 'Classic Snoo', cost: 0, filter: 'none' },
  { id: 'ninja', name: 'Ninja (Blue)', cost: 300, filter: 'hue-rotate(180deg) brightness(90%)' },
  { id: 'gold', name: 'Gold Speedster', cost: 800, filter: 'sepia(1) saturate(5) hue-rotate(10deg)' },
  { id: 'shadow', name: 'Shadow Runner', cost: 1500, filter: 'invert(1) hue-rotate(180deg)' },
];

export const App = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  
  // Player Meta-Progression
  const [playerName] = useState("You");
  const [coins, setCoins] = useState(0);
  const [inventory, setInventory] = useState<string[]>(['default']);
  const [equipped, setEquipped] = useState('default');
  const [chestsToOpen, setChestsToOpen] = useState(0);

  // End-game UI State
  const [finalScore, setFinalScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([
    { name: 'SnooMaster', score: 2500 },
    { name: 'Runner99', score: 1200 },
    { name: 'DevvitFan', score: 850 },
  ]);

  // Physics refs
  const characterY = useRef(0);
  const velocity = useRef(0);
  const obstacleX = useRef(600);
  const scoreRef = useRef(0); 
  
  // Collectible Refs
  const collectibleX = useRef(-100);
  const collectibleY = useRef(0);
  const collectibleType = useRef<'none' | 'chest' | 'booster'>('none');
  const chestsCollected = useRef(0);
  const boosterActive = useRef(false);
  const boosterTimer = useRef(0);

  // DOM Refs
  const gameWindowRef = useRef<HTMLDivElement>(null);
  const characterRef = useRef<HTMLImageElement>(null);
  const obstacleRef = useRef<HTMLDivElement>(null);
  const collectibleRef = useRef<HTMLDivElement>(null);
  const scoreDisplayRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);

  const bgMusic = useRef<HTMLAudioElement | null>(null);
  const jumpSound = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    bgMusic.current = new Audio('/bg-music.mp3');
    bgMusic.current.loop = true;
    jumpSound.current = new Audio('/jump.mp3');
  }, []);

  const jump = useCallback(() => {
    if (!isPlaying || isGameOver) return;
    if (characterY.current === 0) { 
      velocity.current = 13.5; 
      if (jumpSound.current) {
        jumpSound.current.currentTime = 0;
        jumpSound.current.play();
      }
    }
  }, [isPlaying, isGameOver]);

  const startGame = () => {
    setIsPlaying(true);
    setIsGameOver(false);
    characterY.current = 0;
    velocity.current = 0;
    obstacleX.current = 600;
    scoreRef.current = 0;
    collectibleX.current = -100;
    collectibleType.current = 'none';
    chestsCollected.current = 0;
    boosterActive.current = false;
    boosterTimer.current = 0;
    
    if (obstacleRef.current) {
      obstacleRef.current.style.height = '40px';
      obstacleRef.current.style.width = '30px';
    }
    if (scoreDisplayRef.current) scoreDisplayRef.current.textContent = '00000';
    if (bgMusic.current) {
      bgMusic.current.currentTime = 0;
      bgMusic.current.play();
    }
  };

  const gameOver = () => {
    setIsPlaying(false);
    setIsGameOver(true);
    if (bgMusic.current) bgMusic.current.pause();

    const roundedScore = Math.floor(scoreRef.current);
    setFinalScore(roundedScore);
    setChestsToOpen(prev => prev + chestsCollected.current);
    setLeaderboard((prev) => {
      const newBoard = [...prev, { name: playerName, score: roundedScore }];
      return newBoard.sort((a, b) => b.score - a.score).slice(0, 5); 
    });
  };

  const gameLoop = useCallback(() => {
    if (!isPlaying) return;

    characterY.current += velocity.current;
    velocity.current -= 0.7;

    if (characterY.current <= 0) {
      characterY.current = 0;
      velocity.current = 0;
    }

    scoreRef.current += 0.15; 
    const currentSpeed = Math.min(20, 6 + (scoreRef.current / 70));
    
    if (gameWindowRef.current) {
      gameWindowRef.current.style.backgroundPosition = `-${scoreRef.current * (currentSpeed / 2)}px bottom`;
    }
    if (scoreDisplayRef.current) {
      scoreDisplayRef.current.textContent = Math.floor(scoreRef.current).toString().padStart(5, '0');
    }

    obstacleX.current -= currentSpeed; 
    collectibleX.current -= currentSpeed;

    if (obstacleX.current < -100) {
      obstacleX.current = 600 + Math.random() * (300 + (currentSpeed * 10));
      if (obstacleRef.current) {
        obstacleRef.current.style.height = `${25 + Math.random() * 45}px`;
        obstacleRef.current.style.width = `${20 + Math.random() * 30}px`;
      }
      if (collectibleType.current === 'none' && Math.random() < 0.25) {
        collectibleX.current = obstacleX.current + 150 + Math.random() * 100;
        collectibleY.current = 50 + Math.random() * 50;
        collectibleType.current = Math.random() < 0.3 ? 'booster' : 'chest';
      }
    }

    if (characterRef.current && obstacleRef.current) {
      characterRef.current.style.bottom = `${characterY.current}px`;
      obstacleRef.current.style.left = `${obstacleX.current}px`;
      
      // SAFE CHARACTER FILTER LOOKUP
      const activeChar = CHARACTERS.find(c => c.id === equipped);
      const currentFilter = activeChar?.filter ?? 'none';

      if (boosterActive.current) {
        boosterTimer.current--;
        if (boosterTimer.current <= 0) boosterActive.current = false;
        characterRef.current.style.filter = `${currentFilter} drop-shadow(0 0 12px #3b82f6) hue-rotate(${Date.now() / 5}deg)`;
      } else {
        characterRef.current.style.filter = currentFilter;
      }

      if (characterY.current === 0) {
        characterRef.current.style.transform = `translateY(-${Math.abs(Math.sin(Date.now() / (90 - currentSpeed * 2))) * 6}px)`;
      } else {
        characterRef.current.style.transform = `rotate(${velocity.current > 0 ? -10 : 15}deg)`;
      }

      const charRect = characterRef.current.getBoundingClientRect();
      const obsRect = obstacleRef.current.getBoundingClientRect();

      if (!boosterActive.current && charRect.right - 8 > obsRect.left && charRect.left + 8 < obsRect.right && charRect.bottom > obsRect.top + 8) {
        gameOver();
        return;
      }

      if (collectibleRef.current && collectibleType.current !== 'none') {
        collectibleRef.current.style.display = 'flex';
        collectibleRef.current.style.left = `${collectibleX.current}px`;
        collectibleRef.current.style.bottom = `${collectibleY.current}px`;
        const colRect = collectibleRef.current.getBoundingClientRect();
        if (charRect.right > colRect.left && charRect.left < colRect.right && charRect.bottom > colRect.top && charRect.top < colRect.bottom) {
          if (collectibleType.current === 'chest') chestsCollected.current++;
          if (collectibleType.current === 'booster') { boosterActive.current = true; boosterTimer.current = 300; }
          collectibleType.current = 'none';
        }
      } else if (collectibleRef.current) {
        collectibleRef.current.style.display = 'none';
      }
    }
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [isPlaying, equipped]);

  useEffect(() => {
    if (isPlaying) requestRef.current = requestAnimationFrame(gameLoop);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [isPlaying, gameLoop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); !isPlaying && !isGameOver ? startGame() : isGameOver ? startGame() : jump(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isGameOver, jump]);

  const handleOpenChest = () => {
    if (chestsToOpen > 0) {
      setChestsToOpen(prev => prev - 1);
      setCoins(prev => prev + (Math.floor(Math.random() * 60) + 40));
    }
  };

  const handleBuyCharacter = (id: string, cost: number) => {
    if (coins >= cost && !inventory.includes(id)) { setCoins(prev => prev - cost); setInventory(prev => [...prev, id]); setEquipped(id); }
    else if (inventory.includes(id)) { setEquipped(id); }
  };

  const skylineBackground = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='150' viewBox='0 0 300 150'%3E%3Cpath fill='%231e293b' d='M0 150V80h30v-20h40v20h20v-30h50v30h30v-40h60v40h30v-10h40v100z'/%3E%3Cpath fill='%23334155' opacity='0.8' d='M-50 150V90h40v-10h30v10h20v-20h60v20h40v-30h50v30h40v-20h60v20h20v90z'/%3E%3C/svg%3E")`;

  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-4 bg-gray-100 dark:bg-gray-950 p-4">
      <div className="w-[600px] max-w-full flex justify-between items-end mb-2 px-2">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">City Runner</h1>
        </div>
        <div className="text-right">
          <p className="text-yellow-500 font-bold text-xl font-mono">🪙 {coins}</p>
          <p className="text-gray-500 font-bold font-mono">📦 {chestsToOpen}</p>
        </div>
      </div>

      <div ref={gameWindowRef} className="relative w-[600px] max-w-full h-[250px] border-4 border-gray-800 dark:border-gray-700 overflow-hidden cursor-pointer rounded-xl shadow-2xl"
        style={{ background: `linear-gradient(to bottom, #f43f5e 0%, #fcd34d 100%)`, backgroundImage: `${skylineBackground}, linear-gradient(to bottom, #7e22ce 0%, #f43f5e 100%)`, backgroundRepeat: 'repeat-x, no-repeat', backgroundPosition: '0px bottom, center' }}
        onClick={() => { if (isGameOver || !isPlaying) startGame(); else jump(); }}>
        <img ref={characterRef} src="/snoo.png" alt="Player" className="absolute left-[50px] bottom-0 w-[50px] h-[60px] object-contain transition-transform duration-75 z-20" />
        <div ref={obstacleRef} className="absolute bottom-0 left-[600px] bg-gray-900 rounded-t border-x-4 border-t-4 border-orange-500 shadow-lg z-10" />
        <div ref={collectibleRef} className="absolute hidden items-center justify-center w-[30px] h-[30px] text-xl z-10">{collectibleType.current === 'chest' ? '📦' : '⚡'}</div>
        {(!isPlaying && !isGameOver) && <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-30"><p className="text-xl font-bold text-white bg-black/90 px-6 py-3 rounded-full animate-pulse">Click to Start</p></div>}
        {(isGameOver) && <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-4 z-30">
          <p className="text-4xl font-bold text-red-500 mb-1">CRASHED!</p>
          <p className="text-white text-xl mb-4">Score: {finalScore}</p>
          <div className="bg-gray-900/90 rounded-lg p-3 w-64 mb-4 border border-gray-700">
            {leaderboard.map((entry, idx) => <div key={idx} className="flex justify-between text-sm py-0.5 text-gray-300">{idx + 1}. {entry.name} <span className="text-white font-mono">{entry.score}</span></div>)}
          </div>
        </div>}
        <div ref={scoreDisplayRef} className="absolute top-4 right-6 text-2xl font-mono font-bold text-white drop-shadow-md bg-black/30 px-3 py-1 rounded-full z-20">00000</div>
      </div>

      {(!isPlaying || isGameOver) && <div className="w-[600px] max-w-full flex gap-4 mt-2">
        <div className="flex-1 bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center">
          <button onClick={handleOpenChest} disabled={chestsToOpen <= 0} className="px-4 py-2 bg-yellow-500 disabled:bg-gray-300 font-bold rounded shadow active:scale-95">📦 {chestsToOpen > 0 ? `Open (${chestsToOpen})` : 'No Chests'}</button>
        </div>
        <div className="flex-[2] bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold mb-3">Character Shop</h2>
          <div className="grid grid-cols-2 gap-2">
            {CHARACTERS.map(char => {
              const isOwned = inventory.includes(char.id);
              const isEquipped = equipped === char.id;
              return <button key={char.id} onClick={() => handleBuyCharacter(char.id, char.cost)} disabled={!isOwned && coins < char.cost} className={`p-2 rounded border text-sm ${isEquipped ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}`}>
                {char.name} <span className="font-bold">{isEquipped ? '✓' : isOwned ? 'Equip' : `🪙 ${char.cost}`}</span>
              </button>;
            })}
          </div>
        </div>
      </div>}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);