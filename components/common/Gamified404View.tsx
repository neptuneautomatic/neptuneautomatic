'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useModal } from '@/context/ModalContext';

interface VehicleEntity {
  id: number;
  x: number; // percentage 0 -> 100
  speed: number;
  kind: 'fastag' | 'vip' | 'intruder';
  label: string;
  resolved?: 'passed' | 'blocked' | 'breach' | 'delayed';
}

const VERIFIED_DESTINATIONS = [
  { title: 'Automatic Boom Barriers', url: '/products/automatic-boom-barrier/', tag: 'Access Automation', keywords: 'boom barrier gate vehicle traffic rfid' },
  { title: 'Crash-Rated Automatic Bollards', url: '/products/premium-high-security-bollards/', tag: 'Perimeter Security', keywords: 'bollard crash hvm pas68 hydraulic security' },
  { title: 'Road Blockers & Tyre Killers', url: '/products/crash-rated-barrier/', tag: 'Hostile Vehicle Mitigation', keywords: 'tyre killer tire road blocker defence defense' },
  { title: 'FASTag Smart Parking Systems', url: '/products/parking-management-solutions/', tag: 'Smart Mobility', keywords: 'parking fastag pms toll sensor guidance revenue' },
  { title: 'Turnstiles & Flap Speed Gates', url: '/products/pedestrian-entrance-control/', tag: 'Pedestrian Access', keywords: 'turnstile tripod flap swing speed gate pedestrian' },
  { title: 'Why Neptune Automatic', url: '/why-neptune/', tag: 'Company Overview', keywords: 'about company iso manufacturing history india' },
  { title: 'Knowledge Center & Engineering Blogs', url: '/blogs/', tag: 'Technical Guides', keywords: 'blog article guide whitepaper news insights' },
  { title: 'Exhibitions & Events', url: '/events/', tag: 'Upcoming Expos', keywords: 'event expo conference ifsec elecrama webinar' },
  { title: 'Contact Engineering & Regional Offices', url: '/contact/', tag: 'Inquiry & Support', keywords: 'contact support quote rfq office phone email' },
];

