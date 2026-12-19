import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowDownLeft, ArrowUpRight, AudioLines, BellRing, CarFront, Check, Clock3, DoorOpen, RadioTower, RefreshCw, Signal, TrendingUp } from 'lucide-react';
import SensorPanel from '../components/SensorPanel.jsx';

const API = 'http://localhost:5000/api';
const CAPACITY = 4;
const filters = [{ id: 'today', label: 'Hari ini' }, { id: '7d', label: '7 hari' }, { id: '30d', label: '30 hari' }];
const num = new Intl.NumberFormat('id-ID');
const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const date = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function Metric({ icon: Icon, label, value, note, tone = 'blue', suffix = '' }) {
  return <article className={`metric-card metric-${tone}`}><div className="metric-top"><span className="metric-icon"><Icon size={17} /></span><span className="metric-note">{note}</span></div><div className="metric-number">{value}<small>{suffix}</small></div><div className="metric-label">{label}</div></article>;
}
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><b>{label}</b>{payload.map((item) => <span key={item.dataKey} className={`tooltip-${item.dataKey}`}><i />{item.name}: {item.value}</span>)}</div>;
}
function SensorPill({ label, value, connected }) {
  const detected = value === 0;
  return <span className={`sensor-pill ${!connected || value == null ? 'pill-unknown' : detected ? 'pill-active' : 'pill-idle'}`}><i />{label}: {!connected || value == null ? 'Menunggu' : detected ? 'Terdeteksi' : 'Standby'}</span>;
}

