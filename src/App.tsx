import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Gift,
  Headphones,
  Home,
  Lock,
  Menu,
  RefreshCw,
  Search,
  Star,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPanelModal } from './components/kotipoti/AdminPanelModal';
import { AuthScreen } from './components/kotipoti/AuthScreen';
import { FreeFireTournamentPage } from './components/kotipoti/FreeFireTournamentPage';
import { GiftCodePage } from './components/kotipoti/GiftCodePage';
import { MyRewardsPage } from './components/kotipoti/MyRewardsPage';
import { VipLevelPage } from './components/kotipoti/VipLevelPage';
import { BingoLotteryPage } from './components/kotipoti/games/BingoLotteryPage';
import { CardTablePage } from './components/kotipoti/games/CardTablePage';
import { CarromGamePage } from './components/kotipoti/games/CarromGamePage';
import { CrashGamePage } from './components/kotipoti/games/CrashGamePage';
import { CrazyWheelPage } from './components/kotipoti/games/CrazyWheelPage';
import { CricketMarketsView, type CricketMatchSummary } from './components/kotipoti/games/CricketMarketsView';
import { D5Page } from './components/kotipoti/games/D5Page';
import { DragonTigerPage } from './components/kotipoti/games/DragonTigerPage';
import { FishingGamePage, type FishingVariant } from './components/kotipoti/games/FishingGamePage';
import { FreeGamesCatalogPage } from './components/kotipoti/games/FreeGamesCatalogPage';
import { InstantFlipGamePage, type FlipVariant } from './components/kotipoti/games/InstantFlipGamePage';
import { K3Page } from './components/kotipoti/games/K3Page';
import { LimboDiceGamePage, type SkillVariant } from './components/kotipoti/games/LimboDiceGamePage';
import { LudoGamePage } from './components/kotipoti/games/LudoGamePage';
import { MinesGamePage, type MinesVariant } from './components/kotipoti/games/MinesGamePage';
import { MotoRacingPage } from './components/kotipoti/games/MotoRacingPage';
import { PlinkoGamePage, type PlinkoVariant } from './components/kotipoti/games/PlinkoGamePage';
import { PokerGamePage } from './components/kotipoti/games/PokerGamePage';
import { ScratchColorGamePage, type LotteryVariant } from './components/kotipoti/games/ScratchColorGamePage';
import { SevenUpDownPage } from './components/kotipoti/games/SevenUpDownPage';
import { SlotGamePage, type SlotVariant } from './components/kotipoti/games/SlotGamePage';
import { SportsPickPage } from './components/kotipoti/games/SportsPickPage';
import { TrxWinGoPage } from './components/kotipoti/games/TrxWinGoPage';
import { VideoWinGoPage } from './components/kotipoti/games/VideoWinGoPage';
import { FeedbackPage } from './components/kotipoti/FeedbackPage';
import { BoxingKingGamePage } from './components/kotipoti/games/BoxingKingGamePage';
import { IceFishingGamePage } from './components/kotipoti/games/IceFishingGamePage';
import { MegaAceGamePage } from './components/kotipoti/games/MegaAceGamePage';
import { TradingGamePage } from './components/kotipoti/games/TradingGamePage';
import { WildBountyGamePage } from './components/kotipoti/games/WildBountyGamePage';
import { WinGoPage } from './components/kotipoti/games/WinGoPage';
import { KotipotiHomeView } from './components/kotipoti/KotipotiHomeView';
import {
  InfoModal,
  ItemDetailModal,
  KotipotiDrawer,
  SearchModal,
  type InfoModalType,
  type KotipotiRoute,
} from './components/kotipoti/KotipotiModals';
import { KotipotiProfileView } from './components/kotipoti/KotipotiProfileView';
import { KotipotiPromotionsView } from './components/kotipoti/KotipotiPromotionsView';
import { KotipotiRewardsView } from './components/kotipoti/KotipotiRewardsView';
import { KotipotiSportsView, type SportsSubTab } from './components/kotipoti/KotipotiSportsView';
import { LiveChatModal } from './components/kotipoti/LiveChatModal';
import { SplashScreen } from './components/kotipoti/SplashScreen';
import { DepositPage } from './components/kotipoti/wallet/DepositPage';
import { WalletRecordsPage } from './components/kotipoti/wallet/WalletRecordsPage';
import { WithdrawPage } from './components/kotipoti/wallet/WithdrawPage';
import { KotipotiProvider, useKotipoti } from './context/KotipotiContext';
import { KOTIPOTI_ASSETS, type KotipotiModuleItem, type PlayableGameId } from './data/kotipotiData';
import { useSportsFeed } from './hooks/useSportsFeed';
import type { SportFilter } from './services/provider';
import {
  MIN_GAME_ENTRY_DEPOSIT,
  checkGameEntryEligibility,
  computeApprovedDepositedTotal,
  hasPendingDeposit,
} from './utils/depositGate';
import { formatBdt } from './utils/kotipotiFormat';