export default function Gamified404View() {
  const pathname = usePathname() || '/unknown-route';
  const { openSearch, openQuote } = useModal();

  // Route finder state
  const [routeQuery, setRouteQuery] = useState('');

  // Gamified Gate Controller state
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [gateOpen, setGateOpen] = useState(false);
  const [bollardUp, setBollardUp] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [clearedCount, setClearedCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);
  const [statusFeed, setStatusFeed] = useState('LANE STANDBY: Click Start Patrol to operate Neptune Gate #404.');
  const [vehicles, setVehicles] = useState<VehicleEntity[]>([]);

  // Mutable refs for 60fps loop accuracy
  const gateOpenRef = useRef(gateOpen);
  const bollardUpRef = useRef(bollardUp);
  const gameStateRef = useRef(gameState);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const livesRef = useRef(3);
  const nextIdRef = useRef(1);
  const lastSpawnRef = useRef(0);
  const logged404Ref = useRef(false);

  gateOpenRef.current = gateOpen;
  bollardUpRef.current = bollardUp;
  gameStateRef.current = gameState;

  // Log genuine 404 error once via Neptune Website Intelligence telemetry
  useEffect(() => {
    try {
      const savedBest = Number(localStorage.getItem('napl_404_best_score') || '0');
      if (!isNaN(savedBest)) setHighScore(savedBest);
    } catch {}

    if (!logged404Ref.current && typeof window !== 'undefined') {
      logged404Ref.current = true;
      const send404Event = () => {
        if (typeof window.naplTrack === 'function') {
          window.naplTrack(
            'page_not_found',
            {
              attemptedUrl: pathname,
              referrer: document.referrer || '',
              message: `404 Not Found: ${pathname}`,
              statusCode: 404,
            },
            { id: 'not-found-404', type: 'route', text: pathname }
          );
        }
      };
      // Wait briefly if WebsiteTracker effect hasn't attached naplTrack on first paint
      const t = setTimeout(send404Event, 350);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  // Suggest smart routes matching words in the broken URL path
  const smartMatches = useMemo(() => {
    const tokens = (routeQuery.trim() || pathname)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 2 && t !== 'html' && t !== 'php');

    if (tokens.length === 0) return VERIFIED_DESTINATIONS;

    const scored = VERIFIED_DESTINATIONS.map((item) => {
      const hay = `${item.title} ${item.tag} ${item.keywords} ${item.url}`.toLowerCase();
      const hits = tokens.reduce((acc, tk) => acc + (hay.includes(tk) ? 1 : 0), 0);
      return { item, hits };
    });

    const matched = scored.filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits).map((s) => s.item);
    if (routeQuery.trim()) return matched;
    return matched.length > 0
      ? [...matched, ...VERIFIED_DESTINATIONS.filter((d) => !matched.includes(d))].slice(0, 6)
      : VERIFIED_DESTINATIONS.slice(0, 6);
  }, [pathname, routeQuery]);

  const startGame = useCallback(() => {
    scoreRef.current = 0;
    streakRef.current = 0;
    livesRef.current = 3;
    lastSpawnRef.current = 0;
    nextIdRef.current = 1;
    setScore(0);
    setStreak(0);
    setLives(3);
    setClearedCount(0);
    setBlockedCount(0);
    setGateOpen(false);
    setBollardUp(false);
    setVehicles([
      { id: nextIdRef.current++, x: 4, speed: 0.44, kind: 'fastag', label: 'FASTag OK' },
    ]);
    setStatusFeed('PATROL ACTIVE: Open Boom [Space] for Green FASTag / VIP! Deploy Bollards [B] for Red Intruders!');
    setGameState('playing');
  }, []);

  const triggerBoomPulse = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    setBollardUp(false);
    setGateOpen(true);
    setTimeout(() => {
      setGateOpen(false);
    }, 950);
  }, []);

  const triggerBollardPulse = useCallback(() => {
    if (gameStateRef.current !== 'playing') return;
    setGateOpen(false);
    setBollardUp(true);
    setTimeout(() => {
      setBollardUp(false);
    }, 950);
  }, []);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current !== 'playing') return;
      if (e.target && (e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'g') {
        e.preventDefault();
        triggerBoomPulse();
      } else if (e.key.toLowerCase() === 'b' || e.key === 'ArrowDown' || e.key === 'Shift') {
        e.preventDefault();
        triggerBollardPulse();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerBoomPulse, triggerBollardPulse]);

  // 60 FPS animation frame loop while playing
  useEffect(() => {
    if (gameState !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (gameStateRef.current !== 'playing') return;
      const dt = Math.min(48, now - lastTs);
      lastTs = now;
      const stepFactor = dt / 16.67;

      // Dynamic spawn pacing scales gently with score
      const spawnInterval = Math.max(1150, 2250 - scoreRef.current * 4);
      if (now - lastSpawnRef.current >= spawnInterval) {
        lastSpawnRef.current = now;
        const r = Math.random();
        const kind: VehicleEntity['kind'] = r < 0.52 ? 'fastag' : r < 0.72 ? 'vip' : 'intruder';
        const baseSpeed = 0.38 + Math.min(0.45, scoreRef.current / 350);
        const label =
          kind === 'vip'
            ? 'VIP AMBULANCE'
            : kind === 'intruder'
            ? 'NO TAG / ROGUE'
            : 'FASTag OK';
        const newVehicle: VehicleEntity = {
          id: nextIdRef.current++,
          x: -6,
          speed: kind === 'vip' ? baseSpeed * 1.18 : baseSpeed,
          kind,
          label,
        };
        setVehicles((prev) => [...prev.filter((v) => v.x < 105), newVehicle]);
      }

      setVehicles((prev) => {
        const nextList: VehicleEntity[] = [];
        for (const v of prev) {
          const nextX = v.x + v.speed * stepFactor;
          let updated: VehicleEntity = { ...v, x: nextX };

          // Sensor checkpoint line sits at x = 68% .. 76%
          if (!v.resolved && nextX >= 68 && nextX <= 76) {
            if (v.kind === 'fastag' || v.kind === 'vip') {
              if (gateOpenRef.current && !bollardUpRef.current) {
                const multiplier = 1 + Math.floor(streakRef.current / 4);
                const pts = (v.kind === 'vip' ? 25 : 10) * multiplier;
                scoreRef.current += pts;
                streakRef.current += 1;
                setScore(scoreRef.current);
                setStreak(streakRef.current);
                setClearedCount((c) => c + 1);
                setStatusFeed(`ACCESS GRANTED (+${pts} pts · x${multiplier}): ${v.label} cleared smoothly!`);
                updated.resolved = 'passed';
              } else {
                // Barrier was closed when authorized vehicle reached gate!
                streakRef.current = 0;
                livesRef.current -= 1;
                setStreak(0);
                setLives(livesRef.current);
                setStatusFeed(`LANE DELAY (-1 Shield): Boom Barrier missed ${v.label}!`);
                updated.resolved = 'delayed';
              }
            } else {
              // Intruder! Must NOT have open gate; ideally deploy Crash Bollard
              if (bollardUpRef.current) {
                const multiplier = 1 + Math.floor(streakRef.current / 4);
                const pts = 20 * multiplier;
                scoreRef.current += pts;
                streakRef.current += 1;
                setScore(scoreRef.current);
                setStreak(streakRef.current);
                setBlockedCount((b) => b + 1);
                setStatusFeed(`HVM BOLLARD IMPACT (+${pts} pts): Stopped unauthorized vehicle!`);
                updated.resolved = 'blocked';
                updated.speed = 0.05; // arrested at bollard
              } else if (!gateOpenRef.current) {
                const pts = 10;
                scoreRef.current += pts;
                streakRef.current += 1;
                setScore(scoreRef.current);
                setStreak(streakRef.current);
                setBlockedCount((b) => b + 1);
                setStatusFeed(`GATE SECURED (+${pts} pts): Rogue vehicle held at closed boom arm.`);
                updated.resolved = 'blocked';
                updated.speed = 0.08;
              } else {
                streakRef.current = 0;
                livesRef.current -= 1;
                setStreak(0);
                setLives(livesRef.current);
                setStatusFeed(`PERIMETER BREACH (-1 Shield): Unauthorized vehicle bypassed open gate!`);
                updated.resolved = 'breach';
              }
            }
          }

          if (livesRef.current <= 0) {
            setGameState('gameover');
            setHighScore((prevBest) => {
              const best = Math.max(prevBest, scoreRef.current);
              try {
                localStorage.setItem('napl_404_best_score', String(best));
              } catch {}
              return best;
            });
          }

          // Keep on screen briefly unless already off right edge
          if (nextX < 104 && !(updated.resolved === 'blocked' && nextX > 76)) {
            nextList.push(updated);
          }
        }
        return nextList;
      });

      if (gameStateRef.current === 'playing') {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState]);

  const clearanceRank =
    score >= 300
      ? 'Chief Perimeter Architect'
      : score >= 140
      ? 'Senior Toll Operations Lead'
      : score >= 50
      ? 'FASTag Lane Specialist'
      : 'Perimeter Gate Trainee';

  return (
    <main
      style={{
        minHeight: '85vh',
        background: 'linear-gradient(180deg, #F8FAFC 0%, #EEF2FF 100%)',
        padding: '6.5rem 1.25rem 4.5rem',
        fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1140, margin: '0 auto' }}>
        {/* ================================================================
            TOP 404 DIAGNOSTIC HERO + RECOVERY ACTIONS
           ================================================================ */}
        <section
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            border: '1px solid #CBD5E1',
            boxShadow: '0 20px 50px rgba(10, 17, 40, 0.08)',
            overflow: 'hidden',
            marginBottom: '2rem',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #0A1128 0%, #01358B 72%, #1A2F6C 100%)',
              color: '#FFFFFF',
              padding: '2.75rem 2rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: '1.25rem',
            }}
          >
            <div style={{ maxWidth: 740, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: 'rgba(211, 38, 40, 0.22)',
                  border: '1px solid rgba(252, 165, 165, 0.45)',
                  color: '#FECACA',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  letterSpacing: '0.09em',
                  padding: '0.32rem 0.95rem',
                  borderRadius: 9999,
                  textTransform: 'uppercase',
                  marginBottom: '0.9rem',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#EF4444' }} />
                404 Error • Requested URL:{' '}
                <code style={{ color: '#FFFFFF', fontWeight: 700, textTransform: 'none', letterSpacing: 0 }}>
                  {pathname}
                </code>
              </div>

              <h1
                className="force-white-heading"
                style={{
                  fontSize: 'clamp(2.15rem, 4.5vw, 3.25rem)',
                  fontWeight: 800,
                  margin: '0 0 0.75rem 0',
                  lineHeight: 1.12,
                  color: '#FFFFFF',
                  WebkitTextFillColor: '#FFFFFF',
                  textAlign: 'center',
                }}
              >
                Page Not Found
              </h1>

              <p
                style={{
                  margin: '0 auto 1.4rem auto',
                  fontSize: '1.02rem',
                  color: '#E2E8F0',
                  letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                  lineHeight: 'var(--cds-body-02-line-height, 1.5)',
                  maxWidth: 640,
                  textAlign: 'center',
                }}
              >
                Oops! The page you&apos;re looking for doesn&apos;t exist or may have been moved. Please check the URL or return to our homepage to continue exploring.
              </p>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Link
                  href="/"
                  style={{
                    backgroundColor: '#D32628',
                    color: '#FFFFFF',
                    padding: '0.78rem 1.45rem',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  ← Return to Homepage
                </Link>
                <Link
                  href="/products/"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(255,255,255,0.32)',
                    color: '#FFFFFF',
                    padding: '0.78rem 1.35rem',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    textDecoration: 'none',
                  }}
                >
                  Explore Product Catalog
                </Link>
                <button
                  type="button"
                  onClick={openSearch}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#01358B',
                    border: 'none',
                    padding: '0.78rem 1.35rem',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  🔍 Search Whole Site
                </button>
                <button
                  type="button"
                  onClick={() => openQuote('404 Route Inquiry')}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#93C5FD',
                    border: '1px solid rgba(147, 197, 253, 0.45)',
                    padding: '0.78rem 1.25rem',
                    borderRadius: 10,
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  Request Proposal
                </button>
              </div>
            </div>

            {/* Centered 404 Game Telemetry Summary Strip */}
            <div
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(148, 163, 184, 0.28)',
                borderRadius: 9999,
                padding: '0.55rem 1.4rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
                justifyContent: 'center',
                fontSize: '0.8rem',
                color: '#CBD5E1',
              }}
            >
              <span><strong style={{ color: '#FFFFFF' }}>HTTP 404</strong> • Indexed: Disabled</span>
              <span style={{ opacity: 0.4 }}>|</span>
              <span style={{ color: '#56ACDD', fontWeight: 700 }}>Gate #404 Challenge Ready</span>
              <span style={{ opacity: 0.4 }}>|</span>
              <span>Personal Best: <strong style={{ color: '#FFFFFF' }}>{Math.max(highScore, score)} pts</strong></span>
            </div>
          </div>

          {/* ================================================================
              INTERACTIVE GAME: NEPTUNE FASTAG GATE CONTROLLER
             ================================================================ */}
          <div style={{ padding: '1.75rem 2rem', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                  Mini-Game: Neptune FASTag &amp; HVM Bollard Gate Controller
                </h2>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#000000' }}>
                  Let <strong>Green FASTag</strong> &amp; <strong>VIP</strong> vehicles pass (Boom Gate{' '}
                  <kbd style={{ background: '#E2E8F0', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>Space</kbd>), and block <strong>Red Rogue Vehicles</strong> (Deploy Bollard{' '}
                  <kbd style={{ background: '#E2E8F0', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>B</kbd>).
                </p>
              </div>

              {/* HUD Score Pills */}
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 8, padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                  Score: <strong style={{ color: '#01358B' }}>{score}</strong>
                </div>
                <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 8, padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                  Streak: <strong style={{ color: '#059669' }}>{streak}x</strong>
                </div>
                <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 8, padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                  Shields:{' '}
                  <strong style={{ color: lives > 1 ? '#0F172A' : '#DC2626' }}>
                    {Array.from({ length: 3 }, (_, i) => (i < lives ? '🛡' : '✕')).join(' ')}
                  </strong>
                </div>
                <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '0.35rem 0.75rem', fontSize: '0.76rem', fontWeight: 700, color: '#01358B' }}>
                  {clearanceRank}
                </div>
              </div>
            </div>

            {/* Playable Multi-Lane Tollway Arena */}
            <div
              style={{
                position: 'relative',
                height: 210,
                backgroundColor: '#0F172A',
                borderRadius: 14,
                overflow: 'hidden',
                border: '2px solid #1E293B',
                userSelect: 'none',
              }}
            >
              {/* Road markings */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 0,
                  right: 0,
                  borderTop: '3px dashed rgba(226, 232, 240, 0.25)',
                }}
              />

              {/* RFID Overhead Gantry Reader */}
              <div
                style={{
                  position: 'absolute',
                  left: '48%',
                  top: 8,
                  padding: '2px 10px',
                  borderRadius: 9999,
                  backgroundColor: 'rgba(1, 53, 139, 0.85)',
                  border: '1px solid #38BDF8',
                  color: '#E0F2FE',
                  fontSize: '0.66rem',
                  fontWeight: 700,
                }}
              >
                RFID ANTENNA ZONE
              </div>

              {/* Checkpoint Line at x = 72% */}
              <div
                style={{
                  position: 'absolute',
                  left: '72%',
                  top: 0,
                  bottom: 0,
                  width: 6,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              />

              {/* Neptune Boom Barrier Pillar + Rotating Arm */}
              <div
                style={{
                  position: 'absolute',
                  left: '72%',
                  bottom: 14,
                  width: 22,
                  height: 36,
                  backgroundColor: '#D32628',
                  borderRadius: 4,
                  border: '2px solid #FFFFFF',
                  zIndex: 5,
                }}
              >
                {/* Boom Arm */}
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    top: -2,
                    width: 8,
                    height: 122,
                    borderRadius: 4,
                    background: 'repeating-linear-gradient(0deg, #DC2626 0 12px, #FFFFFF 12px 24px)',
                    transformOrigin: 'bottom center',
                    transform: gateOpen ? 'translateY(-110px) rotate(82deg)' : 'translateY(-110px) rotate(0deg)',
                    transition: 'transform 0.16s ease-out',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.45)',
                  }}
                />
              </div>

              {/* Hydraulic Crash Bollards */}
              <div
                style={{
                  position: 'absolute',
                  left: '70%',
                  top: 34,
                  bottom: 34,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-around',
                  zIndex: 6,
                  pointerEvents: 'none',
                }}
              >
                {[0, 1, 2].map((b) => (
                  <div
                    key={b}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      backgroundColor: bollardUp ? '#F59E0B' : '#334155',
                      border: bollardUp ? '3px solid #FEF3C7' : '2px solid #475569',
                      boxShadow: bollardUp ? '0 0 14px #F59E0B' : 'none',
                      transform: bollardUp ? 'scale(1.25)' : 'scale(0.75)',
                      transition: 'all 0.14s ease',
                    }}
                  />
                ))}
              </div>

              {/* Vehicles */}
              {vehicles.map((v) => {
                const bg =
                  v.kind === 'vip'
                    ? '#2563EB'
                    : v.kind === 'intruder'
                    ? '#DC2626'
                    : '#16A34A';
                return (
                  <div
                    key={v.id}
                    style={{
                      position: 'absolute',
                      left: `${v.x}%`,
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: bg,
                      color: '#FFFFFF',
                      borderRadius: 10,
                      padding: '0.55rem 0.85rem',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      border: '2px solid rgba(255,255,255,0.85)',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.4)',
                      whiteSpace: 'nowrap',
                      opacity: v.resolved === 'delayed' || v.resolved === 'breach' ? 0.55 : 1,
                      zIndex: 4,
                    }}
                  >
                    <div>{v.kind === 'intruder' ? '⚠' : v.kind === 'vip' ? '🚑' : '🚗'} {v.label}</div>
                  </div>
                );
              })}

              {/* Idle / Game Over Overlay */}
              {gameState !== 'playing' && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(10, 17, 40, 0.82)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '1rem',
                    zIndex: 10,
                    color: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                    {gameState === 'gameover'
                      ? `Shift Complete! Score: ${score} pts (${clearanceRank})`
                      : 'Take Command of Automated Boom Gate #404'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '1rem' }}>
                    {gameState === 'gameover'
                      ? `Cleared: ${clearedCount} authorized vehicles · Blocked: ${blockedCount} intruders · Personal Best: ${Math.max(highScore, score)}`
                      : 'Open the Boom Barrier for verified FASTag & VIP vehicles. Keep bollards deployed against rogue tailgaters!'}
                  </div>
                  <button
                    type="button"
                    onClick={startGame}
                    style={{
                      backgroundColor: '#D32628',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '0.7rem 1.75rem',
                      borderRadius: 10,
                      fontSize: '0.92rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: '0 4px 16px rgba(211, 38, 40, 0.45)',
                    }}
                  >
                    {gameState === 'gameover' ? '↻ Play Shift Again' : '▶ Start Patrol Shift'}
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Controls & Telemetry Readout */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.95rem' }}>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={gameState !== 'playing'}
                  onClick={triggerBoomPulse}
                  style={{
                    backgroundColor: gateOpen ? '#16A34A' : '#01358B',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '0.65rem 1.25rem',
                    borderRadius: 8,
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: gameState === 'playing' ? 'pointer' : 'not-allowed',
                    opacity: gameState === 'playing' ? 1 : 0.6,
                  }}
                >
                  {gateOpen ? '▲ BOOM OPEN (PASSING)' : '▲ Open Boom Gate [Space]'}
                </button>
                <button
                  type="button"
                  disabled={gameState !== 'playing'}
                  onClick={triggerBollardPulse}
                  style={{
                    backgroundColor: bollardUp ? '#D97706' : '#B91C1C',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '0.65rem 1.25rem',
                    borderRadius: 8,
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: gameState === 'playing' ? 'pointer' : 'not-allowed',
                    opacity: gameState === 'playing' ? 1 : 0.6,
                  }}
                >
                  {bollardUp ? '🛡 HVM BOLLARDS RAISED!' : '🛡 Deploy Crash Bollards [B]'}
                </button>
              </div>

              <div
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: statusFeed.includes('BREACH') || statusFeed.includes('DELAY') ? '#B91C1C' : '#0F172A',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  padding: '0.45rem 0.85rem',
                  borderRadius: 8,
                }}
              >
                {statusFeed}
              </div>
            </div>
          </div>

          {/* ================================================================
              SMART ROUTE FINDER & VERIFIED CATALOG DIRECTORY
             ================================================================ */}
          <div style={{ padding: '1.75rem 2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                  Smart Route Finder &amp; Suggested Destinations
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#000000' }}>
                  Filter verified Neptune Automatic solutions or click any card to navigate immediately.
                </p>
              </div>
              <input
                type="text"
                placeholder="Filter routes (e.g. boom barrier, bollard, parking, blog)..."
                value={routeQuery}
                onChange={(e) => setRouteQuery(e.target.value)}
                style={{
                  padding: '0.55rem 0.9rem',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.84rem',
                  minWidth: 270,
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.85rem' }}>
              {smartMatches.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', padding: '1.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: 10 }}>
                  No preset route matched &quot;{routeQuery}&quot;. Try{' '}
                  <button
                    type="button"
                    onClick={openSearch}
                    style={{ background: 'none', border: 'none', color: '#01358B', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Global Site Search
                  </button>{' '}
                  or return to{' '}
                  <Link href="/products/" style={{ color: '#01358B', fontWeight: 700 }}>All Products</Link>.
                </div>
              ) : (
                smartMatches.map((dest) => (
                  <Link
                    key={dest.url}
                    href={dest.url}
                    style={{
                      display: 'block',
                      padding: '1rem 1.1rem',
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                      textDecoration: 'none',
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#01358B', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                      {dest.tag}
                    </div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.25rem' }}>
                      {dest.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: 'monospace' }}>
                      {dest.url} →
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
