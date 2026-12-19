import { ArrowDownToLine, ArrowUpFromLine, Radio } from 'lucide-react';

export default function SensorPanel({ label, value, connected, direction = 'in' }) {
  // Sensor infrared aktif LOW: 0 = kendaraan terdeteksi, 1 = standby.
  const detected = value === 0;
  const unknown = value === null || value === undefined || !connected;
  const Icon = direction === 'in' ? ArrowDownToLine : ArrowUpFromLine;
  const state = unknown ? 'Menunggu data' : detected ? 'Kendaraan terdeteksi' : 'Standby';

  return (
    <article className={`sensor-tile ${unknown ? 'is-unknown' : detected ? 'is-detected state-change' : 'is-standby'}`}>
      <div className="tile-topline"><span className={`tile-icon ${detected && !unknown ? 'icon-blue' : ''}`}><Icon size={19} /></span><span className={`sensor-live-dot ${unknown ? '' : detected ? 'active' : 'ready'}`} /></div>
      <div className="tile-label">{label}</div>
      <div className="tile-state"><span className={`status-dot ${unknown ? 'dot-muted' : detected ? 'dot-blue pulse' : 'dot-green'}`} />{state}</div>
      <div className="sensor-reading"><Radio size={13} /> INPUT DIGITAL <b>{unknown ? '--' : value === 0 ? 'LOW' : 'HIGH'}</b></div>
    </article>
  );
}
