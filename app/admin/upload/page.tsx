'use client';

import { useState, useRef, useCallback } from 'react';
import AppShell from '@/components/layout/AppShell';
import { motion } from 'framer-motion';
import { fadeUp } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { AlertTriangle, CheckCircle2, FileText, UploadCloud } from 'lucide-react';

const DOMAINS = [
  { value: 'family', label: 'Family Law', labelAr: 'قانون الأسرة' },
  { value: 'criminal', label: 'Criminal Law', labelAr: 'القانون الجنائي' },
  { value: 'labor', label: 'Labor Law', labelAr: 'قانون الشغل' },
  { value: 'commercial', label: 'Commercial Law', labelAr: 'القانون التجاري' },
  { value: 'real_estate', label: 'Real Estate Law', labelAr: 'قانون العقار' },
  { value: 'administrative', label: 'Administrative Law', labelAr: 'القانون الإداري' },
  { value: 'other', label: 'Other', labelAr: 'أخرى' },
];

type Status = 'idle' | 'uploading' | 'extracting' | 'embedding' | 'storing' | 'success' | 'error';

const STATUS_MESSAGES: Record<Status, string> = {
  idle: '',
  uploading: 'Uploading PDF...',
  extracting: 'Extracting text from PDF...',
  embedding: 'Generating embeddings locally...',
  storing: 'Storing chunks in Supabase...',
  success: '',
  error: '',
};

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lawName, setLawName] = useState('');
  const [domain, setDomain] = useState('');
  const [language, setLanguage] = useState('ar');
  const [sourceUrl, setSourceUrl] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ chunks: number; law_name: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  interface UploadResponse {
    chunks?: number;
    law_name?: string;
    error?: string;
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.name.endsWith('.pdf')) setFile(dropped);
  }, []);

  const handleUpload = async () => {
    if (!file || !lawName || !domain) return;

    const fail = (message: string) => {
      setStatus('error');
      setErrorMsg(message);
      setProgress(0);
    };

    setStatus('uploading');
    setProgress(10);
    setErrorMsg('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('law_name', lawName);
    formData.append('domain', domain);
    formData.append('language', language);
    formData.append('source_url', sourceUrl);

    const progressInterval = setInterval(() => {
      setProgress(p => {
        if (p < 30) { setStatus('extracting'); return p + 5; }
        if (p < 60) { setStatus('embedding'); return p + 3; }
        if (p < 85) { setStatus('storing'); return p + 2; }
        return p;
      });
    }, 400);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const raw = await res.text();
      let data: UploadResponse | null = null;

      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        const snippet = raw.slice(0, 160).replace(/\s+/g, ' ').trim();
        fail(`Upload API returned non-JSON response (status ${res.status}). ${snippet || 'Empty response.'}`);
        return;
      }

      clearInterval(progressInterval);

      if (!res.ok) {
        fail(data?.error || `Upload failed with status ${res.status}`);
        return;
      }

      if (!data || typeof data.chunks !== 'number' || typeof data.law_name !== 'string') {
        fail('Upload API returned an invalid success payload.');
        return;
      }

      setProgress(100);
      setStatus('success');
      setResult({ chunks: data.chunks, law_name: data.law_name });
      setFile(null);
      setLawName('');
      setDomain('');
      setSourceUrl('');
    } catch (err: unknown) {
      clearInterval(progressInterval);
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
      setProgress(0);
    }
  };

  const isReady = file && lawName && domain && status !== 'uploading' &&
    status !== 'extracting' && status !== 'embedding' && status !== 'storing';
  const isProcessing = ['uploading', 'extracting', 'embedding', 'storing'].includes(status);

  return (
    <AppShell>
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>
      <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: 32, display: 'flex', alignItems: 'flex-end', transform: 'translateZ(20px)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30,58,138,0.05)', display: 'grid', placeItems: 'center' }}>
              <UploadCloud size={18} color="#1e3a8a" />
            </div>
            <AnimatedTitle text="Upload Legal PDF" style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
          </div>
          <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6 }}>
            PDF text will be extracted, chunked, embedded locally using{' '}
            <span style={{ color: '#1e3a8a', fontWeight: 700 }}>all-MiniLM-L6-v2</span>, and stored
            in Supabase for the AI agents.
          </p>
        </div>
      </motion.div>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        style={{
          maxWidth: 760,
          background: 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(0,0,0,0.06)',
          borderRadius: 24,
          padding: '28px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
          transform: 'translateZ(8px)',
        }}
      >
        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragging ? '#1e3a8a' : file ? 'rgba(30,58,138,0.3)' : 'rgba(0,0,0,0.1)'}`,
            borderRadius: 16,
            padding: '36px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            marginBottom: 28,
            background: isDragging ? 'rgba(30,58,138,0.05)' : file ? 'rgba(30,58,138,0.03)' : '#fff',
            transition: 'all 0.2s ease',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            style={{ display: 'none' }}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          {file ? (
            <div>
              <div style={{ marginBottom: 8, display: 'grid', placeItems: 'center' }}>
                <FileText size={28} color="#1e3a8a" />
              </div>
              <div style={{ fontSize: 14, color: '#1e3a8a', fontWeight: 700 }}>{file.name}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                {(file.size / 1024 / 1024).toFixed(2)} MB · Click to change
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 8, display: 'grid', placeItems: 'center' }}><UploadCloud size={28} color="#94a3b8" /></div>
              <div style={{ fontSize: 14, color: '#64748b' }}>
                Drop PDF here or <span style={{ color: '#1e3a8a', fontWeight: 700 }}>click to browse</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>PDF files only</div>
            </div>
          )}
        </div>

        {/* Form fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 28 }}>

          {/* Law name */}
          <div>
            <label style={{
              fontSize: 11, letterSpacing: '0.15em', color: '#1e3a8a',
              textTransform: 'uppercase', display: 'block', marginBottom: 6,
              fontFamily: 'var(--font-mono)',
            }}>
              Law Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Code du Travail Marocain 2024"
              value={lawName}
              onChange={(e) => setLawName(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                background: '#fff',
                border: '1px solid rgba(0,0,0,0.08)',
                borderRadius: 8, padding: '10px 14px',
                color: '#1e293b', fontSize: 13,
                fontFamily: 'var(--font-body)',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = '#1e3a8a'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(0,0,0,0.08)'}
            />
          </div>

          {/* Domain + Language row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{
                fontSize: 11, letterSpacing: '0.15em', color: '#1e3a8a',
                textTransform: 'uppercase', display: 'block', marginBottom: 6,
                fontFamily: 'var(--font-mono)',
              }}>
                Domain *
              </label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                style={{
                  width: '100%',
                  background: '#fff',
                  border: '1px solid rgba(0,0,0,0.08)',
                  borderRadius: 8, padding: '10px 14px',
                  color: domain ? '#1e293b' : '#94a3b8', fontSize: 13,
                  fontFamily: 'var(--font-body)',
                  outline: 'none', cursor: 'pointer',
                }}
              >
                <option value="" disabled>Select domain</option>
                {DOMAINS.map(d => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{
                fontSize: 11, letterSpacing: '0.15em', color: '#1e3a8a',
                textTransform: 'uppercase', display: 'block', marginBottom: 6,
                fontFamily: 'var(--font-mono)',
              }}>
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  width: '100%',
                  background: '#fff',
                  border: '1px solid rgba(0,0,0,0.08)',
                  borderRadius: 8, padding: '10px 14px',
                  color: '#1e293b', fontSize: 13,
                  fontFamily: 'var(--font-body)',
                  outline: 'none', cursor: 'pointer',
                }}
              >
                <option value="ar">Arabic — العربية</option>
                <option value="fr">French — Français</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          {/* Source URL */}
          <div>
            <label style={{
              fontSize: 11, letterSpacing: '0.15em', color: '#1e3a8a',
              textTransform: 'uppercase', display: 'block', marginBottom: 6,
              fontFamily: 'var(--font-mono)',
            }}>
              Source URL <span style={{ color: '#94a3b8' }}>(optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                background: '#fff',
                border: '1px solid rgba(0,0,0,0.08)',
                borderRadius: 8, padding: '10px 14px',
                color: '#1e293b', fontSize: 13,
                fontFamily: 'var(--font-body)',
                outline: 'none',
              }}
              onFocus={(e) => e.target.style.borderColor = '#1e3a8a'}
              onBlur={(e) => e.target.style.borderColor = 'rgba(0,0,0,0.08)'}
            />
          </div>
        </div>

        {/* Progress bar */}
        {isProcessing && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: '#1e3a8a', letterSpacing: '0.1em', fontFamily: 'var(--font-mono)' }}>
                {STATUS_MESSAGES[status]}
              </span>
              <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>{progress}%</span>
            </div>
            <div style={{
              height: 4, background: 'rgba(0,0,0,0.06)', borderRadius: 4, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', width: `${progress}%`,
                background: 'linear-gradient(90deg, #1e3a8a, #1e40af)',
                transition: 'width 0.4s ease',
                boxShadow: '0 0 12px rgba(30,58,138,0.25)',
                borderRadius: 2,
              }} />
            </div>
          </div>
        )}

        {/* Submit button */}
        <button
          onClick={handleUpload}
          disabled={!isReady}
          style={{
            width: '100%',
            padding: '12px 24px',
            background: isReady ? 'linear-gradient(135deg, #1e3a8a, #1e40af)' : 'rgba(148,163,184,0.35)',
            border: 'none',
            borderRadius: 10,
            color: isReady ? '#fff' : '#64748b',
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: isReady ? 'pointer' : 'not-allowed',
            fontFamily: 'var(--font-body)',
            transition: 'all 0.2s ease',
            boxShadow: isReady ? '0 8px 20px rgba(30,58,138,0.2)' : 'none',
          }}
        >
          {isProcessing ? STATUS_MESSAGES[status] : 'Process & Embed PDF'}
        </button>

        {/* Success message */}
        {status === 'success' && result && (
          <div style={{
            marginTop: 20,
            padding: '16px 20px',
            border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 10,
            background: 'rgba(16,185,129,0.08)',
          }}>
            <div style={{ fontSize: 12, color: '#166534', letterSpacing: '0.1em', marginBottom: 4, fontWeight: 700, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} /> SUCCESSFULLY INGESTED
            </div>
            <div style={{ fontSize: 13, color: '#334155' }}>
              <span style={{ color: '#1e293b', fontWeight: 600 }}>{result.law_name}</span> was split into{' '}
              <span style={{ color: '#1e3a8a', fontWeight: 700 }}>{result.chunks} chunks</span> and stored in{' '}
              <span style={{ color: '#1e293b', fontWeight: 600 }}>legal_chunks</span>.
            </div>
          </div>
        )}

        {/* Error message */}
        {status === 'error' && (
          <div style={{
            marginTop: 20,
            padding: '16px 20px',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 10,
            background: 'rgba(239,68,68,0.08)',
          }}>
            <div style={{ fontSize: 12, color: '#b91c1c', letterSpacing: '0.1em', marginBottom: 4, fontWeight: 700, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={14} /> ERROR
            </div>
            <div style={{ fontSize: 13, color: '#334155' }}>{errorMsg}</div>
          </div>
        )}
      </motion.div>

      {/* Footer note */}
      <div style={{
        maxWidth: 760,
        marginTop: 24,
        fontSize: 11, color: '#94a3b8', lineHeight: 1.7,
        fontFamily: 'var(--font-mono)',
      }}>
        Embeddings are generated locally using <span style={{ color: '#64748b' }}>Xenova/all-MiniLM-L6-v2</span> (384-dim).
        No data is sent to any external API during embedding.
        Vectors are stored in <span style={{ color: '#64748b' }}>legal_chunks</span> and queried by n8n agents via{' '}
        <span style={{ color: '#64748b' }}>match_legal_chunks()</span>.
      </div>
      </div>
    </AppShell>
  );
}