const SLOT_VARIANTS: readonly SlotVariant[] = [
  'super-elements',
  'queen-inca',
  'caishen-fortune',
  'fortune-garuda',
  'money-coming',
  'golden-dragon',
  'mahjong-ways',
  'olympus-thunder',
  'bng-sun-egypt',
];
const MINES_VARIANTS: readonly MinesVariant[] = ['mines-classic', 'gold-vault', 'gem-hunter', 'pirate-chest'];
const PLINKO_VARIANTS: readonly PlinkoVariant[] = ['plinko-gold', 'neon-drop', 'ruby-cascade'];
const FLIP_VARIANTS: readonly FlipVariant[] = ['heads-tails', 'hi-lo-royal', 'andar-bahar'];
const FISHING_VARIANTS: readonly FishingVariant[] = [
  'happy-fishing',
  'mega-fishing',
  'ocean-king',
  'bombing-fishing',
  'golden-mermaid',
  'dragon-reef',
  'royal-shark',
];
const SKILL_VARIANTS: readonly SkillVariant[] = ['lucky-dice', 'limbo-rocket', 'royal-tower', 'penalty-kick'];
const LOTTERY_VARIANTS: readonly LotteryVariant[] = ['lucky-scratch', 'mega-roulette', 'number-keno', 'color-blast'];

