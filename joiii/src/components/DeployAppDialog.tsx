import { useState } from 'react';
import {
  X, CheckCircle2, AlertCircle,
  Loader2, Globe, ExternalLink, Copy, ChevronRight,
  Rocket, RefreshCw, Terminal
} from 'lucide-react';
import useStore from '../store';
import {
  detectProjectType, deployToNetlify,
  validateNetlifyToken,
  type DeployProgress, type DeployResult, type FileEntry, type DetectedProject
} from '../api/localDeploy';
import { fetchRepoZip } from '../api/github';
import type { JoiApp } from '../types';

interface DeployAppDialogProps {
  app: JoiApp;
  onClose: () => void;
}

type Step = 'token' | 'preparing' | 'deploying' | 'done';

export default function DeployAppDialog({ app, onClose }: DeployAppDialogProps) {
  const [step, setStep] = useState<Step>('token');
  const [netlifyToken, setNetlifyToken] = useState('');
  const [tokenStatus, setTokenStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [detected, setDetected] = useState<DetectedProject | null>(null);
  const [progress, setProgress] = useState<DeployProgress | null>(null);
  const [result, setResult] = useState<DeployResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const { updateApp, token } = useStore();

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

    async function handleCheckToken() {
    if (!netlifyToken.trim()) return;
    setTokenStatus('checking');
    const user = await validateNetlifyToken(netlifyToken.trim());
    if (user) {
      setTokenStatus('valid');
      handleStartDeploy();
    } else {
      setTokenStatus('invalid');
    }
  }

  async function handleStartDeploy() {
    if (!token) return;
    setStep('preparing');
    addLog(`🚀 Deploying "${app.name}"...`);
    addLog(`📦 Fetching repository from GitHub...`);
    
    setProgress({ stage: 'reading', message: 'Downloading repository zip...', percent: 10 });
    
    const zipBlob = await fetchRepoZip(token, app.repoUrl.replace('https://github.com/', ''));
    if (!zipBlob) {
      addLog(`❌ Error: Failed to download repository zip.`);
      setResult({ success: false, error: 'Failed to download repository zip.' });
      setStep('done');
      return;
    }

    addLog(`✓ Downloaded repository zip (${(zipBlob.size / 1024).toFixed(1)} KB)`);
    setProgress({ stage: 'reading', message: 'Extracting files...', percent: 30 });

    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(zipBlob);
    const entries: FileEntry[] = [];
    
    // Extract files from zip
    const filePromises: Promise<void>[] = [];
    zip.forEach((relativePath, file) => {
      if (!file.dir) {
        filePromises.push((async () => {
          const isText = isTextFile(relativePath);
          if (isText) {
            const content = await file.async('text');
            entries.push({ path: relativePath, content, isText: true });
          } else {
            const content = await file.async('arraybuffer');
            entries.push({ path: relativePath, content, isText: false });
          }
        })());
      }
    });

    await Promise.all(filePromises);
    addLog(`✓ Extracted ${entries.length} files`);

    // Detect project type
    setProgress({ stage: 'detecting', message: 'Detecting project type...', percent: 45 });
    const det = await detectProjectType(entries.map(e => e.path));
    setDetected(det);
    addLog(`🔍 Detected: ${det.label}`);
    
    addLog(`🚀 Starting deployment to Netlify...`);
    setStep('deploying');

    const deployResult = await deployToNetlify(
      entries,
      netlifyToken.trim(),
      app.name,
      (p) => {
        setProgress(p);
        addLog(`  → ${p.message}`);
      }
    );

    setResult(deployResult);

    if (deployResult.success && deployResult.deployUrl) {
      addLog(`✅ Live at: ${deployResult.deployUrl}`);
      updateApp(app.id, {
        deployedUrl: deployResult.deployUrl,
        platform: 'netlify',
        status: 'deployed',
        favicon: `https://www.google.com/s2/favicons?domain=${deployResult.deployUrl}&sz=64`,
      });
    } else {
      addLog(`❌ Error: ${deployResult.error}`);
    }

    setStep('done');
    setProgress({ stage: 'done', message: 'Complete!', percent: 100 });
  }

  function isTextFile(filename: string): boolean {
    const textExtensions = [
      '.html', '.htm', '.css', '.js', '.jsx', '.ts', '.tsx', '.json',
      '.md', '.txt', '.svg', '.xml', '.yaml', '.yml', '.env',
      '.gitignore', '.toml', '.config', '.vue', '.svelte', '.mjs', '.cjs',
    ];
    const ext = '.' + filename.split('.').pop()?.toLowerCase();
    return textExtensions.includes(ext);
  }

  function handleCopyUrl() {
    if (result?.deployUrl) {
      navigator.clipboard.writeText(result.deployUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={step !== 'deploying' && step !== 'preparing' ? onClose : undefined} />

      <div className="relative w-full max-w-xl glass-strong rounded-3xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-cyan flex items-center justify-center">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display font-bold text-white text-lg">Deploy App</h2>
              <p className="text-white/40 text-xs">{app.name}</p>
            </div>
          </div>
          {step !== 'deploying' && step !== 'preparing' && (
            <button onClick={onClose} className="btn-ghost p-2 rounded-xl">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-4">
          {step === 'token' && (
            <div className="space-y-4">
              <div>
                <label className="text-white/50 text-xs font-body mb-2 block">
                  Netlify Personal Access Token
                </label>
                <input
                  type="password"
                  value={netlifyToken}
                  onChange={e => { setNetlifyToken(e.target.value); setTokenStatus('idle'); }}
                  onKeyDown={e => e.key === 'Enter' && handleCheckToken()}
                  placeholder="nfp_xxxxxxxxxxxx"
                  className="input-field w-full font-mono text-sm"
                  autoFocus
                />
                <p className="text-white/25 text-xs mt-1.5">
                  Get token at{' '}
                  <a
                    href="https://app.netlify.com/user/applications/personal"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    app.netlify.com/user/applications
                  </a>
                </p>
              </div>

              {tokenStatus === 'invalid' && (
                <div className="flex items-center gap-2 text-red-400 text-sm p-3 bg-red-500/10 rounded-xl border border-red-500/20">
                  <AlertCircle className="w-4 h-4" />
                  Invalid token. Please check and try again.
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={onClose} className="btn-ghost flex-1 text-sm">
                  Cancel
                </button>
                <button
                  onClick={handleCheckToken}
                  disabled={!netlifyToken.trim() || tokenStatus === 'checking'}
                  className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  {tokenStatus === 'checking' ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Checking...</>
                  ) : (
                    <>Verify & Deploy <ChevronRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            </div>
          )}

          {(step === 'preparing' || step === 'deploying') && (
            <div className="space-y-4">
              <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="absolute left-0 top-0 h-full bg-gradient-to-r from-accent to-accent-cyan rounded-full transition-all duration-700"
                  style={{ width: `${progress?.percent || 0}%` }}
                />
              </div>

              <div className="flex items-center gap-3 p-4 rounded-xl bg-accent/10 border border-accent/20">
                <Loader2 className="w-5 h-5 text-accent animate-spin flex-shrink-0" />
                <div>
                  <p className="text-white font-medium text-sm">{progress?.message}</p>
                  {detected && <p className="text-white/40 text-xs">{detected.label} detected</p>}
                </div>
                <span className="ml-auto font-mono text-accent text-sm">{progress?.percent}%</span>
              </div>

              <div className="bg-black/40 rounded-xl border border-white/10 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2 border-b border-white/5">
                  <Terminal className="w-3.5 h-3.5 text-white/30" />
                  <span className="text-white/30 text-xs font-mono">Deploy Log</span>
                </div>
                <div className="p-4 max-h-40 overflow-y-auto scrollbar-thin space-y-1">
                  {logs.map((log, i) => (
                    <div key={i} className="text-xs font-mono text-white/60 leading-relaxed">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'done' && result && (
            <div className="space-y-4">
              {result.success ? (
                <>
                  <div className="text-center py-4">
                    <div className="w-16 h-16 rounded-2xl bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-green-400" />
                    </div>
                    <h3 className="font-display font-bold text-white text-xl mb-1">🎉 Live!</h3>
                    <p className="text-white/40 text-sm">Your app is deployed and running</p>
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-green-500/10 rounded-xl border border-green-500/20">
                    <Globe className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span className="text-green-400 text-sm font-mono flex-1 truncate">
                      {result.deployUrl}
                    </span>
                    <button
                      onClick={handleCopyUrl}
                      className="text-green-400/60 hover:text-green-400 transition-colors flex-shrink-0"
                    >
                      {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    onClick={() => window.open(result.deployUrl, '_blank')}
                    className="btn-primary w-full flex items-center justify-center gap-2 text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open App
                  </button>
                </>
              ) : (
                <>
                  <div className="text-center py-4">
                    <div className="w-16 h-16 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
                      <AlertCircle className="w-8 h-8 text-red-400" />
                    </div>
                    <h3 className="font-display font-bold text-white text-xl mb-2">Deploy Failed</h3>
                    <p className="text-red-400 text-sm">{result.error}</p>
                  </div>

                  <button onClick={() => setStep('token')} className="btn-primary w-full flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Try Again
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
