import './index.css';

import { navigateTo } from '@devvit/web/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-6 bg-white dark:bg-gray-900">
      
      {/* Animated Hero Image */}
      <div className="animate-bounce mt-8">
        <img
          className="object-contain w-1/2 max-w-[200px] mx-auto drop-shadow-xl"
          src="/snoo.png"
          alt="Running Star"
        />
      </div>
      
      {/* Game Title and Greeting */}
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-4xl font-extrabold text-center text-gray-900 dark:text-white tracking-tight">
          Star Runner
        </h1>
        <p className="text-lg text-center text-gray-600 dark:text-gray-300 max-w-sm px-4">
          Ready to run, {context.username ?? 'Player'}? Dodge the obstacles and set a new high score!
        </p>
      </div>
      
      {/* Call to Action Button */}
      <div className="flex items-center justify-center mt-6">
        <button
          className="flex items-center justify-center bg-[#d93900] dark:bg-orange-600 text-white text-xl font-bold px-10 py-4 rounded-full cursor-pointer transition-all hover:scale-105 hover:bg-[#c23300] dark:hover:bg-orange-700 shadow-lg active:scale-95"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          Start Game
        </button>
      </div>
      
      {/* Footer Links */}
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 text-[0.8em] text-gray-500 dark:text-gray-400">
        <button
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => navigateTo('https://developers.reddit.com/docs')}
        >
          Docs
        </button>
        <span className="text-gray-300 dark:text-gray-700">|</span>
        <button
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}
        >
          r/Devvit
        </button>
        <span className="text-gray-300 dark:text-gray-700">|</span>
        <button
          className="cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => navigateTo('https://discord.com/invite/R7yu2wh9Qz')}
        >
          Discord
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);