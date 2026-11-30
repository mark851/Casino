import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  DoorOpen,
  Gamepad2,
  LogIn,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../lib/authContext';
import { useSocial } from '../lib/socialContext';
import { getStore } from '../lib/localStore';
import { saveLocalRoomConfig } from '../lib/roomFallbackService';
import { MIN_GAME_STAKE_UGX } from '../lib/walletService';
import { GlobalSoundToggle } from './GlobalSoundToggle';
import { FUNNY_SOUND_CLIPS, soundFx, type SoundEffectId } from '../utils/sound';
import type { PublicRoomSummary, TableGameType } from '../shared/types';

const GAME_BADGE_LABELS: Record<TableGameType, string> = {
  matatu: 'Matatu',
  ludo: 'Ludo Master',
  chess: 'Chess',
  drafts: 'Drafts',
};

interface PublicRoomsAndSoundsBoardProps {
  compact?: boolean;
}

export const PublicRoomsAndSoundsBoard: React.FC<PublicRoomsAndSoundsBoardProps> = ({
  compact = false,
}) => {
  const navigate = useNavigate();
  const { firebaseUser, isApprovedPlayer, signInDemoPlayer } = useAuth();
  const { openPublicTables, refreshSocial } = useSocial();

  const [gameFilter, setGameFilter] = useState<'all' | TableGameType>('all');
  const [busyRoomId, setBusyRoomId] = useState<string | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [activeSoundId, setActiveSoundId] = useState<SoundEffectId | null>(null);

  const filteredRooms = useMemo(() => {
    if (gameFilter === 'all') return openPublicTables;
    return openPublicTables.filter((r) => (r.gameType || 'matatu') === gameFilter);
  }, [openPublicTables, gameFilter]);

  const displayedRooms = compact ? filteredRooms.slice(0, 6) : filteredRooms;

  const enterRoom = async (room: PublicRoomSummary, activeUid: string) => {
    const existing = getStore().rooms[room.roomId];
    await saveLocalRoomConfig({
      roomId: room.roomId,
      roomCode: room.roomCode,
      name: room.name,
      hostUid: room.hostUid,
      hostName: room.hostName,
      isPrivate: room.isPrivate,
      gameType: room.gameType || 'matatu',
      mode: room.mode,
      maxPlayers: room.maxPlayers,
      entryFeeUgx: room.entryFeeUgx || MIN_GAME_STAKE_UGX,
      playerUids: [
        ...(existing?.playerUids || [room.hostUid]),
        activeUid,
      ].filter((v, i, arr) => arr.indexOf(v) === i),
      aiSeats: existing?.aiSeats || [],
      status: room.status || 'waiting',
      createdAt: room.createdAt || Date.now(),
      updatedAt: Date.now(),
    });
    navigate(`/game/${room.roomId}`);
  };

  const handleJoinRoom = async (room: PublicRoomSummary) => {
    setNotice('');
    if (!firebaseUser) {
      setDemoBusy(true);
      setBusyRoomId(room.roomId);
      try {
        const demoUser = await signInDemoPlayer();
        await enterRoom(room, demoUser.uid);
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Sign in to enter this table.');
      } finally {
        setDemoBusy(false);
        setBusyRoomId(null);
      }
      return;
    }

    if (!isApprovedPlayer) {
      navigate('/verification-status');
      return;
    }

    setBusyRoomId(room.roomId);
    try {
      await enterRoom(room, firebaseUser.uid);
    } finally {
      setBusyRoomId(null);
    }
  };

  const handlePlaySound = (id: SoundEffectId) => {
    if (soundFx.isMuted()) {
      soundFx.setMuted(false);
    }
    setActiveSoundId(id);
    soundFx.play(id);
    window.setTimeout(() => {
      setActiveSoundId((prev) => (prev === id ? null : prev));
    }, 650);
  };

  return (
    <div className="space-y-5">
      {/* Available Public Game Rooms Panel */}
      <div className="emerald-card-surface rounded-2xl border-2 border-[#9CE800]/45 p-5 sm:p-6 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.7)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#9CE800] animate-pulse shrink-0" />
              <DoorOpen className="h-5 w-5 text-[#FFD76A]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Available Public Game Rooms
              </h2>
              <span className="rounded-full bg-[#9CE800] px-2.5 py-0.5 font-mono-tabular text-[11px] font-extrabold text-black">
                {openPublicTables.length} Live
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-300">
              Live public tables open right now across Ugandan Matatu, Ludo Master, Kampala Chess, and Uganda Drafts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshSocial()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#062E1C] px-3.5 py-1.5 text-xs font-semibold text-[#FFD76A] hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
            <Link
              to={firebaseUser ? '/play' : '/rooms'}
              className="gold-shimmer-btn inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold whitespace-nowrap"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{firebaseUser ? 'Open Full Lobby' : 'All Public Rooms'}</span>
            </Link>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/10 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all' as const, label: `All (${openPublicTables.length})` },
                { id: 'matatu' as const, label: 'Matatu' },
                { id: 'ludo' as const, label: 'Ludo' },
                { id: 'chess' as const, label: 'Chess' },
                { id: 'drafts' as const, label: 'Drafts' },
              ]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGameFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                  gameFilter === tab.id
                    ? 'bg-[#D4AF37] text-[#050806]'
                    : 'border border-white/15 bg-[#04120B] text-neutral-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!firebaseUser && (
            <div className="flex items-center gap-2 text-[11px] text-neutral-300">
              <LogIn className="h-3.5 w-3.5 text-[#FFD76A]" />
              <span>Click any table to preview &amp; join with 1-click Demo or your account</span>
            </div>
          )}
          {firebaseUser && !isApprovedPlayer && (
            <Link
              to="/verification-status"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 hover:underline"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Complete ID Verification to Enter Stakes →</span>
            </Link>
          )}
        </div>

        {notice && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-950/50 px-4 py-2.5 text-xs text-amber-200">
            {notice}
          </div>
        )}

        {displayedRooms.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#04140C] p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-white">No public tables match this filter right now</p>
            <p className="text-xs text-neutral-400">
              Switch to &ldquo;All&rdquo; or create a fresh public table inside the Play Lobby.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {displayedRooms.map((r) => (
              <div
                key={r.roomId}
                className="rounded-xl border border-[#D4AF37]/35 bg-[#04140C] p-4 flex flex-col justify-between gap-3 hover:border-[#FFD76A] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{r.name}</p>
                      <p className="text-[11px] text-neutral-400 truncate">
                        Host: <span className="text-neutral-200 font-medium">{r.hostName}</span>
                      </p>
                    </div>
                    <span className="rounded-md border border-[#D4AF37]/45 bg-[#072617] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#FFD76A] shrink-0">
                      {r.roomCode}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-300 pt-1">
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-[#9CE800]">
                      {GAME_BADGE_LABELS[r.gameType || 'matatu']}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular">
                      <Users className="h-3.5 w-3.5 text-[#FFD76A]" />
                      {r.playerCount}/{r.maxPlayers} Seats
                    </span>
                    <span className="font-mono-tabular font-bold text-[#FFD76A] ml-auto">
                      UGX {(r.entryFeeUgx || MIN_GAME_STAKE_UGX).toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyRoomId === r.roomId || demoBusy}
                  onClick={() => void handleJoinRoom(r)}
                  className="gold-shimmer-btn w-full rounded-full py-2 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {busyRoomId === r.roomId
                    ? 'Opening Table…'
                    : firebaseUser
                    ? isApprovedPlayer
                      ? 'Open Table'
                      : 'Verify & Enter Table'
                    : 'Enter Public Room'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Website Sounds & TikTok Meme Soundboard */}
      <div className="emerald-card-surface rounded-2xl border border-[#D4AF37]/35 p-5 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-[#FFD76A]" />
              <span>Arena Audio &amp; TikTok Reaction Sounds</span>
              <Sparkles className="h-4 w-4 text-[#9CE800]" />
            </h3>
            <p className="text-xs text-neutral-300">
              Tap any sound clip below to preview the real TikTok funny sound effects active across Matatu &amp; arena tables.
            </p>
          </div>
          <GlobalSoundToggle variant="pill" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FUNNY_SOUND_CLIPS.map((clip) => {
            const playing = activeSoundId === clip.id;
            return (
              <button
                key={clip.id}
                type="button"
                onClick={() => handlePlaySound(clip.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  playing
                    ? 'border-[#9CE800] bg-[#0B4A2B] text-[#9CE800] shadow-[0_0_16px_rgba(156,232,0,0.35)]'
                    : 'border-[#D4AF37]/35 bg-[#04140C] text-neutral-100 hover:border-[#FFD76A] hover:bg-[#082A1A]'
                }`}
              >
                {clip.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
