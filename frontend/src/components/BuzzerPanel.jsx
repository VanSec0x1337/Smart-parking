import { Bell, BellOff } from 'lucide-react';

export default function BuzzerPanel({ value, connected }) {
  // 0 = Tidak Aktif, 1 = Aktif, null = belum ada data
  const active = value === 1;
  const unknown = value === null || value === undefined || !connected;

  return (
    <div className={`card buzzer-panel ${unknown ? 'unknown' : active ? 'active flash' : 'idle'}`}>
      <div className="card-title">Buzzer</div>
      <div className="buzzer-icon">{active ? <Bell size={32} /> : <BellOff size={32} />}</div>
      <div className="buzzer-state">{unknown ? 'Menunggu Data' : active ? 'Aktif' : 'Tidak Aktif'}</div>
    </div>
  );
}
