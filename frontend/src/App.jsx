import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  Activity, ArrowDownToLine, BrainCircuit, Check, CircleHelp, Clock3,
  Database, Gauge, Globe2, LayoutDashboard, LoaderCircle, Moon, Play, RefreshCw,
  ServerCog, Settings2, Shield, ShieldAlert, ShieldCheck, Square, Trash2,
  Sun, Users, X,
} from 'lucide-react';
import { api, setSignOutHandler, signIn } from './services/api';

const navigation = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'DNS monitor', path: '/dns', icon: Globe2 },
  { label: 'Block & allow', path: '/blocker', icon: Shield },
  { label: 'ML analysis', path: '/ml', icon: BrainCircuit },
  { label: 'TTL cache', path: '/cache', icon: Database },
  { label: 'Workers', path: '/workers', icon: ServerCog },
  { label: 'Simulation', path: '/simulation', icon: Users },
  { label: 'Settings', path: '/settings', icon: Settings2 },
];

function apiErrorMessage(error) {
  const status = error.response?.status;
  if (status === 401) return 'Administrator sign-in failed. Re-enter the configured admin credentials.';
  if (status >= 500) return `The backend returned HTTP ${status}. This page will retry automatically.`;
  if (!error.response) return 'The API could not be reached. Check the backend connection.';
  return error.response?.data?.detail || error.message || 'The request could not be completed.';
}

function useResource(url, refreshKey = 0, intervalMs = 10000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const loaded = useRef(false);
  const reload = useCallback(async () => {
    if (!loaded.current) setLoading(true);
    try {
      let response;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await api.get(url);
          break;
        } catch (requestError) {
          const retryable = !requestError.response || requestError.response.status >= 500;
          if (!retryable || attempt === 1) throw requestError;
          await new Promise((resolve) => window.setTimeout(resolve, 700));
        }
      }
      setData(response.data);
      setError('');
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      loaded.current = true;
      setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    reload();
    if (!intervalMs) return undefined;
    const timer = window.setInterval(reload, intervalMs);
    return () => window.clearInterval(timer);
  }, [reload, refreshKey, intervalMs]);
  return { data, loading, error, reload, updatedAt };
}

function storedTheme() {
  try { return localStorage.getItem('hostelguard-theme') || 'light'; }
  catch { return 'light'; }
}

function App() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = storedTheme();
    setSignOutHandler(() => setSignedIn(false));
  }, []);
  return signedIn ? <Console /> : <SignIn onSignedIn={() => setSignedIn(true)} />;
}

function SignIn({ onSignedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await signIn(username, password); onSignedIn(); }
    catch (requestError) { setError(requestError.response?.status === 401 ? 'Wrong username or password.' : apiErrorMessage(requestError)); setBusy(false); }
  };
  return <main className="sign-in"><section className="panel"><div className="panel-heading"><div><h2>Sign in to HostelGuard</h2><p>Use the administrator username and password.</p></div></div><Notice error={error} /><form className="stack-form" onSubmit={submit}><label htmlFor="username">Username</label><input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Shield size={16} />} Sign in</button></form></section></main>;
}

function Console() {
  const location = useLocation();
  const active = navigation.find((item) => item.path === location.pathname) || navigation[0];
  const [refreshKey, setRefreshKey] = useState(0);
  const [theme, setTheme] = useState(storedTheme);
  const health = useResource('/api/health', refreshKey);
  const refresh = () => setRefreshKey((value) => value + 1);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('hostelguard-theme', theme); } catch { /* Theme still works for this page view. */ }
  }, [theme]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="HostelGuard overview">
          <span className="brand-mark"><Shield size={20} strokeWidth={2.5} /></span>
          <span>HOSTEL<span className="brand-accent">GUARD</span><small>SMART DNS GATEWAY</small></span>
        </NavLink>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="live-dot" /> API connection is proxied
          <small>Hostel network tools · MVP</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">HOSTELGUARD <span>/</span> {active.label.toUpperCase()}</div>
          <div className="topbar-actions">
            <span className={`connection-pill${health.error ? ' offline' : ''}`}><span className="live-dot" /> {health.loading && !health.data ? 'Checking API' : health.error ? 'API retrying' : 'Live · 10 sec refresh'}</span>
            <button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}<span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            <button className="icon-button" type="button" onClick={refresh} aria-label="Refresh current page"><RefreshCw size={17} /></button>
          </div>
        </header>
        <Routes>
          <Route path="/" element={<Dashboard refreshKey={refreshKey} />} />
          <Route path="/dns" element={<DnsMonitor refreshKey={refreshKey} />} />
          <Route path="/blocker" element={<BlockManager refreshKey={refreshKey} />} />
          <Route path="/ml" element={<MlAnalysis refreshKey={refreshKey} />} />
          <Route path="/cache" element={<CachePage refreshKey={refreshKey} />} />
          <Route path="/workers" element={<WorkersPage refreshKey={refreshKey} />} />
          <Route path="/simulation" element={<SimulationPage refreshKey={refreshKey} />} />
          <Route path="/settings" element={<SettingsPage refreshKey={refreshKey} />} />
          <Route path="*" element={<Dashboard refreshKey={refreshKey} />} />
        </Routes>
        <footer className="page-footer">HostelGuard <span>·</span> DNS filtering is not a guarantee of faster internet.</footer>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}

