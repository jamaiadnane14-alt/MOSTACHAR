'use client';
import { Briefcase, Home, Users, User, MoreHorizontal } from 'lucide-react';

const CATEGORIES = [
  { label: 'Travail',     icon: <Briefcase size={15} strokeWidth={1.8} /> },
  { label: 'Immobilier',  icon: <Home      size={15} strokeWidth={1.8} /> },
  { label: 'Sociétés',   icon: <Users     size={15} strokeWidth={1.8} /> },
  { label: 'Famille',    icon: <User      size={15} strokeWidth={1.8} /> },
  { label: 'Plus',       icon: <MoreHorizontal size={15} strokeWidth={1.8} /> },
];

interface CategoryBarProps {
  active: number;
  onChange: (i: number) => void;
}

export default function CategoryBar({ active, onChange }: CategoryBarProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      padding: '0 14px',
      marginTop: 4,
      overflowX: 'auto',
      scrollbarWidth: 'none',
    }}
    className="category-bar"
    >
      {CATEGORIES.map((cat, i) => {
        const isActive = active === i;
        return (
          <button
            key={i}
            onClick={() => onChange(i)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 11px', borderRadius: 999,
              background: isActive ? 'rgba(22,34,54,0.85)' : 'transparent',
              border: `1px solid ${isActive ? 'rgba(201,168,76,0.3)' : 'transparent'}`,
              color: isActive ? '#e4cf8e' : '#888888',
              fontSize: 11.5, fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
              cursor: 'pointer', transition: 'all 0.25s', whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => {
              if (!isActive) {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(201,168,76,0.08)';
                el.style.color = '#e4cf8e';
              }
            }}
            onMouseLeave={e => {
              if (!isActive) {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'transparent';
                el.style.color = '#888888';
              }
            }}
          >
            {cat.icon}
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
