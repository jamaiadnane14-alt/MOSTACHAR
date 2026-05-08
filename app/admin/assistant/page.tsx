'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback } from 'react';
import { Bot, Search, Calendar, History, Sparkles, X, MessageSquare } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';

function getPromptGroups() {
  return [
    {
      title: 'Priorités',
      icon: <Sparkles size={16} />,
      prompts: [
        'Quels utilisateurs ont besoin d\'un suivi urgent aujourd\'hui ?',
        'Donne-moi les 5 risques clients les plus prioritaires.',
      ],
    },
    {
      title: 'Gestion',
      icon: <Calendar size={16} />,
      prompts: [
        'Propose un plan d\'appointments pour les dossiers en attente.',
        'Quels dossiers doivent passer en status "in_review" ?',
      ],
    },
    {
      title: 'Business',
      icon: <History size={16} />,
      prompts: ['Fais un résumé business (activité, charge, signaux) de la semaine.'],
    },
  ];
}

interface AssistantLogRow {
  id: string;
  user_id: string | null;
  query: string;
  response: string;
  actions: AssistantAction[];
  created_at: string;
}

interface ClientLite {
  id: string;
  full_name: string | null;
  email: string | null;
}

interface AssistantMeta {
  provider?: string;
  model?: string;
  remindersCreated?: number;
}

interface AssistantAction {
  title: string;
  reminder_at?: string | null;
  [key: string]: unknown;
}

