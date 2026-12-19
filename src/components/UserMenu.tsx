'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { FaChevronUp, FaSignOutAlt, FaTrophy, FaUser } from 'react-icons/fa';

type UserMenuProps = {
  onSignOut: () => void;
  onNavigate: () => void;
};

export default function UserMenu({ onSignOut, onNavigate }: UserMenuProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Visitante';
  const initials = userName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'S';

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={menuRef}>
      {isOpen && (
        <div
          className="pixel-user-popover absolute bottom-[calc(100%+10px)] left-0 right-0 z-[100] p-2"
          role="menu"
          aria-label="Menu do usuário"
        >
          <div className="pixel-user-popover__heading px-3 py-2">
            <span className="pixel-eyebrow">CADERNO DO JOGADOR</span>
            <span className="block truncate text-lg font-bold">{userName}</span>
          </div>
          <Link href="/perfil" role="menuitem" className="pixel-user-menu-item" onClick={() => { setIsOpen(false); onNavigate(); }}>
            <FaUser aria-hidden="true" />
            <span>Meu perfil</span>
          </Link>
          <Link href="/conquistas" role="menuitem" className="pixel-user-menu-item" onClick={() => { setIsOpen(false); onNavigate(); }}>
            <FaTrophy aria-hidden="true" />
            <span>Conquistas</span>
            <span className="pixel-user-menu-item__spark" aria-hidden="true">✦</span>
          </Link>
          {session && (
            <button
              type="button"
              role="menuitem"
              className="pixel-user-menu-item pixel-user-menu-item--danger"
              onClick={() => {
                setIsOpen(false);
                onSignOut();
              }}
            >
              <FaSignOutAlt aria-hidden="true" />
              <span>Sair</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className={`pixel-user-trigger ${isOpen ? 'is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="pixel-user-avatar" aria-hidden="true">{initials}</span>
        <span className="min-w-0 flex-1 text-left">
          <span className="pixel-eyebrow block">PERFIL</span>
          <span className="block truncate text-lg font-bold leading-tight">{userName}</span>
        </span>
        <FaChevronUp className={`shrink-0 transition-transform ${isOpen ? '' : 'rotate-180'}`} aria-hidden="true" />
      </button>
    </div>
  );
}
