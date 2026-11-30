import React from 'react';
import { useAuth } from '../lib/authContext';
import { PublicLayout } from '../components/PublicLayout';
import { PlayerLayout } from '../components/PlayerLayout';
import { PublicRoomsAndSoundsBoard } from '../components/PublicRoomsAndSoundsBoard';

export const PublicRoomsPage: React.FC = () => {
  const { firebaseUser } = useAuth();

  if (firebaseUser?.emailVerified) {
    return (
      <PlayerLayout title="Public Game Rooms & Sounds">
        <PublicRoomsAndSoundsBoard />
      </PlayerLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 py-8">
        <PublicRoomsAndSoundsBoard />
      </div>
    </PublicLayout>
  );
};
