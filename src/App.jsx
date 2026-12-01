import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthModal from "./components/AuthModal";
import { SidebarNav, ToastStack, TopHud } from "./components/GameLayout";
import { CardDetailModal } from "./components/PlayerCard";
import {
  AUTO_MARKET_INTERVAL,
  MAX_LUCK_METER,
  STORAGE_KEY,
  addPlayersToPool,
  buildMissionSnapshot,
  buyAiOfferPure,
  claimAllMissionsPure,
  claimMissionPure,
  clamp,
  craftRecipes,
  craftUpgradePure,
  createUid,
  fetchVisiblePlayerPhotos,
  getDefaultGame,
  getMissionProgressText,
  missionCatalog,
  normalizeCard,
  openPackPure,
  packs,
  playerIndex,
  players,
  quickSellDuplicatesPure,
  quickSellListedPure,
  rarityRank,
  readStoredGame,
  refreshAiMarketPure,
  revealAllCardsPure,
  revealNextCardPure,
  roundMarketMoney,
  runAiMarketTickPure,
  sellCardPure,
  setFeaturedCardPure,
  toggleListPure,
  updateAskPricePure
} from "./engine/gameEngine";
import { curatedPlayerPhotos } from "./gameData";
import ArenaPage from "./pages/ArenaPage";
import CollectionPage from "./pages/CollectionPage";
import ForgePage from "./pages/ForgePage";
import HubPage from "./pages/HubPage";
import MarketPage from "./pages/MarketPage";
import StorePage from "./pages/StorePage";
import {
  playCardFlipSfx,
  playCashSfx,
  playClickSfx,
  playForgeSfx,
  playPackOpenSfx,
  playWalkoutSfx,
  readSoundEnabled,
  writeSoundEnabled
} from "./services/soundEffects";

const AUTH_TOKEN_KEY = "pack-dynasty-auth-token";

