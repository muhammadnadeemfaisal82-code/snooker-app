import React, { useState } from 'react';
import { ArrowRight, Dices, ExternalLink, RotateCcw, Trophy, Users } from 'lucide-react';
import type { AppConfig } from './types';

interface DemoContentFrameProps {
  config: AppConfig;
  currentUrl: string;
  onNavigate: (url: string) => void;
  onRequestInterstitial: () => void;
}

export const DemoContentFrame: React.FC<DemoContentFrameProps> = ({
  config,
  currentUrl,
  onNavigate,
  onRequestInterstitial,
}) => {
  const [cuePower, setCuePower] = useState(64);
  const [ballX, setBallX] = useState(28);
  const [score, setScore] = useState(42);
  const [diceValue, setDiceValue] = useState(6);
  const [ludoStep, setLudoStep] = useState(3);

  const lower = `${config.appName} ${currentUrl}`.toLowerCase();
  const mode = lower.includes('snooker')
    ? 'snooker'
    : lower.includes('ludo')
    ? 'ludo'
    : 'portal';

  const routePath = (() => {
    try {
      return new URL(currentUrl).pathname || '/';
    } catch {
      return '/';
    }
  })();

  const baseOrigin = (() => {
    try {
      return new URL(config.startUrl).origin;
    } catch {
      return 'https://games.example.com';
    }
  })();

  const shootCueBall = () => {
    const nextX = ballX > 65 ? 28 : Math.min(82, ballX + Math.round(cuePower * 0.45));
    setBallX(nextX);
    setScore((s) => s + (nextX > 70 ? 7 : 4));
  };

  const rollDice = () => {
    const rolled = Math.floor(Math.random() * 6) + 1;
    setDiceValue(rolled);
    setLudoStep((prev) => (prev + rolled) % 24);
  };

  if (mode === 'snooker') {
    return (
      <div className="h-full w-full flex flex-col justify-between bg-[#081C15] text-white p-4 select-none overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-emerald-800/60 pb-2.5">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold tracking-tight font-display">
              {config.shortName}
            </span>
            <span className="text-xs text-emerald-300/80 font-mono">
              {routePath}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="text-emerald-200">Break: {score}</span>
            <button
              type="button"
              onClick={() => onNavigate(`${baseOrigin}/snooker/tournament`)}
              className="px-2.5 py-1 rounded bg-emerald-700/70 hover:bg-emerald-600 text-white transition-colors cursor-pointer"
            >
              Lobby
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`${baseOrigin}/snooker/rules`)}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              Rules
            </button>
          </div>
        </div>

        {routePath.includes('tournament') ? (
          <div className="my-auto py-4 max-w-lg mx-auto w-full space-y-3">
            <h3 className="text-base font-semibold font-display flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Active Snooker Tables
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { table: 'Crucible 6-Red', stake: '500 Coins', players: '14 Online' },
                { table: 'Masters 15-Red', stake: '2,500 Coins', players: '8 Online' },
              ].map((item) => (
                <button
                  key={item.table}
                  type="button"
                  onClick={() => onNavigate(`${baseOrigin}/snooker`)}
                  className="text-left p-3 rounded-lg bg-emerald-950/70 border border-emerald-700/40 hover:border-emerald-400/60 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-white">{item.table}</div>
                  <div className="text-[11px] text-emerald-300/80 mt-1 tabular-nums">
                    {item.stake} · {item.players}
                  </div>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={onRequestInterstitial}
                className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Finish Match (Trigger Interstitial)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('https://play.google.com/store/apps')}
                className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-white cursor-pointer"
              >
                <span>Rate App (External)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : routePath.includes('rules') ? (
          <div className="my-auto py-4 max-w-lg mx-auto w-full space-y-2.5 text-xs text-emerald-100/90">
            <h3 className="text-base font-semibold text-white font-display">Snooker Scoring Reference</h3>
            <p>Pot a red ball (1 pt), then nominate any color from Yellow (2) through Black (7).</p>
            <p className="text-emerald-300/80">Press the Android hardware Back button or browser back control to return to the table.</p>
            <button
              type="button"
              onClick={() => onNavigate('https://instagram.com/snookerclub')}
              className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white pt-2 cursor-pointer"
            >
              <span>Follow Community on Instagram (External Link)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="my-auto py-2 flex flex-col gap-3">
            <div className="relative h-32 rounded-xl border-4 border-[#5C3A21] bg-[#0F5132] shadow-inner overflow-hidden flex items-center px-6">
              <div className="absolute top-1 left-1 w-3 h-3 rounded-full bg-black/80" />
              <div className="absolute top-1 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-black/80" />
              <div className="absolute top-1 right-1 w-3 h-3 rounded-full bg-black/80" />
              <div className="absolute bottom-1 left-1 w-3 h-3 rounded-full bg-black/80" />
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-black/80" />
              <div className="absolute bottom-1 right-1 w-3 h-3 rounded-full bg-black/80" />

              <div className="absolute left-[22%] top-0 bottom-0 w-px bg-white/25" />

              <div
                className="w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 border border-slate-300"
                style={{ marginLeft: `${ballX}%` }}
              />
              <div className="w-5 h-5 rounded-full bg-red-600 shadow-md ml-auto mr-6 border border-red-900" />
              <div className="w-5 h-5 rounded-full bg-slate-950 shadow-md mr-3 border border-slate-700" />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs flex-1">
                <span className="text-emerald-200 whitespace-nowrap">Cue Power</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={cuePower}
                  onChange={(e) => setCuePower(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <span className="font-mono tabular-nums w-8 text-right">{cuePower}%</span>
              </div>
              <button
                type="button"
                onClick={shootCueBall}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Strike Ball
              </button>
              <button
                type="button"
                onClick={() => setBallX(28)}
                aria-label="Reset balls"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-emerald-300/75 pt-2 border-t border-emerald-800/50">
          <span>Orientation: {config.orientation} · Store: {config.storeTarget}</span>
          <button
            type="button"
            onClick={() => onNavigate('https://t.me/gamescommunity')}
            className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
          >
            <span>Support Channel</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'ludo') {
    return (
      <div className="h-full w-full flex flex-col justify-between bg-[#14192D] text-white p-4 select-none overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-bold font-display">{config.shortName}</h3>
            <p className="text-[11px] text-slate-400 font-mono">{routePath}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate(`${baseOrigin}/ludo/rooms`)}
              className="px-2.5 py-1 rounded bg-indigo-600/80 hover:bg-indigo-500 text-xs cursor-pointer"
            >
              Rooms
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`${baseOrigin}/ludo/shop`)}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
            >
              Shop
            </button>
          </div>
        </div>

        {routePath.includes('rooms') ? (
          <div className="my-auto space-y-3 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Users className="w-4 h-4 text-indigo-400" />
              <span>Multiplayer Ludo Lobbies</span>
            </div>
            {['Classic 4-Player', 'Quick 2-Player Rush', 'Private Friend Table'].map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => onNavigate(`${baseOrigin}/ludo`)}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:border-indigo-400 text-left cursor-pointer"
              >
                <span className="text-xs font-medium">{room}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>
        ) : routePath.includes('shop') ? (
          <div className="my-auto space-y-3 py-4">
            <h4 className="text-sm font-semibold">Dice Skins & Rewards</h4>
            <p className="text-xs text-slate-300">
              Watch a short interstitial or unlock themes directly from your web game backend.
            </p>
            <button
              type="button"
              onClick={onRequestInterstitial}
              className="w-full py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
            >
              Trigger Reward / Interstitial Ad
            </button>
            <button
              type="button"
              onClick={() => onNavigate('https://amazon.com/gp/mas/get/amazonapp')}
              className="w-full py-2 rounded-lg bg-white/10 text-xs text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Open Store Listing (External)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="my-auto flex flex-col items-center gap-4 py-4">
            <div className="grid grid-cols-6 gap-1.5 p-3 rounded-xl bg-slate-900/90 border border-white/10 w-full max-w-[260px]">
              {Array.from({ length: 24 }).map((_, idx) => {
                const isToken = idx === ludoStep;
                const isHome = idx === 0 || idx === 6 || idx === 12 || idx === 18;
                return (
                  <div
                    key={idx}
                    className={`h-8 rounded flex items-center justify-center text-[10px] font-mono ${
                      isToken
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : isHome
                        ? 'bg-indigo-600/40 border border-indigo-400/40 text-indigo-200'
                        : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {isToken ? 'P1' : idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white text-slate-950 font-bold text-lg flex items-center justify-center font-mono tabular-nums shadow">
                {diceValue}
              </div>
              <button
                type="button"
                onClick={rollDice}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                <span>Roll Dice</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-white/10">
          <span>Tile #{ludoStep + 1}</span>
          <button
            type="button"
            onClick={() => onNavigate('https://youtube.com')}
            className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
          >
            <span>Video Guide</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col justify-between bg-white text-slate-900 p-5 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-sm font-bold font-display text-slate-900">{config.appName}</h3>
          <p className="text-[11px] text-slate-500 font-mono">{currentUrl}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(`${baseOrigin}/portal/feed`)}
            className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => onNavigate(`${baseOrigin}/portal/account`)}
            className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
          >
            Account
          </button>
        </div>
      </div>

      <div className="my-auto py-4 space-y-3">
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
          <p className="text-xs font-medium text-slate-500 mb-1">Active Route</p>
          <p className="text-sm font-semibold text-slate-900">{routePath}</p>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            In-app routes within <span className="font-mono">{config.allowedInternalHosts[0] || 'your domain'}</span> stay inside the Capacitor WebView and preserve full hardware Back navigation history.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRequestInterstitial}
            className="p-3 rounded-lg border border-slate-200 text-left hover:bg-slate-50 cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-900">Test Ad Hook</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Show interstitial overlay</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('https://yandex.com')}
            className="p-3 rounded-lg border border-slate-200 text-left hover:bg-slate-50 cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1">
              <span>External Link</span>
              <ExternalLink className="w-3 h-3" />
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Opens system browser</div>
          </button>
        </div>
      </div>

      <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-2.5 flex items-center justify-between">
        <span>Theme {config.themeColor}</span>
        <span>Store target: {config.storeTarget}</span>
      </div>
    </div>
  );
};