function Notice({ error, loading }) {
  if (loading) return <div className="notice loading"><LoaderCircle size={17} className="spin" /> Loading service data…</div>;
  if (error) return <div className="notice error"><CircleHelp size={17} /> {error}</div>;
  return null;
}

function Metric({ label, value, detail, icon: Icon, tone = 'blue' }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19} /></div><div className="metric-label">{label}</div><div className="metric-value">{value ?? '—'}</div>{detail && <div className="metric-detail">{detail}</div>}</article>;
}

function QueryTable({ queries = [] }) {
  if (!queries.length) return <div className="empty-state"><Globe2 size={22} /><strong>No queries recorded</strong><span>Run a domain test to add the first DNS event.</span></div>;
  return <div className="table-scroll"><table><thead><tr><th>Domain</th><th>Type</th><th>Decision</th><th>Reason</th><th>Latency</th></tr></thead><tbody>{queries.map((query, index) => <tr key={query.id ?? `${query.domain}-${index}`}><td className="domain-cell">{query.domain}</td><td>{query.qtype}</td><td><span className={`status-tag ${query.decision === 'blocked' ? 'blocked' : 'allowed'}`}>{query.decision || 'resolved'}</span></td><td>{query.reason || '—'}</td><td>{Number(query.latency_ms || 0).toFixed(1)} ms</td></tr>)}</tbody></table></div>;
}

function Dashboard({ refreshKey }) {
  const dashboard = useResource('/api/dashboard', refreshKey);
  const history = useResource('/api/dns/queries', refreshKey);
  const [domain, setDomain] = useState('ads.example.test');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const runQuery = async (event) => {
    event.preventDefault(); setBusy(true); setResult(null);
    try { setResult((await api.post('/api/dns/query', { domain, qtype: 'A' })).data); history.reload(); dashboard.reload(); }
    catch (error) { setResult({ error: apiErrorMessage(error) }); }
    finally { setBusy(false); }
  };
  const data = dashboard.data;
  return <>
    <PageHeading eyebrow="NETWORK SNAPSHOT" title="Good morning, admin" description="A quick look at DNS activity and gateway health." action={<span className="date-label"><Activity size={16} /> Live overview</span>} />
    <Notice error={dashboard.error || history.error} loading={dashboard.loading && !data} />
    <div className="metric-grid">
      <Metric label="DNS requests" value={data?.total_requests ?? '—'} detail="Recorded by the gateway" icon={Activity} tone="blue" />
      <Metric label="Blocked domains" value={data?.ads_trackers_blocked ?? '—'} detail="Matched explicit rules" icon={ShieldAlert} tone="coral" />
      <Metric label="Cache hit rate" value={data?.cache ? `${(data.cache.hit_ratio * 100).toFixed(1)}%` : '—'} detail={`${data?.cache?.entries ?? 0} entries in cache`} icon={Database} tone="violet" />
      <Metric label="Average latency" value={data ? `${Number(data.average_latency_ms).toFixed(1)} ms` : '—'} detail="Across recorded lookups" icon={Gauge} tone="mint" />
    </div>
    <div className="content-grid dashboard-grid">
      <Panel title="Recent DNS activity" subtitle="Latest requests seen by the gateway" action={<NavLink className="text-link" to="/dns">View monitor <ArrowDownToLine size={14} /></NavLink>}>
        <Notice error={history.error} loading={history.loading && !history.data} />
        <QueryTable queries={history.data?.slice(0, 7)} />
      </Panel>
      <Panel title="Test a domain" subtitle="Run a lookup through the filtering pipeline">
        <form className="stack-form" onSubmit={runQuery}><label htmlFor="dashboard-domain">Domain name</label><div className="input-action"><input id="dashboard-domain" value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="example.com" required /><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Globe2 size={16} />} Query</button></div></form>
        {result && <div className={`result-box ${result.error ? 'result-error' : ''}`}><strong>{result.error ? 'Query failed' : result.status || 'Query complete'}</strong><pre>{JSON.stringify(result, null, 2)}</pre></div>}
        <div className="hint"><ShieldCheck size={16} /> Allow rules take priority over block rules.</div>
      </Panel>
    </div>
  </>;
}