export default function Dashboard() {
  const [status, setStatus] = useState(null);
  const [report, setReport] = useState(null);
  const [range, setRange] = useState('today');
  const [now, setNow] = useState(new Date());
  const [reportError, setReportError] = useState(false);

  useEffect(() => {
    let alive = true;
    let tick = 0;
    const poll = async () => {
      try {
        const response = await fetch(`${API}/status`);
        if (!response.ok) throw new Error('status request failed');
        const data = await response.json();
        if (alive) setStatus(data);
      } catch {
        if (alive) setStatus((old) => old ? { ...old, connected: false } : null);
      }
      tick += 1;
      if (tick === 1 || tick % 5 === 0) {
        try {
          const response = await fetch(`${API}/reports?range=${range}`);
          if (!response.ok) throw new Error('report request failed');
          const data = await response.json();
          if (alive) { setReport(data); setReportError(false); }
        } catch {
          if (alive) setReportError(true);
        }
      }
    };
    poll();
    const pollTimer = setInterval(poll, 1000);
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    return () => { alive = false; clearInterval(pollTimer); clearInterval(clockTimer); };
  }, [range]);

  const connected = status?.connected === true;
  const count = status?.carCount ?? null;
  const occupied = count === null ? null : Math.max(0, Math.min(CAPACITY, count));
  const available = occupied === null ? null : CAPACITY - occupied;
  const percent = occupied === null ? 0 : Math.round(occupied / CAPACITY * 100);
  const full = occupied !== null && occupied >= CAPACITY;
  const today = report?.today || null;
  const overall = report?.overall || null;
  const selectedTotal = report?.selected?.total || 0;
  const activities = report?.activities || [];
  const hourly = report?.hourly || [];
  const daily = report?.daily || [];

  return <div className="dashboard-shell">
    <header className="dashboard-header" id="overview">
      <div className="header-copy"><div className="eyebrow"><i /> SMART FACILITY / PARKING</div><h1>Smart Parking <span>Dashboard</span></h1><p>Ringkasan operasional dan telemetri parkir secara langsung.</p></div>
      <div className="header-tools"><div className="header-clock"><span>{date.format(now)}</span><b>{time.format(now)}</b></div><div className="live-indicator"><i />LIVE MONITORING</div><div className={`connection-badge ${connected ? 'connected' : 'disconnected'}`}><span className="connection-lamp" /><span><b>{connected ? 'Arduino terhubung' : 'Arduino terputus'}</b><small>{connected ? `Sinkron ${time.format(status.lastUpdate)}` : 'Menunggu koneksi USB serial'}</small></span></div></div>
    </header>

    <section className="overview-layout" aria-label="Ringkasan kapasitas parkir">
      <article className={`occupancy-card ${full ? 'occupancy-full' : ''}`}>
        <div className="occupancy-topline"><span className="section-kicker">OCCUPANCY OVERVIEW</span><span className={`occupancy-state ${full ? 'full-state' : ''}`}><i />{count === null ? 'MENUNGGU DATA' : full ? 'KAPASITAS PENUH' : 'OPERASIONAL'}</span></div>
        <div className="occupancy-main"><div className="occupancy-count"><strong>{count === null ? '—' : num.format(count)}</strong><span>kendaraan<br />sedang parkir</span></div><div className="capacity-info"><span>Kapasitas terpakai</span><b>{count === null ? '—' : `${percent}%`}</b><div className="capacity-track"><i style={{ width: `${percent}%` }} /></div><small>{count === null ? 'Menunggu data Arduino' : `${occupied} dari ${CAPACITY} kendaraan`}</small></div></div>
        <div className="occupancy-footer"><div className="capacity-label"><span><i className="legend-filled" />Terisi</span><span><i className="legend-empty" />Tersedia</span></div><div className="capacity-segments">{Array.from({ length: CAPACITY }, (_, i) => <i key={i} className={occupied !== null && i < occupied ? 'segment-filled' : ''} />)}</div><div className="capacity-footnote">Visualisasi kapasitas berdasarkan penghitung Arduino, bukan sensor slot.</div></div>
      </article>
      <div className="metric-stack"><Metric icon={CarFront} label="Kendaraan di area" value={count === null ? '—' : num.format(count)} note="LIVE COUNT" suffix={count === null ? '' : ` / ${CAPACITY}`} /><Metric icon={Check} label="Kapasitas tersedia" value={available === null ? '—' : num.format(available)} note="ESTIMASI" tone={full ? 'orange' : 'cyan'} suffix={available === null ? '' : ' kendaraan'} /><Metric icon={TrendingUp} label="Utilisasi parkir" value={count === null ? '—' : percent} note="OCCUPANCY" tone={full ? 'orange' : 'violet'} suffix={count === null ? '' : '%'} /></div>
    </section>

    <section className="monitoring-section" id="monitoring"><div className="section-heading"><div><div className="eyebrow">HARDWARE TELEMETRY</div><h2>Monitoring perangkat</h2></div><div className="refresh-note"><RefreshCw size={13} /> Update setiap 1 detik</div></div>
      <div className="monitor-grid">
        <article className="monitor-card sensors-card"><div className="monitor-card-heading"><span className="monitor-icon"><Signal size={17} /></span><div><b>Sensor infrared</b><small>Input deteksi kendaraan</small></div><span className="micro-label">2 INPUT</span></div><div className="sensor-tiles"><SensorPanel label="Arah masuk" value={status?.sensorMasuk} connected={connected} direction="in" /><SensorPanel label="Arah keluar" value={status?.sensorKeluar} connected={connected} direction="out" /></div><div className="sensor-logic-note"><span>LOW</span> terdeteksi <i>·</i> HIGH standby</div></article>
        <article className={`monitor-card device-card ${status?.gateState === 1 && connected ? 'device-open' : ''}`}><div className="monitor-card-heading"><span className="monitor-icon"><DoorOpen size={17} /></span><div><b>Palang gerbang</b><small>Satu servo · masuk &amp; keluar</small></div></div><div className="gate-visual"><span className={`gate-symbol ${status?.gateState === 1 && connected ? 'gate-is-open' : ''}`}><i className="gate-post" /><i className="gate-arm" /></span></div><div className="device-status"><i className={`device-status-dot ${connected && status?.gateState != null ? status.gateState === 1 ? 'dot-blue' : 'dot-green' : 'dot-muted'}`} /><b>{!connected || status?.gateState == null ? 'Menunggu data' : status.gateState === 1 ? 'Terbuka' : 'Tertutup'}</b><span className="device-auto">OTOMATIS</span></div></article>
        <article className={`monitor-card device-card buzzer-card ${status?.buzzer === 1 && connected ? 'buzzer-is-active' : ''}`}><div className="monitor-card-heading"><span className="monitor-icon"><AudioLines size={17} /></span><div><b>Buzzer</b><small>Indikator kondisi penuh</small></div></div><div className="buzzer-visual"><span className="buzzer-halo">{status?.buzzer === 1 && connected ? <BellRing size={30} /> : <AudioLines size={29} />}</span><i className="buzzer-wave wave-one" /><i className="buzzer-wave wave-two" /></div><div className="device-status"><i className={`device-status-dot ${connected && status?.buzzer != null ? status.buzzer === 1 ? 'dot-orange' : 'dot-green' : 'dot-muted'}`} /><b>{!connected || status?.buzzer == null ? 'Menunggu data' : status.buzzer === 1 ? 'Aktif · parkir penuh' : 'Tidak aktif'}</b></div></article>
      </div><div className="monitor-bottomline"><div className="last-activity"><span><Activity size={16} /></span><div><small>AKTIVITAS TERAKHIR DARI ARDUINO</small><b>{connected && status?.lastActivity ? status.lastActivity : 'Belum ada aktivitas'}</b></div></div><div className="latest-sensor-states"><SensorPill label="Masuk" value={status?.sensorMasuk} connected={connected} /><SensorPill label="Keluar" value={status?.sensorKeluar} connected={connected} /></div></div>
    </section>

    <section className="reports-section" id="reports"><div className="section-heading report-heading"><div><div className="eyebrow">PARKING ANALYTICS</div><h2>Laporan kendaraan</h2><p>Rekap kejadian valid dari perubahan sensor infrared.</p></div><div className="range-switch">{filters.map((item) => <button key={item.id} className={range === item.id ? 'selected' : ''} onClick={() => setRange(item.id)}>{item.label}</button>)}</div></div>
      {reportError && <div className="report-alert">Tidak dapat mengambil laporan dari backend. Riwayat akan tampil saat API laporan tersedia.</div>}
      <div className="report-metrics"><Metric icon={ArrowDownLeft} label="Masuk hari ini" value={today ? num.format(today.masuk) : '—'} note="HARI INI" tone="green" /><Metric icon={ArrowUpRight} label="Keluar hari ini" value={today ? num.format(today.keluar) : '—'} note="HARI INI" tone="cyan" /><Metric icon={ArrowDownLeft} label="Total masuk" value={overall ? num.format(overall.masuk) : '—'} note="TERSIMPAN" tone="blue" /><Metric icon={ArrowUpRight} label="Total keluar" value={overall ? num.format(overall.keluar) : '—'} note="TERSIMPAN" tone="violet" /></div>
      <div className="charts-grid">
        <article className="chart-card"><div className="chart-heading"><div><h3>Arus kendaraan per jam</h3><p>{range === 'today' ? 'Distribusi aktivitas hari ini' : `Distribusi aktivitas · ${filters.find((item) => item.id === range)?.label}`}</p></div><span className="chart-total"><b>{num.format(selectedTotal)}</b><small>pergerakan</small></span></div><div className="chart-legend"><span><i className="legend-in" />Masuk</span><span><i className="legend-out" />Keluar</span></div><div className="chart-body">{hourly.length && selectedTotal ? <ResponsiveContainer width="100%" height="100%"><BarChart data={hourly} margin={{ top: 8, right: 5, left: -22, bottom: 0 }} barGap={3}><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#26344b" /><XAxis dataKey="hour" tick={{ fill: '#8291a9', fontSize: 10 }} tickLine={false} axisLine={false} interval={range === 'today' ? 2 : 3} /><YAxis allowDecimals={false} tick={{ fill: '#8291a9', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(73, 130, 255, .08)' }} /><Bar dataKey="masuk" name="Masuk" fill="#45a6ff" radius={[4, 4, 0, 0]} maxBarSize={13} /><Bar dataKey="keluar" name="Keluar" fill="#42d8cc" radius={[4, 4, 0, 0]} maxBarSize={13} /></BarChart></ResponsiveContainer> : <div className="chart-empty"><span><Activity size={18} /></span><b>Belum ada pergerakan pada periode ini</b><small>Grafik terisi setelah event sensor tercatat.</small></div>}</div></article>
        <article className="chart-card"><div className="chart-heading"><div><h3>Tren aktivitas harian</h3><p>Perbandingan kendaraan masuk dan keluar</p></div><span className="trend-icon"><TrendingUp size={17} /></span></div><div className="chart-legend"><span><i className="legend-in" />Masuk</span><span><i className="legend-out" />Keluar</span></div><div className="chart-body">{daily.length && selectedTotal ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={daily} margin={{ top: 10, right: 7, left: -22, bottom: 0 }}><defs><linearGradient id="entryGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#45a6ff" stopOpacity={0.28} /><stop offset="95%" stopColor="#45a6ff" stopOpacity={0} /></linearGradient><linearGradient id="exitGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#42d8cc" stopOpacity={0.23} /><stop offset="95%" stopColor="#42d8cc" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#26344b" /><XAxis dataKey="label" tick={{ fill: '#8291a9', fontSize: 10 }} tickLine={false} axisLine={false} interval={range === '30d' ? 4 : range === '7d' ? 0 : 5} /><YAxis allowDecimals={false} tick={{ fill: '#8291a9', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Area type="monotone" dataKey="masuk" name="Masuk" stroke="#45a6ff" strokeWidth={2} fill="url(#entryGradient)" activeDot={{ r: 4 }} /><Area type="monotone" dataKey="keluar" name="Keluar" stroke="#42d8cc" strokeWidth={2} fill="url(#exitGradient)" activeDot={{ r: 4 }} /></AreaChart></ResponsiveContainer> : <div className="chart-empty"><span><TrendingUp size={18} /></span><b>Belum ada tren untuk ditampilkan</b><small>Data historis hanya berasal dari event sensor valid.</small></div>}</div></article>
      </div>
      <article className="history-card"><div className="history-heading"><div><h3>Riwayat aktivitas</h3><p>Event terbaru yang disimpan backend secara lokal</p></div><span className="history-count"><i />{num.format(activities.length)} event</span></div><div className="history-table-wrap"><table><thead><tr><th>NO.</th><th>WAKTU</th><th>AKTIVITAS</th><th>STATUS SENSOR</th><th>KETERANGAN</th></tr></thead><tbody>{activities.length ? activities.map((item, index) => <tr key={item.id}><td className="row-number">{String(index + 1).padStart(2, '0')}</td><td className="row-time"><Clock3 size={13} />{new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(item.timestamp))}</td><td><span className={`event-tag event-${item.type}`}>{item.type === 'masuk' ? <ArrowDownLeft size={13} /> : item.type === 'keluar' ? <ArrowUpRight size={13} /> : item.type === 'full' ? <BellRing size={13} /> : <DoorOpen size={13} />}{item.activity}</span></td><td><span className="table-sensor"><i />{item.sensorStatus}</span></td><td className="row-description">{item.description}</td></tr>) : <tr><td colSpan="5"><div className="history-empty"><span><Activity size={20} /></span><b>Belum ada aktivitas tercatat</b><small>Event tercatat satu kali ketika sensor berubah dari HIGH ke LOW.</small></div></td></tr>}</tbody></table></div><div className="history-footnote"><span><RadioTower size={13} /> Sumber data: Arduino Nano via USB Serial</span><span>Data persisten di backend · activities.json</span></div></article>
    </section>
    <footer className="dashboard-footer"><span>© {now.getFullYear()} ParkSync Monitoring System</span><span><i />Dashboard diperbarui otomatis <i /> Kapasitas maks. {CAPACITY} kendaraan</span></footer>
  </div>;
}
