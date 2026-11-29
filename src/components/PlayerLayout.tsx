import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Gamepad2,
  DoorOpen,
  History,
  Wallet,
  ReceiptText,
  ShieldCheck,
  Bell,
  UserCircle,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquare,
  X,
  ArrowLeft,
  Crown,
  Trophy,
  Users,
  Swords,
  Check,
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { useSocial } from '../lib/socialContext';
import { getStore, notifyStore, subscribeStore } from '../lib/localStore';
import { saveLocalRoomConfig } from '../lib/roomFallbackService';
import { MIN_GAME_STAKE_UGX } from '../lib/walletService';
import { BrandMark } from './BrandMark';
import { GlobalSoundToggle } from './GlobalSoundToggle';
import type { PublicRoomSummary } from '../shared/types';

const PLAYER_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/play', label: 'Play Matatu', icon: Gamepad2 },
  { to: '/rooms', label: 'Game Rooms', icon: DoorOpen },
  { to: '/friends', label: 'Friends & Online', icon: Users },
  { to: '/tournaments', label: 'Tournaments', icon: Trophy },
  { to: '/game-history', label: 'Game History', icon: History },
  { to: '/wallet', label: 'UGX Wallet', icon: Wallet },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/verification-status', label: 'ID Verification', icon: ShieldCheck },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/support', label: 'Support', icon: LifeBuoy },
];