function DnsMonitor({ refreshKey }) {
  const stats = useResource('/api/dns/stats', refreshKey);
  const history = useResource('/api/dns/queries', refreshKey);
  const [filter, setFilter] = useState('');
  const list = (history.data || []).filter((item) => item.domain?.toLowerCase().includes(filter.toLowerCase()));
  return <><PageHeading eyebrow="DNS ACTIVITY" title="DNS monitor" description="Inspect recent lookups, decisions, and response times." action={<button type="button" className="button secondary" onClick={() => { stats.reload(); history.reload(); }}><RefreshCw size={15} /> Refresh data</button>} /><Notice error={stats.error || history.error} loading={stats.loading && !stats.data} /><div className="metric-grid three"><Metric label="Total queries" value={stats.data?.total ?? '—'} icon={Activity} tone="blue" /><Metric label="Blocked" value={stats.data?.blocked ?? '—'} icon={ShieldAlert} tone="coral" /><Metric label="Mean response" value={stats.data ? `${Number(stats.data.average_latency_ms).toFixed(1)} ms` : '—'} icon={Clock3} tone="mint" /></div><Panel title="Query history" subtitle={`${list.length} records shown`}><div className="toolbar"><label className="search-field"><span className="sr-only">Filter by domain</span><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter domains…" /></label></div><QueryTable queries={list} /></Panel></>;
}

function BlockManager({ refreshKey }) {
  const blocks = useResource('/api/blocklist', refreshKey);
  const allows = useResource('/api/allowlist', refreshKey);
  const [kind, setKind] = useState('block');
  const [domain, setDomain] = useState('');
  const [category, setCategory] = useState('ads');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const reload = () => { blocks.reload(); allows.reload(); };
  const addRule = async (event) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await api.post(`/api/${kind}list`, { domain, category, source: 'dashboard' }); setDomain(''); setMessage(`${domain} added to ${kind}list.`); reload(); }
    catch (error) { setMessage(apiErrorMessage(error)); }
    finally { setBusy(false); }
  };
  const deleteRule = async (listKind, id) => {
    try { await api.delete(`/api/${listKind}list/${id}`); reload(); setMessage('Rule removed.'); }
    catch (error) { setMessage(apiErrorMessage(error)); }
  };
  const renderRules = (items, listKind) => items?.length ? <div className="rule-list">{items.map((item) => <div className="rule-row" key={item.id}><span className={`rule-bullet ${listKind}`}><Shield size={15} /></span><div className="rule-main"><strong>{item.domain}</strong><small>{item.category || item.source || 'custom rule'}</small></div><button className="icon-button danger-button" type="button" onClick={() => deleteRule(listKind, item.id)} aria-label={`Remove ${item.domain}`}><Trash2 size={16} /></button></div>)}</div> : <div className="empty-state compact"><ShieldCheck size={21} /><span>No {listKind} rules yet.</span></div>;
  return <><PageHeading eyebrow="POLICY CONTROL" title="Block & allow" description="Manage explicit domain rules used by the DNS gateway." /><Notice error={blocks.error || allows.error} loading={blocks.loading && !blocks.data} /><div className="content-grid rules-grid"><Panel title="Add a domain rule" subtitle="Allowlist entries override matching blocklist entries"><form className="stack-form" onSubmit={addRule}><label htmlFor="rule-kind">Rule type</label><select id="rule-kind" value={kind} onChange={(event) => setKind(event.target.value)}><option value="block">Block domain</option><option value="allow">Allow domain</option></select>{kind === 'block' && <><label htmlFor="rule-category">Category</label><select id="rule-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="ads">Ads</option><option value="tracker">Tracker</option><option value="custom">Custom</option></select></>}<label htmlFor="rule-domain">Domain</label><input id="rule-domain" value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="ads.example.com" required /><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save rule</button></form>{message && <p className="inline-message" role="status">{message}</p>}</Panel><Panel title={`Blocklist · ${blocks.data?.length ?? 0}`} subtitle="Domains denied by policy">{renderRules(blocks.data, 'block')}</Panel><Panel title={`Allowlist · ${allows.data?.length ?? 0}`} subtitle="Domains explicitly permitted">{renderRules(allows.data, 'allow')}</Panel></div></>;
}

