import React from 'react';
import { AVATAR_COLORS, StudentProfile, initialsOf } from '../../auth/authStore';

const SIZES = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-14 h-14 text-base',
  lg: 'w-28 h-28 text-3xl',
};

export const UserAvatar: React.FC<{ user: StudentProfile; size?: keyof typeof SIZES; className?: string }> = ({ user, size = 'sm', className = '' }) =>
  user.avatar ? (
    <img src={user.avatar} alt="" className={`${SIZES[size]} rounded-full object-cover ring-2 ring-ds-border ${className}`} />
  ) : (
    <span
      className={`${SIZES[size]} rounded-full bg-gradient-to-br ${AVATAR_COLORS[user.color] ?? AVATAR_COLORS[0]} flex items-center justify-center font-bold text-white ring-2 ring-ds-border select-none ${className}`}
      aria-hidden="true"
    >
      {initialsOf(user)}
    </span>
  );
