'use client';

import { useState, useRef, useCallback } from 'react';
import AppShell from '@/components/layout/AppShell';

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

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.name.endsWith('.pdf')) setFile(dropped);
  }, []);

  const handleUpload = async () => {
    if (!file || !lawName || !domain) return;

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
      let data: any = null;

      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        const snippet = raw.slice(0, 160).replace(/\s+/g, ' ').trim();
        throw new Error(
          `Upload API returned non-JSON response (status ${res.status}). ${snippet || 'Empty response.'}`
        );
      }

      clearInterval(progressInterval);

      if (!res.ok) {
        throw new Error(data?.error || `Upload failed with status ${res.status}`);
      }

      setProgress(100);
      setStatus('success');
      setResult({ chunks: data.chunks, law_name: data.law_name });
      setFile(null);
      setLawName('');
      setDomain('');
      setSourceUrl('');
    } catch (err: any) {
      clearInterval(progressInterval);
      setStatus('error');
      setErrorMsg(err.message);
      setProgress(0);
    }
  };

  const isReady = file && lawName && domain && status !== 'uploading' &&
    status !== 'extracting' && status !== 'embedding' && status !== 'storing';
  const isProcessing = ['uploading', 'extracting', 'embedding', 'storing'].includes(status);

  return (
    <AppShell>
    <div style={{ flex: 1, padding: '40px 48px', overflowY: 'auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <div style={{
          fontSize: 11, letterSpacing: '0.3em', color: 'var(--accent)',
          marginBottom: 8, textTransform: 'uppercase', fontFamily: 'var(--font-mono)',
        }}>
          Document Ingestion
        </div>
        <h1 style={{
          fontSize: 28, fontWeight: 400, letterSpacing: '-0.02em',
          color: 'var(--white)', margin: 0, lineHeight: 1.2,
          fontFamily: 'var(--font-display)',
        }}>
          Upload Legal PDF
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 10, lineHeight: 1.6, fontFamily: 'var(--font-body)' }}>
          PDF text will be extracted, chunked, embedded locally using{' '}
          <span style={{ color: 'var(--accent)' }}>all-MiniLM-L6-v2</span>, and stored
          in Supabase for the AI agents.
        </p>
      </div>

      {/* Card container */}
      <div style={{
        maxWidth: 680,
        background: 'var(--glass-2)',
        backdropFilter: 'blur(20px)',
        border: '1px solid var(--glass-border)',
        borderRadius: 16,
        padding: '32px',
        boxShadow: 'var(--shadow-md)',
      }}>
        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragging ? 'var(--accent)' : file ? 'var(--accent-border)' : 'var(--glass-border)'}`,
            borderRadius: 12,
            padding: '36px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            marginBottom: 28,
            background: isDragging ? 'var(--accent-dim)' : file ? 'rgba(201,168,76,0.03)' : 'transparent',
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
              <div style={{ fontSize: 28, marginBottom: 8 }}>📄</div>
              <div style={{ fontSize: 14, color: 'var(--accent)', fontWeight: 600, fontFamily: 'var(--font-body)' }}>{file.name}</div>
              <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 4 }}>
                {(file.size / 1024 / 1024).toFixed(2)} MB · Click to change
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.35 }}>⬆</div>
              <div style={{ fontSize: 14, color: 'var(--muted)' }}>
                Drop PDF here or <span style={{ color: 'var(--accent)', fontWeight: 500 }}>click to browse</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted-2)', marginTop: 4 }}>PDF files only</div>
            </div>
          )}
        </div>

        {/* Form fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 28 }}>

          {/* Law name */}
          <div>
            <label style={{
              fontSize: 11, letterSpacing: '0.15em', color: 'var(--muted)',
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
                background: 'rgba(255,255,255,0.60)',
                border: '1px solid var(--glass-border)',
                borderRadius: 8, padding: '10px 14px',
                color: 'var(--white)', fontSize: 13,
                fontFamily: 'var(--font-body)',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--glass-border)'}
            />
          </div>

          {/* Domain + Language row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{
                fontSize: 11, letterSpacing: '0.15em', color: 'var(--muted)',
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
                  background: 'rgba(255,255,255,0.60)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 8, padding: '10px 14px',
                  color: domain ? 'var(--white)' : 'var(--muted-2)', fontSize: 13,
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
                fontSize: 11, letterSpacing: '0.15em', color: 'var(--muted)',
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
                  background: 'rgba(255,255,255,0.60)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 8, padding: '10px 14px',
                  color: 'var(--white)', fontSize: 13,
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
              fontSize: 11, letterSpacing: '0.15em', color: 'var(--muted)',
              textTransform: 'uppercase', display: 'block', marginBottom: 6,
              fontFamily: 'var(--font-mono)',
            }}>
              Source URL <span style={{ color: 'var(--muted-2)' }}>(optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                background: 'rgba(255,255,255,0.60)',
                border: '1px solid var(--glass-border)',
                borderRadius: 8, padding: '10px 14px',
                color: 'var(--white)', fontSize: 13,
                fontFamily: 'var(--font-body)',
                outline: 'none',
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--glass-border)'}
            />
          </div>
        </div>

        {/* Progress bar */}
        {isProcessing && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--accent)', letterSpacing: '0.1em', fontFamily: 'var(--font-mono)' }}>
                {STATUS_MESSAGES[status]}
              </span>
              <span style={{ fontSize: 11, color: 'var(--muted-2)', fontFamily: 'var(--font-mono)' }}>{progress}%</span>
            </div>
            <div style={{
              height: 3, background: 'var(--bg-3)', borderRadius: 2, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', width: `${progress}%`,
                background: 'linear-gradient(90deg, #c9a84c, #e4cf8e)',
                transition: 'width 0.4s ease',
                boxShadow: '0 0 12px rgba(201,168,76,0.3)',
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
            background: isReady ? 'linear-gradient(135deg, #c9a84c, #e4cf8e)' : 'var(--bg-3)',
            border: 'none',
            borderRadius: 10,
            color: isReady ? '#fff' : 'var(--muted-2)',
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: isReady ? 'pointer' : 'not-allowed',
            fontFamily: 'var(--font-body)',
            transition: 'all 0.2s ease',
            boxShadow: isReady ? '0 4px 16px rgba(201,168,76,0.25)' : 'none',
          }}
        >
          {isProcessing ? STATUS_MESSAGES[status] : 'Process & Embed PDF'}
        </button>

        {/* Success message */}
        {status === 'success' && result && (
          <div style={{
            marginTop: 20,
            padding: '16px 20px',
            border: '1px solid rgba(16,185,129,0.25)',
            borderRadius: 10,
            background: 'rgba(16,185,129,0.06)',
          }}>
            <div style={{ fontSize: 12, color: 'var(--green)', letterSpacing: '0.1em', marginBottom: 4, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              ✓ SUCCESSFULLY INGESTED
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              <span style={{ color: 'var(--white)', fontWeight: 500 }}>{result.law_name}</span> was split into{' '}
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{result.chunks} chunks</span> and stored in{' '}
              <span style={{ color: 'var(--white)', fontWeight: 500 }}>legal_chunks</span>.
            </div>
          </div>
        )}

        {/* Error message */}
        {status === 'error' && (
          <div style={{
            marginTop: 20,
            padding: '16px 20px',
            border: '1px solid rgba(239,68,68,0.25)',
            borderRadius: 10,
            background: 'rgba(239,68,68,0.06)',
          }}>
            <div style={{ fontSize: 12, color: 'var(--danger)', letterSpacing: '0.1em', marginBottom: 4, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              ✗ ERROR
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>{errorMsg}</div>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div style={{
        maxWidth: 680,
        marginTop: 24,
        fontSize: 11, color: 'var(--muted-2)', lineHeight: 1.7,
        fontFamily: 'var(--font-mono)',
      }}>
        Embeddings are generated locally using <span style={{ color: 'var(--muted)' }}>Xenova/all-MiniLM-L6-v2</span> (384-dim).
        No data is sent to any external API during embedding.
        Vectors are stored in <span style={{ color: 'var(--muted)' }}>legal_chunks</span> and queried by n8n agents via{' '}
        <span style={{ color: 'var(--muted)' }}>match_legal_chunks()</span>.
      </div>
    </div>
    </AppShell>
  );
}