function MlAnalysis({ refreshKey }) {
  const metrics = useResource('/api/ml/metrics', refreshKey);
  const [domain, setDomain] = useState('track.analytics-example.com');
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const analyze = async (event) => { event.preventDefault(); setBusy(true); setAnalysis(null); try { setAnalysis((await api.post('/api/trackers/analyze', null, { params: { domain } })).data); } catch (error) { setAnalysis({ error: apiErrorMessage(error) }); } finally { setBusy(false); } };
  const score = Math.max(0, Math.min(100, Number(analysis?.risk_score || 0) * 100));
  return <><PageHeading eyebrow="ADVISORY CLASSIFIER" title="ML analysis" description="Review the model score for a domain. The score never blocks a domain by itself." /><Notice error={metrics.error} loading={metrics.loading && !metrics.data} /><div className="content-grid ml-grid"><Panel title="Analyze a domain" subtitle="Model output is advisory and should be reviewed"><form className="stack-form" onSubmit={analyze}><label htmlFor="ml-domain">Domain name</label><input id="ml-domain" value={domain} onChange={(event) => setDomain(event.target.value)} required /><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <BrainCircuit size={16} />} Analyze domain</button></form>{analysis && <div className="analysis-result"><div className="analysis-head"><span className="eyebrow">MODEL ASSESSMENT</span><strong>{analysis.classification || (analysis.error ? 'Unavailable' : 'Unclassified')}</strong></div>{!analysis.error && <><div className="score-line"><span>Risk score</span><b>{score.toFixed(1)}%</b></div><div className="meter"><span style={{ width: `${score}%` }} /></div><p>Suggested action: <strong>{analysis.recommended_action || 'review'}</strong></p></>}{analysis.error && <p>{analysis.error}</p>}</div>}</Panel><Panel title="Model details" subtitle="Current backend classifier metadata">{metrics.data ? <dl className="details-list"><dt>Model</dt><dd>{metrics.data.model}</dd><dt>Version</dt><dd>{metrics.data.version}</dd><dt>Training data</dt><dd>{metrics.data.training_data}</dd><dt>Automatic blocking</dt><dd><span className="status-tag allowed">Disabled</span></dd></dl> : <div className="empty-state compact">Model metrics unavailable.</div>}<div className="hint"><CircleHelp size={16} /> Unknown domains are never blocked automatically by the model.</div></Panel></div></>;
}

function CachePage({ refreshKey }) {
  const cache = useResource('/api/cache/stats', refreshKey);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const clear = async () => { setBusy(true); setMessage(''); try { await api.post('/api/cache/clear'); setMessage('Cache cleared successfully.'); cache.reload(); } catch (error) { setMessage(apiErrorMessage(error)); } finally { setBusy(false); } };
  const data = cache.data;
  return <><PageHeading eyebrow="DNS PERFORMANCE" title="TTL cache" description="Review cache hits and clear entries when needed." action={<button className="button secondary" onClick={clear} disabled={busy}><Trash2 size={15} /> Clear cache</button>} /><Notice error={cache.error} loading={cache.loading && !data} /><div className="metric-grid"><Metric label="Cached entries" value={data?.entries ?? '—'} icon={Database} tone="blue" /><Metric label="Cache hits" value={data?.hits ?? '—'} icon={Check} tone="mint" /><Metric label="Cache misses" value={data?.misses ?? '—'} icon={CircleHelp} tone="coral" /><Metric label="Hit ratio" value={data ? `${(Number(data.hit_ratio) * 100).toFixed(1)}%` : '—'} icon={Gauge} tone="violet" /></div>{message && <div className="notice success"><Check size={16} />{message}</div>}<Panel title="Cache behavior" subtitle="Entries expire according to DNS answer TTLs"><div className="cache-summary"><div><span className="summary-number">{data?.expired ?? 0}</span><span>Expired entries</span></div><div><span className="summary-number">{data?.evictions ?? 0}</span><span>Capacity evictions</span></div><div className="cache-bar"><div className="bar-label"><span>Hit ratio</span><strong>{data ? `${(Number(data.hit_ratio) * 100).toFixed(1)}%` : '—'}</strong></div><div className="meter"><span style={{ width: `${Math.max(0, Math.min(100, Number(data?.hit_ratio || 0) * 100))}%` }} /></div></div></div></Panel></>;
}