function KotipotiShell() {
  const {
    stage,
    setStage,
    profile,
    isAdmin,
    walletRequests,
    transactions,
    cloudStatus,
    toastMessage,
    refreshBalance,
    recordRecent,
  } = useKotipoti();

  const [route, setRoute] = useState<KotipotiRoute>(() => {
    try {
      const saved = window.sessionStorage.getItem('kp_route') as KotipotiRoute | null;
      return saved || 'home';
    } catch {
      return 'home';
    }
  });
  const [activeGame, setActiveGame] = useState<PlayableGameId>(() => {
    try {
      const saved = window.sessionStorage.getItem('kp_active_game') as PlayableGameId | null;
      return saved || 'wingo';
    } catch {
      return 'wingo';
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem('kp_route', route);
    } catch {
      // ignore
    }
  }, [route]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem('kp_active_game', activeGame);
    } catch {
      // ignore
    }
  }, [activeGame]);
  const [sportsPickInitial, setSportsPickInitial] = useState<'all' | 'cricket' | 'football'>('all');
  const [selectedCricketMatch, setSelectedCricketMatch] = useState<CricketMatchSummary | null>(null);
  const [sportsInitialTab, setSportsInitialTab] = useState<SportsSubTab>('matches');
  const [showPromoBar, setShowPromoBar] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [selectedItem, setSelectedItem] = useState<KotipotiModuleItem | null>(null);
  const [depositGateOpen, setDepositGateOpen] = useState(false);

  const totalApprovedDeposited = useMemo(
    () => computeApprovedDepositedTotal({ walletRequests, transactions }),
    [walletRequests, transactions],
  );
  const depositEligibility = useMemo(
    () => checkGameEntryEligibility({ isAdmin, totalApprovedDeposited }),
    [isAdmin, totalApprovedDeposited],
  );
  const pendingDepositExists = useMemo(
    () => hasPendingDeposit(walletRequests),
    [walletRequests],
  );

  useEffect(() => {
    if (
      stage === 'app' &&
      profile &&
      cloudStatus !== 'syncing' &&
      !depositEligibility.allowed &&
      (route === 'games' || route === 'sports-pick' || selectedCricketMatch !== null)
    ) {
      setSelectedCricketMatch(null);
      setRoute('home');
      setDepositGateOpen(true);
    }
  }, [stage, profile, cloudStatus, depositEligibility.allowed, route, selectedCricketMatch]);

  const [sportFilter, setSportFilter] = useState<SportFilter>('all');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>('epl');
  const feed = useSportsFeed(sportFilter, selectedLeagueId);

  const handleSplashContinue = useCallback(() => {
    setStage(profile ? 'app' : 'auth');
  }, [profile, setStage]);

  function openWallet(tab: 'deposit' | 'withdraw' | 'records' = 'deposit') {
    if (tab === 'withdraw') setRoute('withdraw');
    else if (tab === 'records') setRoute('wallet-records');
    else setRoute('deposit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigate(next: KotipotiRoute) {
    if (next === 'sports') setSportsInitialTab('matches');
    else if (next === 'draw') setSportsInitialTab('draw');
    else if (next === 'architecture') setSportsInitialTab('architecture');
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenGame(gameId: PlayableGameId) {
    if (!depositEligibility.allowed) {
      setSelectedItem(null);
      setSearchOpen(false);
      setDepositGateOpen(true);
      return;
    }
    setActiveGame(gameId);
    setRoute('games');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenSportsPick(sport: 'all' | 'cricket' | 'football' = 'all') {
    if (!depositEligibility.allowed) {
      setSelectedItem(null);
      setSearchOpen(false);
      setDepositGateOpen(true);
      return;
    }
    setSportsPickInitial(sport);
    setRoute('sports-pick');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectItem(item: KotipotiModuleItem) {
    recordRecent(item.id);
    if (item.gameId) {
      handleOpenGame(item.gameId);
      return;
    }
    if (item.isSportsHub) {
      handleOpenSportsPick(item.id.includes('cricket') ? 'cricket' : item.id.includes('football') ? 'football' : 'all');
      return;
    }
    if (item.isDrawStudio) {
      handleOpenDrawStudio();
      return;
    }
    if (item.isFreeGamesCatalog) {
      handleNavigate('free-games');
      return;
    }
    if (item.isFreeFireHub) {
      handleNavigate('free-fire');
      return;
    }
    setSelectedItem(item);
  }

  function handleOpenSportsHub(tab: 'matches' | 'predictor' = 'matches') {
    setSportsInitialTab(tab);
    setRoute('sports');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenDrawStudio() {
    setSportsInitialTab('draw');
    setRoute('draw');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (stage === 'splash') {
    return (
      <>
        <SplashScreen onContinue={handleSplashContinue} />
        <AdminPanelModal />
      </>
    );
  }

  if (stage === 'auth' || !profile) {
    return (
      <>
        <AuthScreen />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </>
    );
  }

  // Dedicated standalone full-page views (Deposit, Voucher, Withdraw, Records, Aviator SkyCrash)
  if (route === 'deposit') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F4F5F7] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <DepositPage
          onBack={() => handleNavigate('home')}
          onOpenRecords={() => handleNavigate('wallet-records')}
          onOpenWithdraw={() => handleNavigate('withdraw')}
          onOpenSupport={() => setLiveChatOpen(true)}
        />
        <LiveChatModal open={liveChatOpen} onClose={() => setLiveChatOpen(false)} />
        <InfoModal type={infoModal} onClose={() => setInfoModal(null)} onSelectItem={handleSelectItem} />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'withdraw') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F4F5F7] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <WithdrawPage
          onBack={() => handleNavigate('home')}
          onOpenRecords={() => handleNavigate('wallet-records')}
          onOpenDeposit={() => handleNavigate('deposit')}
          onOpenSecurity={() => handleNavigate('security')}
          onOpenSupport={() => setLiveChatOpen(true)}
        />
        <LiveChatModal open={liveChatOpen} onClose={() => setLiveChatOpen(false)} />
        <InfoModal type={infoModal} onClose={() => setInfoModal(null)} onSelectItem={handleSelectItem} />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'wallet-records') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F4F5F7] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <WalletRecordsPage
          onBack={() => handleNavigate('home')}
          onOpenDeposit={() => handleNavigate('deposit')}
          onOpenWithdraw={() => handleNavigate('withdraw')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'feedback') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F8FAFC] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <FeedbackPage
          onBack={() => handleNavigate('profile')}
          onOpenChat={() => setLiveChatOpen(true)}
        />
        <LiveChatModal open={liveChatOpen} onClose={() => setLiveChatOpen(false)} />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'rewards') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-white shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <KotipotiRewardsView
          onBack={() => handleNavigate('home')}
          onOpenSupport={() => setLiveChatOpen(true)}
        />
        <LiveChatModal open={liveChatOpen} onClose={() => setLiveChatOpen(false)} />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'sports-pick') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F1F5F9] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <SportsPickPage
          key={sportsPickInitial}
          initialSport={sportsPickInitial}
          apiMatches={feed.matches}
          apiSourceLabel={feed.provenance?.sourceLabel ?? 'Admin Controlled'}
          onBackHome={() => handleNavigate('home')}
          onOpenWallet={() => handleNavigate('profile')}
          onOpenTelemetry={() => handleOpenSportsHub('matches')}
          onOpenCricketMarkets={(m) => setSelectedCricketMatch(m)}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'games' && activeGame === 'boxing-king') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#160B28] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <BoxingKingGamePage
          onBack={() => handleNavigate('home')}
          onDeposit={() => openWallet('deposit')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'games' && activeGame === 'mega-ace') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#062C2B] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <MegaAceGamePage
          onBack={() => handleNavigate('home')}
          onDeposit={() => openWallet('deposit')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'games' && activeGame === 'ice-fishing') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#07263A] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <IceFishingGamePage
          onBack={() => handleNavigate('home')}
          onDeposit={() => openWallet('deposit')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'games' && activeGame === 'trading-pro') {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#02050A] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <TradingGamePage
          onBack={() => handleNavigate('home')}
          onDeposit={() => openWallet('deposit')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (selectedCricketMatch) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F2F4F7] shadow-[0_0_80px_rgba(0,0,0,0.75)]">
        <CricketMarketsView
          match={selectedCricketMatch}
          onBack={() => setSelectedCricketMatch(null)}
          onOpenWallet={() => {
            setSelectedCricketMatch(null);
            openWallet('deposit');
          }}
          onOpenHistory={() => {
            setSelectedCricketMatch(null);
            handleNavigate('wallet-records');
          }}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  if (route === 'games' && (activeGame === 'crash' || activeGame === 'vip-aviator')) {
    const isVipBlue = activeGame === 'vip-aviator';
    return (
      <div className={`mx-auto min-h-screen w-full max-w-[480px] shadow-[0_0_80px_rgba(0,0,0,0.75)] ${isVipBlue ? 'bg-[#07102E]' : 'bg-[#0E0E11]'}`}>
        <CrashGamePage
          key={activeGame}
          theme={isVipBlue ? 'vip-blue' : 'classic'}
          onBackHome={() => handleNavigate('home')}
          onOpenWallet={() => openWallet('deposit')}
        />
        <AdminPanelModal />
        {toastMessage && <ToastBanner message={toastMessage} />}
      </div>
    );
  }

  const isEn = profile.language === 'en';
  const isWideView = route === 'sports' || route === 'draw' || route === 'architecture';
  const frameWidthClass = isWideView ? 'max-w-[1160px]' : 'max-w-[480px]';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#060811] text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 top-0 h-[420px] w-[420px] rounded-full bg-[#6D28D9]/18 blur-[120px]" />
        <div className="absolute -right-24 top-1/3 h-[380px] w-[380px] rounded-full bg-[#22D3EE]/12 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-[320px] w-[320px] rounded-full bg-[#F59E0B]/10 blur-[120px]" />
      </div>

      <div
        className={`relative mx-auto flex min-h-screen w-full flex-col bg-gradient-to-b from-[#0C0F1E] via-[#0F0E22] to-[#090B16] shadow-[0_0_80px_rgba(0,0,0,0.75)] transition-[max-width] duration-300 sm:border-x sm:border-white/10 ${frameWidthClass}`}
      >
        {showPromoBar && (
          <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#1D1539] via-[#241645] to-[#1A1335] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src={KOTIPOTI_ASSETS.logo}
                alt="কোটিপতি"
                className="h-7 w-7 shrink-0 rounded-lg border border-[#F59E0B]/40 object-cover"
              />
              <div className="min-w-0 leading-normal">
                <p className="truncate py-0.5 text-[11px] font-bold leading-snug text-white">
                  {isEn ? 'Download Kotipoti App' : 'কোটিপতি অ্যাপ ডাউনলোড করুন'}
                </p>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-2.5 w-2.5 fill-[#F59E0B] text-[#FDE68A]" />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInfoModal('download')}
                className="kotipoti-gold-btn whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold"
              >
                {isEn ? 'Download' : 'ডাউনলোড'}
              </button>
              <button
                type="button"
                onClick={() => setShowPromoBar(false)}
                aria-label="প্রমো বার বন্ধ করুন"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md ${
            route === 'home'
              ? 'border-emerald-400/20 bg-[#0A4D34]/95'
              : 'border-white/10 bg-[#0B0D1C]/92'
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="মেনু খুলুন"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-100"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <button type="button" onClick={() => handleNavigate('home')} className="flex min-w-0 items-center gap-1.5">
                <img
                  src={KOTIPOTI_ASSETS.logo}
                  alt="কোটিপতি"
                  className="h-8 w-8 shrink-0 rounded-lg border border-[#F59E0B]/40 object-cover"
                />
                <span className="kotipoti-gold-text hidden truncate text-base font-bold sm:inline">
                  কোটিপতি
                </span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => void refreshBalance()}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-black/40 px-2.5 text-[11px] font-bold text-white sm:text-xs"
              >
                <span className="font-mono-num text-[#FDE68A]">
                  {formatBdt(profile.demoBalance)}
                </span>
                <RefreshCw className="h-3 w-3 text-[#22D3EE]" />
              </button>

              <button
                type="button"
                onClick={() => openWallet('deposit')}
                className="kotipoti-gold-btn h-8 whitespace-nowrap rounded-full px-3 text-[11px] font-bold sm:text-xs"
              >
                {isEn ? 'Deposit' : 'জমা'}
              </button>

              <button
                type="button"
                onClick={() => setLiveChatOpen(true)}
                aria-label="লাইভ চ্যাট সাপোর্ট"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/35 bg-[#0F2A3D]/80 text-[#22D3EE] transition-colors hover:bg-[#173A54]"
              >
                <Headphones className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="অনুসন্ধান"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 pt-4 pb-28 sm:px-5">
          {route === 'home' && (
            <ErrorBoundary title="হোম স্ক্রিন লোড করতে সমস্যা হয়েছে">
              <KotipotiHomeView
                matches={feed.matches}
                onSelectItem={handleSelectItem}
                onOpenGame={handleOpenGame}
                onOpenSportsHub={() => handleOpenSportsPick('all')}
                onOpenDrawStudio={handleOpenDrawStudio}
                onOpenWallet={() => openWallet('deposit')}
                onOpenWithdraw={() => openWallet('withdraw')}
                onOpenRewards={() => handleNavigate('rewards')}
                onOpenMyRewards={() => handleNavigate('my-rewards')}
                onOpenPromotions={() => handleNavigate('promotions')}
              />
            </ErrorBoundary>
          )}

          {route === 'games' && (
            <ErrorBoundary title="গেম লোড করতে সমস্যা হয়েছে">
              {activeGame === 'wingo' && (
                <WinGoPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'trx-wingo' && (
                <TrxWinGoPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'moto-racing' && (
                <MotoRacingPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'video-wingo' && (
                <VideoWinGoPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'ludo-boss' && (
                <LudoGamePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'carrom-challenge' && (
                <CarromGamePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'd5' && (
                <D5Page onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'k3' && (
                <K3Page onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {SLOT_VARIANTS.includes(activeGame as SlotVariant) && (
                <SlotGamePage
                  key={activeGame}
                  variant={activeGame as SlotVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {MINES_VARIANTS.includes(activeGame as MinesVariant) && (
                <MinesGamePage
                  key={activeGame}
                  variant={activeGame as MinesVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {PLINKO_VARIANTS.includes(activeGame as PlinkoVariant) && (
                <PlinkoGamePage
                  key={activeGame}
                  variant={activeGame as PlinkoVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {FLIP_VARIANTS.includes(activeGame as FlipVariant) && (
                <InstantFlipGamePage
                  key={activeGame}
                  variant={activeGame as FlipVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {SKILL_VARIANTS.includes(activeGame as SkillVariant) && (
                <LimboDiceGamePage
                  key={activeGame}
                  variant={activeGame as SkillVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {LOTTERY_VARIANTS.includes(activeGame as LotteryVariant) && (
                <ScratchColorGamePage
                  key={activeGame}
                  variant={activeGame as LotteryVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {activeGame === 'seven-up-down' && (
                <SevenUpDownPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'dragon-tiger' && (
                <DragonTigerPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {FISHING_VARIANTS.includes(activeGame as FishingVariant) && (
                <FishingGamePage
                  key={activeGame}
                  variant={activeGame as FishingVariant}
                  onBackHome={() => handleNavigate('home')}
                  onOpenWallet={() => openWallet('deposit')}
                />
              )}
              {activeGame === 'texas-poker' && (
                <PokerGamePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'bingo-lottery' && (
                <BingoLotteryPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'crash' && (
                <CrashGamePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'crazy-wheel' && (
                <CrazyWheelPage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'wild-bounty' && (
                <WildBountyGamePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
              {activeGame === 'player-banker' && (
                <CardTablePage onBackHome={() => handleNavigate('home')} onOpenWallet={() => openWallet('deposit')} />
              )}
            </ErrorBoundary>
          )}

          {route === 'free-games' && (
            <ErrorBoundary title="ফ্রি PC গেমস ক্যাটালগ লোড করতে সমস্যা হয়েছে">
              <FreeGamesCatalogPage onBackHome={() => handleNavigate('home')} />
            </ErrorBoundary>
          )}

          {route === 'promotions' && (
            <ErrorBoundary title="ইভেন্ট লোড করতে সমস্যা হয়েছে">
              <KotipotiPromotionsView
                onOpenGame={handleOpenGame}
                onOpenSports={() => handleOpenSportsPick('all')}
                onOpenWallet={() => openWallet('deposit')}
                onOpenRewards={() => handleNavigate('rewards')}
              />
            </ErrorBoundary>
          )}

          {route === 'free-fire' && (
            <ErrorBoundary title="ফ্রি ফায়ার টুর্নামেন্ট লোড করতে সমস্যা হয়েছে">
              <FreeFireTournamentPage onBackHome={() => handleNavigate('home')} />
            </ErrorBoundary>
          )}

          {route === 'gift-code' && (
            <ErrorBoundary title="গিফট কোড পেজ লোড করতে সমস্যা হয়েছে">
              <GiftCodePage onBack={() => handleNavigate('profile')} />
            </ErrorBoundary>
          )}

          {route === 'vip' && (
            <ErrorBoundary title="VIP লেভেল পেজ লোড করতে সমস্যা হয়েছে">
              <VipLevelPage onBack={() => handleNavigate('profile')} />
            </ErrorBoundary>
          )}

          {route === 'my-rewards' && (
            <ErrorBoundary title="আমার পুরস্কার পেজ লোড করতে সমস্যা হয়েছে">
              <MyRewardsPage
                onBack={() => handleNavigate('home')}
                onOpenVip={() => handleNavigate('vip')}
                onOpenInvite={() => handleNavigate('rewards')}
                onOpenGiftCode={() => handleNavigate('gift-code')}
                onOpenSupport={() => setLiveChatOpen(true)}
              />
            </ErrorBoundary>
          )}

          {(route === 'profile' || route === 'security') && (
            <ErrorBoundary title="সদস্য সেন্টার লোড করতে সমস্যা হয়েছে">
              <KotipotiProfileView
                key={route}
                initialSection={route === 'security' ? 'security' : 'center'}
                onOpenWallet={openWallet}
                onNavigateRewards={() => handleNavigate('rewards')}
                onOpenVip={() => handleNavigate('vip')}
                onOpenMyRewards={() => handleNavigate('my-rewards')}
                onOpenGiftCode={() => handleNavigate('gift-code')}
                onOpenFreeFire={() => handleNavigate('free-fire')}
                onOpenSupport={() => setLiveChatOpen(true)}
                onOpenFeedback={() => handleNavigate('feedback')}
                onOpenFaq={() => setInfoModal('faq')}
                onOpenDownload={() => setInfoModal('download')}
              />
            </ErrorBoundary>
          )}

          {isWideView && (
            <KotipotiSportsView
              key={sportsInitialTab}
              feed={feed}
              sportFilter={sportFilter}
              onSportFilterChange={setSportFilter}
              selectedLeagueId={selectedLeagueId}
              onLeagueChange={setSelectedLeagueId}
              initialTab={sportsInitialTab}
              onBackHome={() => handleNavigate('home')}
            />
          )}
        </main>

        <nav
          aria-label="প্রধান নেভিগেশন"
          className={`fixed bottom-0 left-1/2 z-30 w-full -translate-x-1/2 border-t backdrop-blur-lg transition-[max-width] duration-300 ${frameWidthClass} ${
            route === 'home'
              ? 'border-emerald-400/20 bg-[#032318]/96'
              : 'border-white/12 bg-[#0B0D1D]/95'
          }`}
        >
          <div className="relative grid h-[68px] grid-cols-5 items-center px-1">
            <BottomNavButton
              active={route === 'home' || route === 'games' || isWideView}
              label={isEn ? 'Home' : 'হোম'}
              onClick={() => handleNavigate('home')}
              icon={<Home className="h-5 w-5" />}
            />
            <BottomNavButton
              active={route === 'promotions'}
              label={isEn ? 'Events' : 'ইভেন্ট'}
              onClick={() => handleNavigate('promotions')}
              icon={<Gift className="h-5 w-5" />}
            />
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => openWallet('deposit')}
                aria-label="জমা ও উত্তোলন ওয়ালেট খুলুন"
                className="relative -mt-7 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FDE68A] bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] text-2xl font-extrabold text-[#090B16] shadow-[0_8px_28px_rgba(245,158,11,0.5)] transition-transform hover:scale-105 active:scale-95"
              >
                ৳
              </button>
            </div>
            <BottomNavButton
              active={false}
              label={isEn ? 'Invite' : 'আমন্ত্রণ'}
              onClick={() => handleNavigate('rewards')}
              icon={<Trophy className="h-5 w-5" />}
            />
            <BottomNavButton
              active={route === 'profile' || route === 'security'}
              label={isEn ? 'Account' : 'একাউন্ট'}
              onClick={() => handleNavigate('profile')}
              icon={<Users className="h-5 w-5" />}
            />
          </div>
        </nav>
      </div>

      <KotipotiDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={handleNavigate}
        onOpenWallet={openWallet}
        onOpenInfo={(t) => setInfoModal(t)}
        onOpenLiveChat={() => setLiveChatOpen(true)}
      />

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onOpenGame={handleOpenGame}
        onOpenSportsHub={() => handleOpenSportsHub('matches')}
        onOpenDrawStudio={handleOpenDrawStudio}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectItem={handleSelectItem}
      />

      <InfoModal
        type={infoModal}
        onClose={() => setInfoModal(null)}
        onSelectItem={handleSelectItem}
      />

      <LiveChatModal open={liveChatOpen} onClose={() => setLiveChatOpen(false)} />

      <AdminPanelModal />

      {depositGateOpen && (
        <DepositGateModal
          totalDeposited={totalApprovedDeposited}
          minDeposit={MIN_GAME_ENTRY_DEPOSIT}
          pendingExists={pendingDepositExists}
          onClose={() => setDepositGateOpen(false)}
          onDeposit={() => {
            setDepositGateOpen(false);
            openWallet('deposit');
          }}
        />
      )}

      {toastMessage && <ToastBanner message={toastMessage} />}
    </div>
  );
}

function BottomNavButton({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
        active ? 'text-[#FDE68A]' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      {icon}
      <span className="whitespace-nowrap text-[10px] font-bold">{label}</span>
    </button>
  );
}

function DepositGateModal({
  totalDeposited,
  minDeposit,
  pendingExists,
  onClose,
  onDeposit,
}: {
  totalDeposited: number;
  minDeposit: number;
  pendingExists: boolean;
  onClose: () => void;
  onDeposit: () => void;
}) {
  const pct = Math.min(100, Math.round((Math.max(0, totalDeposited) / Math.max(1, minDeposit)) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deposit-gate-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[360px] rounded-3xl border border-[#F59E0B]/40 bg-gradient-to-b from-[#1B1638] via-[#13102B] to-[#0D0A1F] p-5 text-center text-white shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FDE68A]/50 bg-gradient-to-br from-[#F59E0B]/30 to-[#B45309]/30 text-[#FDE68A] shadow-[0_0_28px_rgba(245,158,11,0.35)]">
          <Lock className="h-7 w-7" aria-hidden="true" />
        </div>

        <h2 id="deposit-gate-title" className="text-lg font-extrabold text-[#FDE68A]">
          গেম শুরু করতে ডিপোজিট প্রয়োজন
        </h2>

        <p className="mt-2 text-balance text-sm leading-relaxed text-slate-200">
          অনুগ্রহ পূর্বক সর্বনিম্ন ১০০ টাকা ডিপোজিট করে গেম শুরু করুন।
        </p>

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">বর্তমান অনুমোদিত ডিপোজিট</span>
            <span className="font-mono-num font-bold text-[#FDE68A]">
              ৳{totalDeposited} / ৳{minDeposit}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FDE68A] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          {pendingExists && (
            <p className="mt-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] leading-snug text-amber-200">
              আপনার একটি ডিপোজিট রিকোয়েস্ট অনুমোদনের অপেক্ষায় আছে।
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onDeposit}
            className="kotipoti-gold-btn flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            এখনই ডিপোজিট করুন
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-slate-200 transition-colors hover:bg-white/10"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}

function ToastBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-16 z-[80] max-w-[90vw] -translate-x-1/2 rounded-full border border-[#FDE68A]/45 bg-[#151133]/95 px-4 py-2 text-center text-xs font-semibold text-[#FDE68A] shadow-2xl backdrop-blur-md"
    >
      {message}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary title="কোটিপতি অ্যাপ লোড করতে সমস্যা হয়েছে">
      <KotipotiProvider>
        <KotipotiShell />
      </KotipotiProvider>
    </ErrorBoundary>
  );
}
