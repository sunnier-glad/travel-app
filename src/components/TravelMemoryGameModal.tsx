import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock3, Gift, RotateCcw, X } from "lucide-react";
import { useBackLayer } from "../navigation/useBackLayer";
import type { AiGameRound } from "../api/ai";

interface TravelMemoryGameModalProps {
  round: AiGameRound;
  onClose: () => void;
  onFinish: (won: boolean, durationMs: number) => Promise<void> | void;
}

interface GameCard {
  id: string;
  pairId: string;
  label: string;
}

const scenicPairs = ["洱海", "西湖", "宽窄巷子", "鼓浪屿", "洪崖洞", "青海湖"];

function shuffleCards(roundId: string) {
  const cards: GameCard[] = scenicPairs.flatMap((label, pairIndex) => [
    { id: `${roundId}-${pairIndex}-a`, pairId: `${pairIndex}`, label },
    { id: `${roundId}-${pairIndex}-b`, pairId: `${pairIndex}`, label }
  ]);

  return cards
    .map((card, index) => {
      const seed = Array.from(`${roundId}-${card.id}-${index}`).reduce((sum, char) => sum + char.charCodeAt(0), 0);
      return { card, sort: Math.sin(seed) };
    })
    .sort((a, b) => a.sort - b.sort)
    .map((item) => item.card);
}

export function TravelMemoryGameModal({ round, onClose, onFinish }: TravelMemoryGameModalProps) {
  const cards = useMemo(() => shuffleCards(round.id), [round.id]);
  const [previewing, setPreviewing] = useState(true);
  const [timeLeft, setTimeLeft] = useState(round.timeLimitSeconds);
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(() => new Set());
  const [result, setResult] = useState<"won" | "lost" | null>(null);
  const startedAtRef = useRef(Date.now());
  const finishOnceRef = useRef(false);

  useBackLayer("travel-memory-game", true, onClose, 90);

  const finish = useCallback(
    (won: boolean) => {
      if (finishOnceRef.current) return;
      finishOnceRef.current = true;
      setResult(won ? "won" : "lost");
      void onFinish(won, Date.now() - startedAtRef.current);
    },
    [onFinish]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      startedAtRef.current = Date.now();
      setTimeLeft(round.timeLimitSeconds);
      setPreviewing(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [round.timeLimitSeconds]);

  useEffect(() => {
    if (previewing || result) return;
    const timer = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          finish(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finish, previewing, result]);

  useEffect(() => {
    if (matchedIds.size === cards.length) finish(true);
  }, [cards.length, finish, matchedIds.size]);

  useEffect(() => {
    if (openedIds.length !== 2) return;
    const [firstId, secondId] = openedIds;
    const first = cards.find((card) => card.id === firstId);
    const second = cards.find((card) => card.id === secondId);
    const timer = window.setTimeout(() => {
      if (first && second && first.pairId === second.pairId) {
        setMatchedIds((current) => new Set([...current, first.id, second.id]));
      }
      setOpenedIds([]);
    }, 420);

    return () => window.clearTimeout(timer);
  }, [cards, openedIds]);

  const openCard = (card: GameCard) => {
    if (previewing || result || matchedIds.has(card.id) || openedIds.includes(card.id) || openedIds.length >= 2) return;
    setOpenedIds((current) => [...current, card.id]);
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
      <section className="w-full max-w-[430px] overflow-hidden rounded-[32px] bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-bold text-slate-400">小游戏</p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-950">景点记忆配对</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">翻出相同景点即可配对，赢 1 次 AI 分析机会。</p>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭小游戏" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-bold text-slate-400">倒计时</p>
              <p className="mt-1 flex items-center gap-1 text-xl font-extrabold text-slate-950">
                <Clock3 className="h-4 w-4" />
                {timeLeft}s
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-bold text-slate-400">已配对</p>
              <p className="mt-1 text-xl font-extrabold text-slate-950">{matchedIds.size / 2}/6</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-xs font-bold text-slate-400">奖励</p>
              <p className="mt-1 flex items-center gap-1 text-xl font-extrabold text-slate-950">
                <Gift className="h-4 w-4" />1
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {cards.map((card) => {
              const visible = previewing || openedIds.includes(card.id) || matchedIds.has(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => openCard(card)}
                  className={`aspect-[1.05] rounded-2xl p-2 text-left shadow-sm ring-1 transition duration-200 active:scale-95 ${
                    visible ? "bg-white ring-slate-200" : "bg-slate-950 ring-slate-900"
                  } ${matchedIds.has(card.id) ? "opacity-70" : ""}`}
                >
                  {visible ? (
                    <span className="grid h-full place-items-center rounded-xl bg-slate-50 p-2 text-center">
                      <span className="text-lg font-extrabold text-slate-950">{card.label}</span>
                    </span>
                  ) : (
                    <span className="grid h-full place-items-center rounded-xl bg-slate-900">
                      <span className="h-9 w-9 rounded-full border-4 border-white/90 bg-gradient-to-br from-emerald-300 to-sky-300 shadow-inner" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {previewing ? <p className="mt-4 text-center text-sm font-bold text-emerald-600">先记住相同景点的位置，倒计时马上开始。</p> : null}
          {result === "won" ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              挑战成功，已获得 1 次 AI 分析机会。
            </div>
          ) : null}
          {result === "lost" ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-500">
              <RotateCcw className="h-5 w-5" />
              这次没有完成配对，可以再挑战一局。
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
