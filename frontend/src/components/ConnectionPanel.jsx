import { Wifi, WifiOff } from 'lucide-react';

export default function ConnectionPanel({ connected, lastUpdate }) {
  const time = lastUpdate
    ? new Date(lastUpdate).toLocaleTimeString('id-ID')
    : null;

  return (
    <div className={`card connection-card ${connected ? 'conn-on' : 'conn-off'}`}>
      <div className={`conn-pulse ${connected ? 'on' : 'off'}`}>
        {connected ? <Wifi size={22} /> : <WifiOff size={22} />}
      </div>
      <div>
        <div className="card-title">Status Koneksi Arduino</div>
        <div className={`conn-text ${connected ? 'green' : 'red'}`}>
          {connected ? 'Terhubung' : 'Terputus'}
        </div>
        <div className="status-subtitle">
          {time ? `Update terakhir: ${time}` : 'Belum ada data dari Arduino'}
        </div>
      </div>
    </div>
  );
}