export default function App() {
  const [game, setGame] = useState(readStoredGame);
  const [photoMap, setPhotoMap] = useState(() => ({ ...curatedPlayerPhotos }));
  const [revealingCard, setRevealingCard] = useState(null);
  const [walkoutCard, setWalkoutCard] = useState(null);
  const [walkoutStage, setWalkoutStage] = useState(0);
  const [inspectedCardUid, setInspectedCardUid] = useState(null);
  const [inspectedSnapshot, setInspectedSnapshot] = useState(null);
  const [lastCraftedCard, setLastCraftedCard] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(readSoundEnabled);
  const [toasts, setToasts] = useState([]);
  const [authToken, setAuthToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY) || "");
  const [currentUser, setCurrentUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [sqlSyncStatus, setSqlSyncStatus] = useState("idle");
  const [playerPoolState, setPlayerPoolState] = useState({
    status: "ready",
    source: "sql",
    total: players.length
  });

  const pendingPhotosRef = useRef(new Set());
  const revealTimerRef = useRef(null);
  const walkoutTimersRef = useRef([]);
  const sqlSaveTimerRef = useRef(null);
  const initialAuthCheckedRef = useRef(false);

  const pushToast = useCallback((title, text, tone = "info", icon = "⚡") => {
    const id = createUid("toast-");
    setToasts((prev) => [...prev.slice(-3), { id, title, text, tone, icon }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearWalkoutTimers = useCallback(() => {
    walkoutTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    walkoutTimersRef.current = [];
  }, []);

  const triggerWalkoutSequence = useCallback(
    (card) => {
      clearWalkoutTimers();
      setWalkoutCard(card);
      setWalkoutStage(1);
      playWalkoutSfx(card.rarity, soundEnabled);

      const t1 = window.setTimeout(() => setWalkoutStage(2), 950);
      const t2 = window.setTimeout(() => setWalkoutStage(3), 1950);
      walkoutTimersRef.current = [t1, t2];
    },
    [clearWalkoutTimers, soundEnabled]
  );

  const handleSkipWalkout = useCallback(() => {
    playClickSfx(soundEnabled);
    clearWalkoutTimers();
    setWalkoutCard(null);
    setWalkoutStage(0);
  }, [clearWalkoutTimers, soundEnabled]);

  const selectedPack = useMemo(
    () => packs.find((pack) => pack.id === game.selectedPackId) || packs[0],
    [game.selectedPackId]
  );

  const listedCards = useMemo(() => game.collection.filter((card) => card.listed), [game.collection]);
  const missionSnapshot = useMemo(() => buildMissionSnapshot(game), [game]);

  const missions = useMemo(() => {
    const claimed = new Set(game.claimedMissionIds || []);
    return missionCatalog.map((mission) => {
      const progress = missionSnapshot[mission.metric] || 0;
      return {
        ...mission,
        progress,
        claimed: claimed.has(mission.id),
        claimable: progress >= mission.target && !claimed.has(mission.id),
        progressPercent: clamp(Math.round((progress / mission.target) * 100), 0, 100),
        progressText: getMissionProgressText(mission, progress)
      };
    });
  }, [game.claimedMissionIds, missionSnapshot]);

  const claimableMissions = useMemo(() => missions.filter((mission) => mission.claimable), [missions]);

  const openingCards = game.opening?.cards || [];
  const revealedCount = game.opening?.revealedCount || 0;
  const remainingCards = openingCards.slice(revealedCount);
  const canRevealNext = Boolean(game.opening && remainingCards.length && !revealingCard && !walkoutCard);
  const hasPendingPack = Boolean(game.opening && revealedCount < openingCards.length);

  const totalCollectionValue = missionSnapshot.collectionValue;
  const listedValue = listedCards.reduce((sum, card) => sum + (card.askPrice || card.value), 0);
  const quickSaleValue = listedCards.reduce(
    (sum, card) => sum + roundMarketMoney((card.askPrice || card.value) * 0.82),
    0
  );
  const luckValue = clamp(game.luckMeter || 0, 0, MAX_LUCK_METER);
  const playerPoolReady = playerPoolState.status !== "loading";
  const playerPoolSummary = playerPoolState.status === "loading" ? "Đang nạp..." : `${playerPoolState.total} cầu thủ`;

  const craftCounts = useMemo(
    () =>
      game.collection.reduce(
        (acc, card) => {
          if (!card.listed && acc[card.rarity] !== undefined) {
            acc[card.rarity] += 1;
          }
          return acc;
        },
        { Common: 0, Rare: 0, Elite: 0, Icon: 0, Mythic: 0 }
      ),
    [game.collection]
  );

  const craftRecipeState = useMemo(
    () =>
      craftRecipes.map((recipe) => ({
        ...recipe,
        available: craftCounts[recipe.from],
        canCraft: craftCounts[recipe.from] >= recipe.need && game.money >= recipe.fee
      })),
    [craftCounts, game.money]
  );

  const activeInspectedCard = useMemo(() => {
    if (!inspectedCardUid) return null;
    return (
      game.collection.find((c) => c.uid === inspectedCardUid) ||
      game.aiMarket.find((c) => c.uid === inspectedCardUid) ||
      openingCards.find((c) => c.uid === inspectedCardUid) ||
      inspectedSnapshot
    );
  }, [game.aiMarket, game.collection, inspectedCardUid, inspectedSnapshot, openingCards]);

  // Persist game state locally and to SQL database when logged in
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));

    if (!authToken || !currentUser) return undefined;
    if (sqlSaveTimerRef.current) window.clearTimeout(sqlSaveTimerRef.current);

    setSqlSyncStatus("saving");
    sqlSaveTimerRef.current = window.setTimeout(() => {
      fetch("/api/game/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ game, gameState: game })
      })
        .then(() => setSqlSyncStatus("saved"))
        .catch(() => setSqlSyncStatus("idle"));
    }, 550);

    return () => {
      if (sqlSaveTimerRef.current) window.clearTimeout(sqlSaveTimerRef.current);
    };
  }, [authToken, currentUser, game]);

  // Restore SQL user session on mount
  useEffect(() => {
    if (initialAuthCheckedRef.current) return;
    initialAuthCheckedRef.current = true;

    if (!authToken) return;
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Expired"))))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          const loadedGame = data.game || data.gameState;
          if (loadedGame) {
            setGame((prev) => ({
              ...getDefaultGame(),
              ...prev,
              ...loadedGame,
              collection: Array.isArray(loadedGame.collection)
                ? loadedGame.collection.map(normalizeCard).filter(Boolean)
                : prev.collection,
              aiMarket: Array.isArray(loadedGame.aiMarket)
                ? loadedGame.aiMarket.map(normalizeCard).filter(Boolean)
                : prev.aiMarket,
              opening: loadedGame.opening?.cards
                ? {
                    ...loadedGame.opening,
                    cards: loadedGame.opening.cards.map(normalizeCard).filter(Boolean)
                  }
                : loadedGame.opening
            }));
          }
          setSqlSyncStatus("saved");
        }
      })
      .catch(() => {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        setAuthToken("");
        setCurrentUser(null);
      });
  }, [authToken]);

  // Load SQL Players & pre-cached photos
  useEffect(() => {
    let active = true;

    fetch("/api/players")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.players?.length) return;
        addPlayersToPool(data.players);

        const sqlPhotos = {};
        data.players.forEach((p) => {
          if (p.name && p.photoUrl) {
            sqlPhotos[p.name] = p.photoUrl;
          }
        });
        if (Object.keys(sqlPhotos).length) {
          startTransition(() => {
            setPhotoMap((prev) => ({ ...prev, ...sqlPhotos }));
          });
        }
        setPlayerPoolState({ status: "ready", source: "sql", total: players.length });
      })
      .catch(() => {
        if (!active) return;
        setPlayerPoolState({ status: "ready", source: "base", total: players.length });
      });

    return () => {
      active = false;
    };
  }, []);

  // Auto AI market tick every 14s
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setGame((prev) => {
        const next = runAiMarketTickPure(prev, true);
        if (next.soldCount > prev.soldCount) {
          playCashSfx(soundEnabled);
          pushToast("Chợ Chuyển Nhượng AI", next.message, "success", "💰");
        }
        return next;
      });
    }, AUTO_MARKET_INTERVAL);
    return () => window.clearInterval(intervalId);
  }, [pushToast, soundEnabled]);

  useEffect(
    () => () => {
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
      if (sqlSaveTimerRef.current) window.clearTimeout(sqlSaveTimerRef.current);
      clearWalkoutTimers();
    },
    [clearWalkoutTimers]
  );

  // Dynamic Wikipedia photo batch loader
  useEffect(() => {
    let active = true;
    const unresolvedNames = [
      ...new Set([
        ...game.collection.slice(0, 60).map((card) => card.name),
        ...game.aiMarket.slice(0, 18).map((card) => card.name),
        ...openingCards.map((card) => card.name),
        ...(lastCraftedCard ? [lastCraftedCard.name] : [])
      ])
    ].filter((name) => {
      if (Object.prototype.hasOwnProperty.call(photoMap, name) || pendingPhotosRef.current.has(name)) {
        return false;
      }
      return Boolean(playerIndex[name]?.wikiTitle || playerIndex[name]?.name);
    });

    if (!unresolvedNames.length) {
      return () => {
        active = false;
      };
    }

    unresolvedNames.forEach((name) => pendingPhotosRef.current.add(name));
    fetchVisiblePlayerPhotos(unresolvedNames)
      .then((nextPhotos) => {
        if (!active) return;
        const validToCache = {};
        Object.entries(nextPhotos || {}).forEach(([k, v]) => {
          if (v) validToCache[k] = v;
        });
        if (Object.keys(validToCache).length) {
          fetch("/api/photos/cache", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ photos: validToCache })
          }).catch(() => {});
        }
        startTransition(() =>
          setPhotoMap((prev) => {
            const merged = { ...prev };
            unresolvedNames.forEach((name) => {
              if (!Object.prototype.hasOwnProperty.call(merged, name)) {
                merged[name] = Object.prototype.hasOwnProperty.call(nextPhotos, name) ? nextPhotos[name] : null;
              }
            });
            return merged;
          })
        );
      })
      .catch(() => {
        if (!active) return;
        startTransition(() =>
          setPhotoMap((prev) => {
            const merged = { ...prev };
            unresolvedNames.forEach((name) => {
              if (!Object.prototype.hasOwnProperty.call(merged, name)) {
                merged[name] = null;
              }
            });
            return merged;
          })
        );
      })
      .finally(() => unresolvedNames.forEach((name) => pendingPhotosRef.current.delete(name)));

    return () => {
      active = false;
    };
  }, [game.collection, game.aiMarket, lastCraftedCard, openingCards, photoMap]);

  function handleAuthSuccess(payload) {
    playCashSfx(soundEnabled);
    if (payload.token) {
      localStorage.setItem(AUTH_TOKEN_KEY, payload.token);
      setAuthToken(payload.token);
    }
    if (payload.user) {
      setCurrentUser(payload.user);
    }
    if (payload.gameState) {
      setGame((prev) => ({
        ...getDefaultGame(),
        ...prev,
        ...payload.gameState
      }));
    }
    setSqlSyncStatus("saved");
    setAuthModalOpen(false);
    pushToast(
      "Đăng Nhập Thành Công",
      `Chào mừng HLV CLB ${payload.user?.clubName || payload.user?.username}! Dữ liệu đã kết nối SQL.`,
      "success",
      "🔑"
    );
  }

  function handleLogout() {
    playClickSfx(soundEnabled);
    if (authToken) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ token: authToken })
      }).catch(() => {});
    }
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setAuthToken("");
    setCurrentUser(null);
    setSqlSyncStatus("idle");
    pushToast("Đã Đăng Xuất", "Bạn đang chơi ở chế độ Khách trên trình duyệt.", "info", "👋");
  }

  // Handlers
  function handleNavigate(pageId) {
    playClickSfx(soundEnabled);
    setGame((prev) => ({ ...prev, activePage: pageId }));
  }

  function handleToggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    writeSoundEnabled(next);
    if (next) playClickSfx(true);
  }

  function handleSelectPack(packId) {
    playClickSfx(soundEnabled);
    setGame((prev) => ({ ...prev, selectedPackId: packId }));
  }

  function handleOpenPack(packId) {
    const pack = packs.find((item) => item.id === packId);
    if (!pack || game.money < pack.price || hasPendingPack || !playerPoolReady) {
      return;
    }
    playPackOpenSfx(soundEnabled);
    setGame((prev) => openPackPure(prev, packId));
  }

  function handleRevealNext() {
    if (!canRevealNext) return;

    const targetCard = remainingCards[0];
    setRevealingCard(targetCard);
    playCardFlipSfx(targetCard.rarity, soundEnabled);

    revealTimerRef.current = window.setTimeout(() => {
      setGame((prev) => revealNextCardPure(prev));
      setRevealingCard(null);
      revealTimerRef.current = null;

      if (rarityRank[targetCard.rarity] >= rarityRank.Icon) {
        triggerWalkoutSequence(targetCard);
      }
    }, 460);
  }

  function handleRevealAll() {
    if (!canRevealNext) return;

    const bestWalkout = [...remainingCards]
      .filter((c) => rarityRank[c.rarity] >= rarityRank.Icon)
      .sort((a, b) => rarityRank[b.rarity] - rarityRank[a.rarity] || b.value - a.value)[0];

    setGame((prev) => revealAllCardsPure(prev));

    if (bestWalkout) {
      triggerWalkoutSequence(bestWalkout);
    } else {
      playCardFlipSfx("Elite", soundEnabled);
    }
  }

  function handleToggleList(uid) {
    playClickSfx(soundEnabled);
    setGame((prev) => toggleListPure(prev, uid));
  }

  function handleUpdateAskPrice(uid, nextAskPrice) {
    playClickSfx(soundEnabled);
    setGame((prev) => updateAskPricePure(prev, uid, nextAskPrice));
  }

  function handleSellCard(uid) {
    playCashSfx(soundEnabled);
    setGame((prev) => sellCardPure(prev, uid));
  }

  function handleQuickSellListed() {
    playCashSfx(soundEnabled);
    setGame((prev) => quickSellListedPure(prev));
  }

  function handleQuickSellDuplicates() {
    playCashSfx(soundEnabled);
    setGame((prev) => quickSellDuplicatesPure(prev));
  }

  function handleBuyAiOffer(uid) {
    playCashSfx(soundEnabled);
    setGame((prev) => buyAiOfferPure(prev, uid));
  }

  function handleRunAiTick() {
    playClickSfx(soundEnabled);
    setGame((prev) => {
      const next = runAiMarketTickPure(prev, false);
      if (next.soldCount > prev.soldCount) {
        playCashSfx(soundEnabled);
      }
      return next;
    });
  }

  function handleRefreshAiMarket() {
    playClickSfx(soundEnabled);
    setGame(refreshAiMarketPure);
  }

  function handleCraftUpgrade(recipeId) {
    setGame((prev) => {
      const { nextState, craftedCard } = craftUpgradePure(prev, recipeId);
      if (craftedCard) {
        playForgeSfx(soundEnabled);
        setLastCraftedCard(craftedCard);
        pushToast("Lò Nâng Cấp Thành Công", `Bạn vừa rèn ra ${craftedCard.name} (${craftedCard.rating} OVR)!`, "gold", "🔥");
      }
      return nextState;
    });
  }

  function handleClaimMission(missionId) {
    playCashSfx(soundEnabled);
    setGame((prev) => claimMissionPure(prev, missionId));
  }

  function handleClaimAllMissions() {
    playCashSfx(soundEnabled);
    setGame(claimAllMissionsPure);
  }

  function handleInspectCard(card) {
    if (!card) return;
    playClickSfx(soundEnabled);
    setInspectedCardUid(card.uid);
    setInspectedSnapshot(card);
  }

  function handleCloseInspect() {
    setInspectedCardUid(null);
    setInspectedSnapshot(null);
  }

  const activePage = game.activePage || "hub";
  const isOwnedInspected = Boolean(
    activeInspectedCard && game.collection.some((c) => c.uid === activeInspectedCard.uid)
  );

  return (
    <div className="game-app-shell">
      <SidebarNav
        activePage={activePage}
        onSelectPage={handleNavigate}
        hasPendingPack={hasPendingPack}
        remainingCount={remainingCards.length}
        collectionCount={game.collection.length}
        listedCount={listedCards.length}
        claimableCount={claimableMissions.length}
        luckValue={luckValue}
        currentUser={currentUser}
        sqlSyncStatus={sqlSyncStatus}
        onOpenAuthModal={() => {
          playClickSfx(soundEnabled);
          setAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        onResetGame={() => {
          playClickSfx(soundEnabled);
          setLastCraftedCard(null);
          setGame(getDefaultGame());
        }}
      />

      <div className="game-main-viewport">
        <TopHud
          activePage={activePage}
          money={game.money}
          totalCollectionValue={totalCollectionValue}
          playerPoolSummary={playerPoolSummary}
          marketDay={game.marketDay}
          message={game.message}
          soundEnabled={soundEnabled}
          currentUser={currentUser}
          onOpenAuthModal={() => {
            playClickSfx(soundEnabled);
            setAuthModalOpen(true);
          }}
          onToggleSound={handleToggleSound}
          onQuickGoStore={() => handleNavigate("store")}
        />

        <main className="game-stage-content">
          {activePage === "hub" ? (
            <HubPage
              game={game}
              photoMap={photoMap}
              selectedPack={selectedPack}
              missionSnapshot={missionSnapshot}
              claimableMissions={claimableMissions}
              hasPendingPack={hasPendingPack}
              remainingCount={remainingCards.length}
              onNavigate={handleNavigate}
              onInspectCard={handleInspectCard}
            />
          ) : null}

          {activePage === "store" ? (
            <StorePage
              game={game}
              selectedPack={selectedPack}
              hasPendingPack={hasPendingPack}
              remainingCount={remainingCards.length}
              playerPoolReady={playerPoolReady}
              playerPoolSummary={playerPoolSummary}
              onSelectPack={handleSelectPack}
              onOpenPack={handleOpenPack}
              onNavigateArena={() => handleNavigate("arena")}
            />
          ) : null}

          {activePage === "arena" ? (
            <ArenaPage
              game={game}
              photoMap={photoMap}
              selectedPack={selectedPack}
              revealingCard={revealingCard}
              walkoutCard={walkoutCard}
              walkoutStage={walkoutStage}
              canRevealNext={canRevealNext}
              playerPoolReady={playerPoolReady}
              onRevealNext={handleRevealNext}
              onRevealAll={handleRevealAll}
              onSkipWalkout={handleSkipWalkout}
              onSelectFeatured={(uid) => {
                playClickSfx(soundEnabled);
                setGame((prev) => setFeaturedCardPure(prev, uid));
              }}
              onOpenPack={handleOpenPack}
              onNavigate={handleNavigate}
              onInspectCard={handleInspectCard}
            />
          ) : null}

          {activePage === "collection" ? (
            <CollectionPage
              game={game}
              photoMap={photoMap}
              listedCards={listedCards}
              onToggleList={handleToggleList}
              onSellCard={handleSellCard}
              onQuickSellListed={handleQuickSellListed}
              onQuickSellDuplicates={handleQuickSellDuplicates}
              onInspectCard={handleInspectCard}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activePage === "market" ? (
            <MarketPage
              game={game}
              photoMap={photoMap}
              listedCards={listedCards}
              listedValue={listedValue}
              quickSaleValue={quickSaleValue}
              onBuyAiOffer={handleBuyAiOffer}
              onRunAiTick={handleRunAiTick}
              onRefreshAiMarket={handleRefreshAiMarket}
              onToggleList={handleToggleList}
              onUpdateAskPrice={handleUpdateAskPrice}
              onSellCard={handleSellCard}
              onQuickSellListed={handleQuickSellListed}
              onInspectCard={handleInspectCard}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activePage === "forge" ? (
            <ForgePage
              game={game}
              photoMap={photoMap}
              craftCounts={craftCounts}
              craftRecipeState={craftRecipeState}
              missions={missions}
              claimableMissions={claimableMissions}
              hasPendingPack={hasPendingPack}
              lastCraftedCard={lastCraftedCard}
              onCraftUpgrade={handleCraftUpgrade}
              onClaimMission={handleClaimMission}
              onClaimAllMissions={handleClaimAllMissions}
              onInspectCard={handleInspectCard}
            />
          ) : null}
        </main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {activeInspectedCard ? (
        <CardDetailModal
          card={activeInspectedCard}
          photo={photoMap[activeInspectedCard.name]}
          onClose={handleCloseInspect}
          onToggleList={isOwnedInspected ? handleToggleList : undefined}
          onSellNow={isOwnedInspected ? handleSellCard : undefined}
        />
      ) : null}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        currentGameState={game}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