function WorkersPage({ refreshKey }) {
  const workers = useResource('/api/os/workers', refreshKey);
  const metrics = useResource('/api/os/metrics', refreshKey);
  const w = workers.data; const m = metrics.data;
  return <><PageHeading eyebrow="RUNTIME HEALTH" title="Workers & resources" description="Inspect the API worker setup and host resource readings." action={<button type="button" className="button secondary" onClick={() => { workers.reload(); metrics.reload(); }}><RefreshCw size={15} /> Refresh</button>} /><Notice error={workers.error || metrics.error} loading={workers.loading && !w} /><div className="metric-grid"><Metric label="Active threads" value={m?.threads ?? w?.active_threads ?? '—'} icon={ServerCog} tone="blue" /><Metric label="Configured workers" value={w?.configured_workers ?? '—'} icon={Users} tone="violet" /><Metric label="CPU usage" value={m ? `${Number(m.cpu_percent).toFixed(1)}%` : '—'} icon={Gauge} tone="coral" /><Metric label="Memory usage" value={m ? `${Number(m.memory_percent).toFixed(1)}%` : '—'} icon={Database} tone="mint" /></div><div className="content-grid"><Panel title="Worker architecture" subtitle="Backend concurrency configuration"><dl className="details-list"><dt>Execution model</dt><dd>{w?.architecture || '—'}</dd><dt>Queue limit</dt><dd>{w?.queue_limit ?? '—'}</dd><dt>Service status</dt><dd><span className={`status-tag ${w?.status === 'running' ? 'allowed' : 'blocked'}`}>{w?.status || 'unknown'}</span></dd></dl></Panel><Panel title="Resource levels" subtitle="Current host readings"><ResourceMeter label="CPU" value={Number(m?.cpu_percent || 0)} /><ResourceMeter label="Memory" value={Number(m?.memory_percent || 0)} /><div className="hint"><CircleHelp size={16} /> These readings describe the backend host, not your browser device.</div></Panel></div></>;
}

function ResourceMeter({ label, value }) { return <div className="resource-row"><div className="bar-label"><span>{label}</span><strong>{value.toFixed(1)}%</strong></div><div className="meter"><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div></div>; }