export default function AssistantPage() {
  const [query, setQuery] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [clientMatches, setClientMatches] = useState<ClientLite[]>([]);

  const [response, setResponse] = useState('');
  const [actions, setActions] = useState<AssistantAction[]>([]);
  const [responseMeta, setResponseMeta] = useState<AssistantMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [logs, setLogs] = useState<AssistantLogRow[]>([]);
  const [clientDirectory, setClientDirectory] = useState<Record<string, ClientLite>>({});
  const [showHistory, setShowHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    const db = getBrowserClient();
    const { data: logsData, error: logsError } = await db
      .from('assistant_user_logs')
      .select('id, user_id, query, response, actions, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    const nextLogs = !logsError ? ((logsData ?? []) as AssistantLogRow[]) : [];
    setLogs(nextLogs);

    const userIds = new Set<string>();
    for (const row of nextLogs) if (row.user_id) userIds.add(row.user_id);

    if (userIds.size > 0) {
      const { data: usersData } = await db.from('profiles').select('id, full_name, email').in('id', Array.from(userIds));
      if (usersData) {
        setClientDirectory(prev => {
          const next = { ...prev };
          for (const row of usersData as ClientLite[]) next[row.id] = row;
          return next;
        });
      }
    }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    const term = clientSearch.trim();
    if (term.length < 2 || targetUserId) { setClientMatches([]); return; }
    const timer = setTimeout(async () => {
      const { data } = await getBrowserClient()
        .from('profiles')
        .select('id, full_name, email')
        .eq('role', 'client')
        .or(`full_name.ilike.%${term}%,email.ilike.%${term}%`)
        .limit(5);
      setClientMatches((data ?? []) as ClientLite[]);
    }, 300);
    return () => clearTimeout(timer);
  }, [clientSearch, targetUserId]);

  const handleAsk = async () => {
    if (!query.trim() || loading) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, targetUserId, persist: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur assistant');
      setResponse(data.response);
      setActions(Array.isArray(data.actions) ? (data.actions as AssistantAction[]) : []);
      setResponseMeta(data.meta || null);
      loadHistory();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur assistant');
    } finally { setLoading(false); }
  };

  const selectLog = (log: AssistantLogRow) => {
    setQuery(log.query);
    setResponse(log.response);
    setActions(log.actions || []);
    setTargetUserId(log.user_id || '');
    if (log.user_id && clientDirectory[log.user_id]) {
        setClientSearch(clientDirectory[log.user_id].full_name || '');
    }
    setShowHistory(false);
  };

  return (
    <AppShell>
      <div style={{ display: 'flex', height: '100%', overflow: 'hidden', position: 'relative', transformStyle: 'preserve-3d', perspective: '1200px' }}>
        
        {/* Main Content Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 48px', transformStyle: 'preserve-3d' }} className="chat-scroll">
          <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32, transformStyle: 'preserve-3d' }}>
            
            {/* Header section */}
            <motion.div 
              variants={fadeUp}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', transform: 'translateZ(40px)' }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <motion.div 
                    animate={{ rotateZ: [0, 5, -5, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(30, 58, 138, 0.08)', display: 'grid', placeItems: 'center', border: '1px solid rgba(30, 58, 138, 0.15)', boxShadow: '0 8px 24px rgba(30,58,138,0.1)' }}
                  >
                    <Bot size={28} color="#1e3a8a" />
                  </motion.div>
                  <AnimatedTitle text="Assistant Cockpit" style={{ fontSize: '2.5rem', fontFamily: "'Playfair Display', serif", fontWeight: 700, color: '#1e293b' }} />
                </div>
                <p style={{ color: 'rgba(30, 58, 138, 0.6)', marginTop: 12, fontSize: 16, fontFamily: "'DM Sans', sans-serif" }}>Intelligence augmentée & orchestration opérationnelle.</p>
              </div>
              
              <motion.button 
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowHistory(true)} 
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', borderRadius: 12, background: '#fff', border: '1px solid rgba(0,0,0,0.06)', color: '#1e3a8a', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 10px 25px rgba(0,0,0,0.04)' }}
              >
                <History size={18} /> Historique global
              </motion.button>
            </motion.div>

            {/* Spatial Input Card */}
            <motion.div 
              variants={fadeUp}
              whileHover={{ rotateX: 1, rotateY: -0.5 }}
              style={{ 
                background: 'rgba(255, 255, 255, 0.8)', 
                backdropFilter: 'blur(30px)', 
                borderRadius: 32, 
                border: '1px solid rgba(255,255,255,0.4)', 
                padding: 32, 
                boxShadow: '0 40px 100px rgba(0,0,0,0.06)',
                transformStyle: 'preserve-3d',
                transform: 'translateZ(20px)'
              }}
            >
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 28, transform: 'translateZ(10px)' }}>
                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', color: '#1e3a8a', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Périmètre d&apos;analyse</label>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'rgba(0,0,0,0.2)' }} />
                    <input 
                        value={clientSearch} 
                        onChange={e => { setClientSearch(e.target.value); if (targetUserId) setTargetUserId(''); }} 
                        placeholder="Rechercher un dossier client..." 
                        style={{ width: '100%', padding: '14px 16px 14px 44px', background: '#fff', border: '1px solid rgba(0,0,0,0.05)', borderRadius: 14, color: '#1e293b', fontSize: 15, outline: 'none', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }} 
                    />
                    {targetUserId && <X size={16} onClick={() => { setTargetUserId(''); setClientSearch(''); }} style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', color: '#c9a84c', cursor: 'pointer' }} />}
                  </div>
                  
                  {/* Dropdown results */}
                  <AnimatePresence>
                    {clientMatches.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: -10, rotateX: -20 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: -10 }} 
                          style={{ position: 'absolute', top: '105%', left: 0, right: 0, zIndex: 50, background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}
                        >
                            {clientMatches.map(c => (
                                <div key={c.id} onClick={() => { setTargetUserId(c.id); setClientSearch(c.full_name || ''); setClientMatches([]); }} style={{ padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid rgba(0,0,0,0.04)', color: '#1e293b', fontSize: 14, transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(30, 58, 138, 0.04)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <div style={{ fontWeight: 700 }}>{c.full_name}</div>
                                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{c.email}</div>
                                </div>
                            ))}
                        </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                <div>
                  <label style={{ display: 'block', color: '#1e3a8a', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Mode de traitement IA</label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {['Standard', 'Audit', 'Stratégique'].map(m => (
                        <button key={m} style={{ flex: 1, padding: '14px', borderRadius: 14, background: m === 'Standard' ? 'rgba(30, 58, 138, 0.08)' : 'rgba(0,0,0,0.02)', border: `1px solid ${m === 'Standard' ? '#1e3a8a' : 'rgba(0,0,0,0.05)'}`, color: m === 'Standard' ? '#1e3a8a' : '#94a3b8', fontSize: 14, fontWeight: 700, transition: 'all 0.3s cubic-bezier(0.23, 1, 0.32, 1)' }}>{m}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ position: 'relative', transform: 'translateZ(15px)' }}>
                <textarea 
                    value={query} 
                    onChange={e => setQuery(e.target.value)} 
                    placeholder="Posez une question sur l&apos;activité ou un dossier spécifique..." 
                    style={{ width: '100%', minHeight: 160, padding: 24, background: '#fff', border: '1px solid rgba(30, 58, 138, 0.15)', borderRadius: 24, color: '#1e293b', fontSize: 18, fontFamily: 'inherit', resize: 'none', outline: 'none', boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.02)', lineHeight: 1.5 }} 
                />
                <motion.button 
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAsk} 
                    disabled={loading || !query.trim()}
                    style={{ position: 'absolute', bottom: 20, right: 20, padding: '14px 32px', borderRadius: 16, background: loading ? 'rgba(30, 58, 138, 0.2)' : 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)', color: '#fff', fontWeight: 800, fontSize: 16, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 15px 35px rgba(30, 58, 138, 0.25)' }}
                >
                  {loading ? 'Analyse systémique...' : <><Sparkles size={20} /> Lancer l&apos;audit IA</>}
                </motion.button>
                {error && (
                  <div style={{ marginTop: 12, color: '#b91c1c', fontSize: 14, fontWeight: 600 }}>
                    {error}
                  </div>
                )}
              </div>

              {/* Staggered Suggestions */}
              <div style={{ display: 'flex', gap: 32, marginTop: 40, transform: 'translateZ(5px)' }}>
                {getPromptGroups().map((group, idx) => (
                    <motion.div
                      key={group.title} 
                      variants={fadeUp}
                      custom={idx}
                      style={{ flex: 1 }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1e3a8a', fontSize: 13, fontWeight: 800, marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            {group.icon} {group.title}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {group.prompts.map(p => (
                                <motion.button 
                                  key={p} 
                                  whileHover={{ x: 4, backgroundColor: 'rgba(30, 58, 138, 0.05)', borderColor: '#1e3a8a' }}
                                  onClick={() => setQuery(p)} 
                                  style={{ textAlign: 'left', padding: '12px 16px', borderRadius: 12, background: '#fff', border: '1px solid rgba(0,0,0,0.05)', color: '#4b5563', fontSize: 14, fontWeight: 500, cursor: 'pointer', transition: 'all 0.3s ease', boxShadow: '0 4px 10px rgba(0,0,0,0.02)' }}
                                >
                                    {p}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Results Area with Entrance Animation */}
            <AnimatePresence mode="wait">
              {(loading || response) && (
                <motion.div initial={{ opacity: 0, y: 30, rotateX: 10 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: -30 }} style={{ display: 'flex', flexDirection: 'column', gap: 32, transformStyle: 'preserve-3d' }}>
                  
                  {loading ? (
                    <div style={{ padding: 60, textAlign: 'center', background: '#fff', borderRadius: 32, border: '1px solid rgba(30, 58, 138, 0.1)', boxShadow: '0 20px 50px rgba(0,0,0,0.04)' }}>
                        <div className="shimmer" style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(30, 58, 138, 0.05)', margin: '0 auto 24px' }} />
                        <div style={{ color: '#1e3a8a', fontSize: 22, fontFamily: "'Playfair Display', serif", fontWeight: 700 }}>Analyse structurelle en cours...</div>
                        <p style={{ color: '#94a3b8', marginTop: 12, fontSize: 15 }}>L&apos;IA Lexia parcourt les données opérationnelles et le corpus légal.</p>
                    </div>
                  ) : (
                    <>
                      {/* Analysis Text Card (Spatial) */}
                      <motion.div 
                        whileHover={{ y: -4 }}
                        style={{ background: '#fff', borderRadius: 32, border: '1px solid rgba(0,0,0,0.04)', padding: 40, boxShadow: '0 30px 80px rgba(0,0,0,0.05)', transform: 'translateZ(10px)' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, alignItems: 'center' }}>
                            <div style={{ color: '#1e3a8a', fontSize: 13, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em' }}>Rapport d&apos;analyse IA</div>
                            {responseMeta && <div style={{ fontSize: 12, padding: '6px 14px', borderRadius: 8, background: 'rgba(0,0,0,0.03)', color: '#64748b', fontWeight: 600 }}>{responseMeta.model}</div>}
                        </div>
                        <div style={{ color: '#334155', lineHeight: 1.7, fontSize: 17, whiteSpace: 'pre-wrap', fontFamily: "'DM Sans', sans-serif" }}>
                          {response}
                        </div>
                      </motion.div>

                      {/* Actions Grid (Antigravity Floating) */}
                      {actions.length > 0 && (
                        <div>
                          <div style={{ color: '#1e3a8a', fontSize: 13, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 20, paddingLeft: 8 }}>Actions stratégiques automatisées</div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
                            {actions.map((act, i) => (
                              <motion.div 
                                key={i} 
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                whileHover={{ y: -8, boxShadow: '0 30px 60px rgba(30,58,138,0.15)' }} 
                                style={{ background: 'linear-gradient(135deg, #fff 0%, #f8faff 100%)', borderRadius: 24, border: '1px solid rgba(30, 58, 138, 0.12)', padding: 24, display: 'flex', gap: 20, boxShadow: '0 15px 35px rgba(0,0,0,0.03)' }}
                              >
                                <div style={{ width: 48, height: 48, borderRadius: 14, background: '#1e3a8a', display: 'grid', placeItems: 'center', flexShrink: 0, boxShadow: '0 8px 20px rgba(30,58,138,0.3)' }}>
                                    <Calendar size={24} color="#fff" />
                                </div>
                                <div>
                                    <div style={{ color: '#1e293b', fontSize: 16, fontWeight: 800 }}>{act.title}</div>
                                    <div style={{ color: '#64748b', fontSize: 14, marginTop: 6, fontWeight: 500 }}>{act.reminder_at ? new Date(act.reminder_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : 'Date à préciser'}</div>
                                    <div style={{ display: 'inline-block', marginTop: 12, padding: '4px 12px', borderRadius: 6, background: 'rgba(30, 58, 138, 0.08)', color: '#1e3a8a', fontSize: 11, fontWeight: 800 }}>PROGRAMMÉ</div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <div style={{ height: 60 }} />
        </div>

        {/* Sidebar History (Spatial Overlay) */}
        <AnimatePresence>
          {showHistory && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowHistory(false)} style={{ position: 'absolute', inset: 0, zIndex: 100, background: 'rgba(30,58,138,0.05)', backdropFilter: 'blur(8px)' }} />
              <motion.div 
                initial={{ x: '100%', rotateY: -10 }} animate={{ x: 0, rotateY: 0 }} exit={{ x: '100%', rotateY: -10 }} 
                transition={{ type: 'spring', damping: 25, stiffness: 200 }} 
                style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 460, zIndex: 101, background: '#fff', borderLeft: '1px solid rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', boxShadow: '-30px 0 60px rgba(0,0,0,0.05)', transformStyle: 'preserve-3d' }}
              >
                <div style={{ padding: 32, borderBottom: '1px solid rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ color: '#1e293b', fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700 }}>Logs Opérationnels</h3>
                  <button onClick={() => setShowHistory(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 8 }}><X size={24} /></button>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: 16 }} className="chat-scroll">
                  {logs.map((log, idx) => (
                    <motion.div 
                      key={log.id} 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      onClick={() => selectLog(log)} 
                      style={{ padding: 20, borderRadius: 20, border: '1px solid transparent', cursor: 'pointer', transition: 'all 0.3s ease', marginBottom: 12, background: 'transparent' }} 
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(30, 58, 138, 0.04)'; e.currentTarget.style.borderColor = 'rgba(30, 58, 138, 0.08)'; }} 
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                        <div style={{ fontSize: 12, color: '#c9a84c', fontWeight: 800, letterSpacing: '0.05em' }}>{new Date(log.created_at).toLocaleDateString('fr-FR')}</div>
                        {log.user_id && <div style={{ fontSize: 10, padding: '4px 10px', background: 'rgba(30, 58, 138, 0.06)', color: '#1e3a8a', borderRadius: 6, fontWeight: 700 }}>SCOPE: CLIENT</div>}
                      </div>
                      <div style={{ color: '#1e293b', fontSize: 15, fontWeight: 700, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>{log.query}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, color: '#64748b', fontSize: 13, fontWeight: 500 }}>
                        <MessageSquare size={14} /> Réponse: {log.response.substring(0, 50)}...
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
      
      <style jsx global>{`
        .shimmer {
          background: linear-gradient(90deg, rgba(30, 58, 138, 0.05) 0%, rgba(30, 58, 138, 0.1) 50%, rgba(30, 58, 138, 0.05) 100%);
          background-size: 200% 100%;
          animation: shimmer 2s infinite;
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </AppShell>
  );
}
