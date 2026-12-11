'use client';

import React from 'react';
import { useModal } from '@/context/ModalContext';

interface EnquireNowButtonProps {
  productName: string;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function EnquireNowButton({
  productName,
  label = 'Enquire Now',
  className = 'btn btn-accent',
  style,
}: EnquireNowButtonProps) {
  const { openQuote } = useModal();

  return (
    <button
      type="button"
      className={className}
      style={style}
      onClick={() => openQuote(productName)}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ flexShrink: 0 }}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