function SimulationPage({ refreshKey }) {
  const clientsInfo = useResource('/api/clients', refreshKey);
  const [clients, setClients] = useState(10);
  const [requests, setRequests] = useState(5);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const run = async (event) => { event.preventDefault(); setBusy(true); setMessage(''); setResult(null); try { setResult((await api.post('/api/simulation/start', null, { params: { clients, requests_per_client: requests }, timeout: 300000 })).data); clientsInfo.reload(); } catch (error) { setMessage(apiErrorMessage(error)); } finally { setBusy(false); } };
  const observed = clientsInfo.data?.clients || [];
  return <><PageHeading eyebrow="LIVE CLIENT ACTIVITY" title="Client simulation" description="Run a bounded load test and watch client IDs observed in recent DNS traffic." /><Notice error={clientsInfo.error} loading={clientsInfo.loading && !clientsInfo.data} /><div className="metric-grid three"><Metric label="Observed clients" value={clientsInfo.data?.active_clients ?? 0} detail="Seen in the last five minutes" icon={Users} tone="blue" /><Metric label="Simulated clients" value={clientsInfo.data?.active_simulated_clients ?? 0} detail="Generated by the load test" icon={Activity} tone="violet" /><Metric label="Observed requests" value={clientsInfo.data?.total_observed_requests ?? 0} detail="Within the five minute window" icon={Globe2} tone="mint" /></div><div className="content-grid simulation-grid"><Panel title="Simulation setup" subtitle="Maximum 100 clients and 100 requests per client"><form className="stack-form" onSubmit={run}><label htmlFor="sim-clients">Simulated clients</label><input id="sim-clients" type="number" min="1" max="100" value={clients} onChange={(event) => setClients(Number(event.target.value))} /><label htmlFor="sim-requests">Requests per client</label><input id="sim-requests" type="number" min="1" max="100" value={requests} onChange={(event) => setRequests(Number(event.target.value))} /><button className="button primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Play size={16} />} Run simulation</button></form><p className="hint"><Clock3 size={16} /> Each run completes as a single API request.</p>{message && <div className="inline-message" role="status">{message}</div>}</Panel><Panel title="Latest result" subtitle="Performance summary from the last run">{result ? <div className="simulation-result"><div className="result-banner"><Check size={18} /> Simulation {result.status || 'finished'}</div><div className="result-grid">{[['Requests', result.total_requests], ['Succeeded', result.successful_requests], ['Failed', result.failed_requests], ['Rate', `${result.requests_per_second} req/s`], ['Average latency', `${result.average_latency_ms} ms`], ['P95 latency', `${result.p95_latency_ms} ms`], ['Blocked', result.blocked], ['Duration', `${result.duration_seconds} s`]].map(([label, value]) => <div className="result-stat" key={label}><span>{label}</span><strong>{value ?? '—'}</strong></div>)}</div></div> : <div className="empty-state"><Play size={22} /><strong>Ready to simulate</strong><span>Choose a small client batch and run it to see throughput.</span></div>}</Panel><Panel title="Recently observed clients" subtitle="Client IDs attached to DNS requests in the last five minutes"><div className="observed-client-note">The gateway reports clients that actually generated DNS queries. It does not scan Wi-Fi devices.</div>{observed.length ? <div className="table-scroll"><table><thead><tr><th>Client ID</th><th>Source</th><th>Requests</th><th>Last seen</th></tr></thead><tbody>{observed.map((item) => <tr key={item.client_id}><td className="domain-cell">{item.client_id}</td><td>{item.simulated ? 'Simulation' : 'DNS traffic'}</td><td>{item.request_count}</td><td>{item.last_seen ? new Date(item.last_seen).toLocaleTimeString() : '—'}</td></tr>)}</tbody></table></div> : <div className="empty-state compact"><Users size={21} /><strong>No recent DNS clients</strong><span>Clients appear here after their DNS traffic reaches the gateway.</span></div>}</Panel></div></>;
}

function SettingsPage({ refreshKey }) {
  const settings = useResource('/api/settings', refreshKey);
  const health = useResource('/api/health', refreshKey);
  return <><PageHeading eyebrow="GATEWAY CONFIGURATION" title="Settings & status" description="Review the active DNS settings and verify the API connection." action={<button type="button" className="button secondary" onClick={() => { settings.reload(); health.reload(); }}><RefreshCw size={15} /> Check connection</button>} /><Notice error={settings.error || health.error} loading={settings.loading && !settings.data} /><div className="content-grid settings-grid"><Panel title="DNS configuration" subtitle="Values reported by the backend"><dl className="details-list"><dt>DNS listener port</dt><dd>{settings.data?.dns_port ?? '—'}</dd><dt>Upstream resolver</dt><dd>{settings.data?.upstream_dns ?? '—'}</dd><dt>Risk threshold</dt><dd>{settings.data?.risk_threshold ?? '—'}</dd><dt>ML auto-blocking</dt><dd><span className="status-tag allowed">{settings.data?.ml_auto_block === false ? 'Off' : settings.data?.ml_auto_block ?? '—'}</span></dd></dl></Panel><Panel title="API connection" subtitle="Health endpoint status"><div className={`health-card ${health.error ? 'offline' : 'online'}`}>{health.error ? <X size={19} /> : <Check size={19} />}<div><strong>{health.error ? 'Connection failed' : health.data?.status === 'ok' ? 'Connected' : 'Checking'}</strong><span>{health.data?.service || health.error || 'Waiting for status'}</span></div></div><div className="details-list timestamp-row"><span>Last checked</span><strong>{health.updatedAt?.toLocaleTimeString() || 'Checking…'}</strong></div><div className="hint"><CircleHelp size={16} /> Settings are read from the API. Change server values in its environment configuration.</div></Panel></div></>;
}

export default App;
