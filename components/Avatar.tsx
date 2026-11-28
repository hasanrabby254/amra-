'use client';

import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  photoURL?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-2xl',
};

export function Avatar({ name, photoURL, size = 'md', className = '' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || 'আ').trim().charAt(0).toUpperCase();
  const showImage = Boolean(photoURL) && !imgFailed;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-[#E9E1D2] dark:bg-[#2B302C] text-[#0F6E65] dark:text-[#2DD4BF] font-semibold flex items-center justify-center border border-[#E5DEC9] dark:border-[#2F3431] ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={photoURL}
          alt={name || 'প্রোফাইল ছবি'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </div>
  );
}