export const PlayerLayout: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const navigate = useNavigate();
  const { firebaseUser, userDoc, playerProfile, systemSettings, logout } = useAuth();
  const {
    onlinePlayers,
    incomingFriendRequests,
    incomingPendingInvites,
    totalUnreadChats,
    openChatWith,
    openPublicTables,
    acceptPlayInvite,
    declinePlayInvite,
  } = useSocial();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [, setStoreTick] = useState(0);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeStore(() => setStoreTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notifOpen]);

  const myUid = firebaseUser?.uid || '';
  const accountNotifs = useMemo(() => {
    if (!myUid) return [];
    return [...(getStore().notifications[myUid] || [])].sort(
      (a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)
    );
  }, [myUid]);

  const unreadNotifCount = accountNotifs.filter((n) => !n.read).length;
  const totalTopNotifications =
    openPublicTables.length + incomingPendingInvites.length + unreadNotifCount;

  const handleOpenPublicTable = async (r: PublicRoomSummary) => {
    if (!myUid) return;
    const existing = getStore().rooms[r.roomId];
    await saveLocalRoomConfig({
      roomId: r.roomId,
      roomCode: r.roomCode,
      name: r.name,
      hostUid: r.hostUid,
      hostName: r.hostName,
      isPrivate: r.isPrivate,
      gameType: r.gameType || 'matatu',
      mode: r.mode,
      maxPlayers: r.maxPlayers,
      entryFeeUgx: r.entryFeeUgx || MIN_GAME_STAKE_UGX,
      playerUids: [
        ...(existing?.playerUids || [r.hostUid]),
        myUid,
      ].filter((v, i, arr) => arr.indexOf(v) === i),
      aiSeats: existing?.aiSeats || [],
      status: r.status || 'waiting',
      createdAt: r.createdAt || Date.now(),
      updatedAt: Date.now(),
    });
    setNotifOpen(false);
    navigate(`/game/${r.roomId}`);
  };

  const pendingAlerts =
    incomingFriendRequests.length + incomingPendingInvites.length + totalUnreadChats;
  const kycStatus = userDoc?.kycStatus || 'Not Submitted';
  const displayName = userDoc?.fullName || playerProfile?.displayName || 'Player';
  const initial = displayName.trim().slice(0, 1).toUpperCase() || 'M';

  return (
    <div className="min-h-screen bg-[#040806] text-white flex flex-col lg:flex-row">
      {/* Sidebar Desktop + Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 emerald-card-surface border-r border-[#D4AF37]/25 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D4AF37]/20 bg-[#02140C]/80">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandMark brandName={systemSettings.brandName} logoUrl={systemSettings.logoUrl} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden text-neutral-300 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Player Identity Card */}
        <div className="px-4 py-4 border-b border-white/10">
          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#03130B]/80 p-3 flex items-center gap-3">
            <div className="relative h-11 w-11 rounded-full border-2 border-[#D4AF37] bg-[#063B24] flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_16px_rgba(212,175,55,0.28)]">
              {playerProfile?.avatarUrl ? (
                <img
                  src={playerProfile.avatarUrl}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-base font-bold text-[#FFD76A]">{initial}</span>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#021D12] border border-[#D4AF37] flex items-center justify-center">
                <Crown className="h-2.5 w-2.5 text-[#FFD76A]" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{displayName}</p>
              <p className="text-[11px] text-[#FFD76A] font-mono-tabular truncate">
                {userDoc?.playerId || 'Registration Pending'}
              </p>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                KYC:{' '}
                <span
                  className={
                    kycStatus === 'Approved'
                      ? 'text-emerald-400 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {kycStatus}
                </span>
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {PLAYER_NAV.map((item) => {
            const Icon = item.icon;
            const isFriendsItem = item.to === '/friends';
            const isNotifItem = item.to === '/notifications';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#0A4D30] to-[#063B24]/80 text-[#FFD76A] border border-[#D4AF37]/45 shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
                      : 'text-neutral-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 text-[#D4AF37] shrink-0" />
                  <span>{item.label}</span>
                </span>
                {isFriendsItem && (
                  <span className="flex items-center gap-1.5 shrink-0">
                    {pendingAlerts > 0 && (
                      <span className="rounded-full bg-[#FFD76A] px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-black">
                        {pendingAlerts}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular font-bold text-[#9CE800]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#9CE800]" />
                      {onlinePlayers.length + 1}
                    </span>
                  </span>
                )}
                {isNotifItem && totalTopNotifications > 0 && (
                  <span className="rounded-full bg-[#9CE800] px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-black shrink-0">
                    {totalTopNotifications}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 bg-[#02120B]/70">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-neutral-300 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Public Site</span>
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 hero-arena-bg">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#D4AF37]/20 bg-[#03130C]/92 backdrop-blur-md px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open player menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#063B24]/60 text-[#FFD76A] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">{title}</h1>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Open public tables and notifications"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#9CE800]/50 bg-[#062E1C] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#FFD76A] whitespace-nowrap cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5 text-[#FFD76A]" />
                <span className="hidden md:inline">Tables &amp; Alerts</span>
                {totalTopNotifications > 0 && (
                  <span className="rounded-full bg-[#9CE800] px-1.5 py-0.2 font-mono-tabular text-[10px] font-extrabold text-black">
                    {totalTopNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(92vw,390px)] rounded-2xl border border-[#FFD76A]/60 bg-[#04140C] shadow-[0_24px_60px_rgba(0,0,0,0.92)] z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#021009]">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#FFD76A] flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5" />
                      <span>Open Tables &amp; Notifications</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                      aria-label="Close notifications popover"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="max-h-[70vh] overflow-y-auto divide-y divide-white/10">
                    {/* Open Public Tables Up Top */}
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#9CE800] flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#9CE800] animate-pulse" />
                          <span>Open Public Tables ({openPublicTables.length})</span>
                        </p>
                        <Link
                          to="/play"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-semibold text-[#FFD76A] hover:underline"
                        >
                          Lobby →
                        </Link>
                      </div>

                      {openPublicTables.length === 0 ? (
                        <p className="text-xs text-neutral-400">No open public tables right now.</p>
                      ) : (
                        <div className="space-y-2">
                          {openPublicTables.slice(0, 6).map((t) => (
                            <div
                              key={t.roomId}
                              className="rounded-xl border border-[#D4AF37]/30 bg-[#072114] px-3 py-2.5 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{t.name}</p>
                                <p className="text-[11px] font-mono-tabular text-neutral-300 truncate">
                                  <span className="capitalize">{t.gameType || 'matatu'}</span> ·{' '}
                                  {t.playerCount}/{t.maxPlayers} ·{' '}
                                  <span className="text-[#FFD76A] font-semibold">
                                    UGX {(t.entryFeeUgx || MIN_GAME_STAKE_UGX).toLocaleString()}
                                  </span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleOpenPublicTable(t)}
                                className="gold-shimmer-btn rounded-full px-3 py-1.5 text-[11px] font-extrabold shrink-0 cursor-pointer"
                              >
                                Open Table
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pending Play Requests */}
                    {incomingPendingInvites.length > 0 && (
                      <div className="p-3.5 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD76A] flex items-center gap-1.5">
                          <Swords className="h-3.5 w-3.5" />
                          <span>Play Requests ({incomingPendingInvites.length})</span>
                        </p>
                        {incomingPendingInvites.slice(0, 3).map((inv) => (
                          <div
                            key={inv.inviteId}
                            className="rounded-xl border border-[#9CE800]/35 bg-[#061A10] px-3 py-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-white truncate">{inv.fromName}</span>
                              <span className="font-mono-tabular text-[#FFD76A] font-bold shrink-0">
                                UGX {inv.entryFeeUgx.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setNotifOpen(false);
                                  void acceptPlayInvite(inv);
                                }}
                                className="gold-shimmer-btn flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                                <span>Accept &amp; Play</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void declinePlayInvite(inv.inviteId)}
                                className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:text-white cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Account Alerts */}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">
                          Recent Alerts ({unreadNotifCount} unread)
                        </p>
                        <Link
                          to="/notifications"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-semibold text-[#FFD76A] hover:underline"
                        >
                          View All →
                        </Link>
                      </div>
                      {accountNotifs.length === 0 ? (
                        <p className="text-xs text-neutral-400">No recent account alerts.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {accountNotifs.slice(0, 4).map((n) => (
                            <div
                              key={n.notificationId}
                              onClick={() => {
                                if (!n.read) {
                                  n.read = true;
                                  notifyStore();
                                }
                              }}
                              className={`rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                                n.read
                                  ? 'border-white/10 bg-white/[0.02] text-neutral-400'
                                  : 'border-[#D4AF37]/40 bg-[#072114] text-white'
                              }`}
                            >
                              <p className="font-semibold truncate">{n.title}</p>
                              <p className="text-[11px] text-neutral-300 line-clamp-2">{n.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => openChatWith()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#062E1C] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#FFD76A] whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#FFD76A]" />
              <span>Chat</span>
              {totalUnreadChats > 0 && (
                <span className="rounded-full bg-[#9CE800] px-1.5 py-0.2 text-[10px] font-extrabold text-black">
                  {totalUnreadChats}
                </span>
              )}
            </button>
            <Link
              to="/friends"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#062E1C] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#FFD76A] whitespace-nowrap"
            >
              <span className="h-2 w-2 rounded-full bg-[#9CE800]" />
              <span>{onlinePlayers.length + 1} Online</span>
              {pendingAlerts > 0 && (
                <span className="rounded-full bg-[#FFD76A] px-1.5 py-0.2 text-[10px] font-extrabold text-black">
                  {pendingAlerts}
                </span>
              )}
            </Link>
            <GlobalSoundToggle variant="compact" />
            <Link
              to="/play"
              className="gold-shimmer-btn inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="h-4 w-4" />
              <span>Play Matatu</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
