import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import { SidebarNav, ToastStack, TopHud } from "./components/GameLayout";
import { CardDetailModal } from "./components/PlayerCard";
import {
  MAX_LUCK_METER, PAGE_IDS, applyDelta, buildMissionSnapshot, clamp, craftRecipes, fromServerGame,
  getMissionProgressText, hydrateCatalog, missionCatalog, packs, players, rarityRank, roundMarketMoney, settings
} from "./engine/gameEngine";
import AlbumPage from "./pages/AlbumPage";
import ArenaPage from "./pages/ArenaPage";
import CollectionPage from "./pages/CollectionPage";
import ForgePage from "./pages/ForgePage";
import HubPage from "./pages/HubPage";
import MarketPage from "./pages/MarketPage";
import RankingPage from "./pages/RankingPage";
import StorePage from "./pages/StorePage";
import { get, post } from "./services/api";
import { preloadLibrary, warmCards } from "./services/imageCache";
import {
  playCardFlipSfx, playCashSfx, playClickSfx, playForgeSfx, playPackOpenSfx, playWalkoutSfx, readSoundEnabled, writeSoundEnabled
} from "./services/soundEffects";

const FLIP_MS = 460;

export default function App() {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  const boot = useCallback(async () => {
    setStatus("loading");
    try {
      const [catalog, me] = await Promise.all([get("/catalog"), get("/me")]);
      hydrateCatalog(catalog);
      if (me.user) setSession({ user: me.user, game: fromServerGame(me.game) });
      setStatus("ready");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    boot();
  }, [boot]);

  if (status !== "ready") {
    return (
      <div className="boot-screen">
        <div className="sidebar-brand__crest">FC</div>
        {status === "loading" ? <p>Đang vào sân...</p> : (
          <>
            <p>{error}</p>
            <button type="button" className="btn-primary" onClick={boot}>Thử lại</button>
          </>
        )}
      </div>
    );
  }
  if (!session) {
    return <AuthScreen onSuccess={({ user, game }) => setSession({ user, game: fromServerGame(game) })} />;
  }
  return <Game key={session.user.id} user={session.user} initialGame={session.game} onSignedOut={() => setSession(null)} />;
}

function Game({ user, initialGame, onSignedOut }) {
  const [game, setGame] = useState(initialGame);
  const [activePage, setActivePage] = useState(() => {
    const page = window.location.hash.slice(1);
    return PAGE_IDS.includes(page) ? page : "hub";
  });
  const [pending, setPending] = useState(0);
  const [revealingCard, setRevealingCard] = useState(null);
  const [walkoutCard, setWalkoutCard] = useState(null);
  const [walkoutStage, setWalkoutStage] = useState(0);
  const [inspected, setInspected] = useState(null);
  const [lastCraftedCard, setLastCraftedCard] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(readSoundEnabled);
  const [toasts, setToasts] = useState([]);

  const queueRef = useRef(Promise.resolve());
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const walkoutTimersRef = useRef([]);
  const aliveRef = useRef(true);
  const toastIdRef = useRef(0);

  const pushToast = useCallback((title, text, tone = "info", icon = "⚡") => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, title, text, tone, icon }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id) => setToasts((prev) => prev.filter((item) => item.id !== id)), []);

  // Các hành động gửi lên server lần lượt để kết quả luôn áp dụng đúng thứ tự.
  // Trả về delta, hoặc null nếu server từ chối.
  const act = useCallback((path, body, { silent = false, wait } = {}) => {
    if (!silent) setPending((n) => n + 1);
    const job = queueRef.current.then(async () => {
      try {
        const [delta] = await Promise.all([post(`/game/${path}`, body), wait]);
        if (!aliveRef.current) return null;
        setGame((prev) => applyDelta(prev, delta));
        return delta;
      } catch (err) {
        if (!aliveRef.current) return null;
        if (err.status === 401) onSignedOut();
        else if (!silent) {
          pushToast("Không thực hiện được", err.message, "info", "⚠️");
          // Trạng thái có thể đã lệch (ví dụ chơi ở hai tab): lấy lại bản chuẩn từ server.
          const me = await get("/me").catch(() => null);
          if (me?.game && aliveRef.current) setGame(fromServerGame(me.game));
        }
        return null;
      } finally {
        if (!silent && aliveRef.current) setPending((n) => n - 1);
      }
    });
    queueRef.current = job;
    return job;
  }, [onSignedOut, pushToast]);

  const navigate = useCallback((pageId) => {
    playClickSfx(soundRef.current);
    setActivePage(pageId);
    window.history.replaceState(null, "", `#${pageId}`);
  }, []);

  const clearWalkoutTimers = useCallback(() => {
    walkoutTimersRef.current.forEach((id) => window.clearTimeout(id));
    walkoutTimersRef.current = [];
  }, []);

  const triggerWalkout = useCallback((card) => {
    clearWalkoutTimers();
    setWalkoutCard(card);
    setWalkoutStage(1);
    playWalkoutSfx(card.rarity, soundRef.current);
    walkoutTimersRef.current = [
      window.setTimeout(() => setWalkoutStage(2), 950),
      window.setTimeout(() => setWalkoutStage(3), 1950)
    ];
  }, [clearWalkoutTimers]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearWalkoutTimers();
    };
  }, [clearWalkoutTimers]);

  // Ảnh: thẻ trong pack và trên chợ được giải mã sẵn, phần còn lại nạp ngầm.
  useEffect(() => preloadLibrary(players), []);
  useEffect(() => warmCards(game.collection.slice(0, 40)), [game.collection]);
  useEffect(() => warmCards(game.aiMarket), [game.aiMarket]);
  useEffect(() => warmCards(game.opening?.cards || []), [game.opening?.cards]);

  useEffect(() => {
    const id = window.setInterval(async () => {
      if (document.hidden) return;
      const delta = await act("market/tick", { auto: true }, { silent: true });
      if (delta?.removed.length) {
        playCashSfx(soundRef.current);
        pushToast("Chợ Chuyển Nhượng AI", delta.state.message, "success", "💰");
      }
    }, settings.marketTickMs);
    return () => window.clearInterval(id);
  }, [act, pushToast]);

  const selectedPack = packs.find((pack) => pack.id === game.selectedPackId) || packs[0];
  const listedCards = useMemo(() => game.collection.filter((card) => card.listed), [game.collection]);
  const missionSnapshot = useMemo(() => buildMissionSnapshot(game), [game]);
  const missions = useMemo(() => missionCatalog.map((mission) => {
    const progress = missionSnapshot[mission.metric] || 0;
    const claimed = game.claimedMissionIds.includes(mission.id);
    return {
      ...mission, progress, claimed,
      claimable: progress >= mission.target && !claimed,
      progressPercent: clamp(Math.round((progress / mission.target) * 100), 0, 100),
      progressText: getMissionProgressText(mission, progress)
    };
  }), [game.claimedMissionIds, missionSnapshot]);
  const claimableMissions = missions.filter((m) => m.claimable);

  const openingCards = game.opening?.cards || [];
  const revealedCount = game.opening?.revealedCount || 0;
  const remainingCards = openingCards.slice(revealedCount);
  const hasPendingPack = remainingCards.length > 0;
  const busy = pending > 0;
  const canRevealNext = Boolean(hasPendingPack && !revealingCard && !walkoutCard && !busy);

  const listedValue = listedCards.reduce((sum, card) => sum + (card.askPrice || card.value), 0);
  const quickSaleValue = listedCards.reduce(
    (sum, card) => sum + roundMarketMoney((card.askPrice || card.value) * settings.listedSellRatio), 0
  );

  const craftCounts = useMemo(() => {
    const counts = { Common: 0, Rare: 0, Elite: 0, Icon: 0, Mythic: 0 };
    for (const card of game.collection) if (!card.listed) counts[card.rarity] += 1;
    return counts;
  }, [game.collection]);
  const craftRecipeState = craftRecipes.map((recipe) => ({
    ...recipe,
    available: craftCounts[recipe.from],
    canCraft: craftCounts[recipe.from] >= recipe.need && game.money >= recipe.fee && !busy
  }));

  const ownedInspected = inspected && game.collection.find((c) => c.uid === inspected.uid);
  const inspectedCard = ownedInspected || inspected;

  async function withSound(play, promise) {
    const delta = await promise;
    if (delta) play(soundRef.current);
    return delta;
  }

  async function handleOpenPack(packId) {
    const pack = packs.find((item) => item.id === packId);
    if (!pack || game.money < pack.price || hasPendingPack || busy) return;
    const delta = await withSound(playPackOpenSfx, act("packs/open", { packId }));
    if (delta) {
      setActivePage("arena");
      window.history.replaceState(null, "", "#arena");
    }
  }

  // Hiệu ứng lật chạy song song với request nên người chơi không phải chờ mạng.
  async function handleRevealNext() {
    if (!canRevealNext) return;
    const target = remainingCards[0];
    setRevealingCard(target);
    playCardFlipSfx(target.rarity, soundEnabled);
    const wait = new Promise((resolve) => { window.setTimeout(resolve, FLIP_MS); });
    const delta = await act("packs/reveal", { from: revealedCount }, { wait });
    setRevealingCard(null);
    if (delta && rarityRank[target.rarity] >= rarityRank.Icon) triggerWalkout(target);
  }

  async function handleRevealAll() {
    if (!canRevealNext) return;
    const best = remainingCards
      .filter((c) => rarityRank[c.rarity] >= rarityRank.Icon)
      .sort((a, b) => rarityRank[b.rarity] - rarityRank[a.rarity] || b.value - a.value)[0];
    const delta = await act("packs/reveal", { from: revealedCount, all: true });
    if (!delta) return;
    if (best) triggerWalkout(best);
    else playCardFlipSfx("Elite", soundEnabled);
  }

  async function handleCraft(recipeId) {
    const delta = await withSound(playForgeSfx, act("forge/craft", { recipeId }));
    if (!delta) return;
    setGame((prev) => {
      setLastCraftedCard(prev.collection.find((c) => c.uid === delta.crafted.uid) || null);
      return prev;
    });
    pushToast("Lò Nâng Cấp Thành Công", delta.state.message, "gold", "🔥");
  }

  async function handleReset() {
    const delta = await act("reset");
    if (delta) setLastCraftedCard(null);
  }

  async function handleLogout() {
    playClickSfx(soundEnabled);
    await queueRef.current;
    try {
      await post("/auth/logout");
      onSignedOut();
    } catch (err) {
      pushToast("Chưa đăng xuất được", err.message, "info", "⚠️");
    }
  }

  function handleToggleSound() {
    setSoundEnabled(!soundEnabled);
    writeSoundEnabled(!soundEnabled);
    if (!soundEnabled) playClickSfx(true);
  }

  const inspect = (card) => {
    playClickSfx(soundRef.current);
    setInspected(card);
  };
  const toggleList = (uid) => withSound(playClickSfx, act("cards/toggle-list", { uid }));
  const sellCard = (uid) => withSound(playCashSfx, act("cards/sell", { uid }));
  const sellListed = () => withSound(playCashSfx, act("cards/sell-listed"));
  const playerPoolSummary = `${players.length} cầu thủ`;

  const pages = {
    hub: () => (
      <HubPage
        game={game} selectedPack={selectedPack} missionSnapshot={missionSnapshot} claimableMissions={claimableMissions}
        hasPendingPack={hasPendingPack} remainingCount={remainingCards.length} onNavigate={navigate} onInspectCard={inspect}
        onClaimDaily={() => withSound(playCashSfx, act("daily/claim"))}
        onClaimRelief={() => withSound(playCashSfx, act("relief/claim"))}
      />
    ),
    store: () => (
      <StorePage
        game={game} selectedPack={selectedPack} hasPendingPack={hasPendingPack} remainingCount={remainingCards.length}
        playerPoolReady={!busy} playerPoolSummary={playerPoolSummary} onOpenPack={handleOpenPack}
        onSelectPack={(packId) => {
          playClickSfx(soundEnabled);
          setGame((prev) => ({ ...prev, selectedPackId: packId }));
        }}
        onNavigateArena={() => navigate("arena")}
      />
    ),
    arena: () => (
      <ArenaPage
        game={game} selectedPack={selectedPack} revealingCard={revealingCard} walkoutCard={walkoutCard}
        walkoutStage={walkoutStage} canRevealNext={canRevealNext} playerPoolReady={!busy}
        onRevealNext={handleRevealNext} onRevealAll={handleRevealAll}
        onSkipWalkout={() => {
          playClickSfx(soundEnabled);
          clearWalkoutTimers();
          setWalkoutCard(null);
          setWalkoutStage(0);
        }}
        onSelectFeatured={(uid) => {
          playClickSfx(soundEnabled);
          setGame((prev) => ({ ...prev, opening: { ...prev.opening, featuredUid: uid } }));
        }}
        onOpenPack={handleOpenPack} onNavigate={navigate} onInspectCard={inspect}
      />
    ),
    collection: () => (
      <CollectionPage
        game={game} listedCards={listedCards} onToggleList={toggleList} onSellCard={sellCard} onQuickSellListed={sellListed}
        onQuickSellDuplicates={() => withSound(playCashSfx, act("cards/sell-duplicates"))}
        onInspectCard={inspect} onNavigate={navigate}
      />
    ),
    market: () => (
      <MarketPage
        game={game} listedCards={listedCards} listedValue={listedValue} quickSaleValue={quickSaleValue}
        onBuyAiOffer={(uid) => withSound(playCashSfx, act("market/buy", { uid }))}
        onRunAiTick={() => withSound(playClickSfx, act("market/tick", {}))}
        onRefreshAiMarket={() => withSound(playClickSfx, act("market/refresh"))}
        onUpdateAskPrice={(uid, price) => withSound(playClickSfx, act("cards/price", { uid, price }))}
        onToggleList={toggleList} onSellCard={sellCard} onQuickSellListed={sellListed} onInspectCard={inspect} onNavigate={navigate}
      />
    ),
    forge: () => (
      <ForgePage
        game={game} craftCounts={craftCounts} craftRecipeState={craftRecipeState} missions={missions}
        claimableMissions={claimableMissions} hasPendingPack={hasPendingPack} lastCraftedCard={lastCraftedCard}
        onCraftUpgrade={handleCraft} onInspectCard={inspect}
        onClaimMission={(missionId) => withSound(playCashSfx, act("missions/claim", { missionId }))}
        onClaimAllMissions={() => withSound(playCashSfx, act("missions/claim-all"))}
      />
    ),
    album: () => <AlbumPage album={game.album} />,
    ranking: () => <RankingPage userId={user.id} />
  };

  return (
    <div className="game-app-shell">
      <SidebarNav
        activePage={activePage} onSelectPage={navigate} hasPendingPack={hasPendingPack} remainingCount={remainingCards.length}
        collectionCount={game.collection.length} listedCount={listedCards.length} claimableCount={claimableMissions.length}
        luckValue={clamp(game.luckMeter, 0, MAX_LUCK_METER)} currentUser={user} busy={busy}
        onLogout={handleLogout} onResetGame={handleReset}
      />
      <div className="game-main-viewport">
        <TopHud
          activePage={activePage} money={game.money} totalCollectionValue={missionSnapshot.collectionValue}
          playerPoolSummary={playerPoolSummary} marketDay={game.marketDay} message={game.message} soundEnabled={soundEnabled}
          currentUser={user} onToggleSound={handleToggleSound} onQuickGoStore={() => navigate("store")}
        />
        <main className="game-stage-content">{pages[activePage]()}</main>
      </div>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      {inspectedCard ? (
        <CardDetailModal
          card={inspectedCard} onClose={() => setInspected(null)}
          onToggleList={ownedInspected ? toggleList : undefined} onSellNow={ownedInspected ? sellCard : undefined}
        />
      ) : null}
    </div>
  );
}
