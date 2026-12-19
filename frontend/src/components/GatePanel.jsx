import { DoorOpen, DoorClosed } from 'lucide-react';

export default function GatePanel({ value, connected }) {
  // 0 = Tertutup, 1 = Terbuka, null = belum ada data
  const open = value === 1;
  const unknown = value === null || value === undefined || !connected;

  return (
    <div className={`card gate-panel ${unknown ? 'unknown' : open ? 'open flash' : 'closed'}`}>
      <div className="card-title">Palang Gerbang</div>
      <div className="gate-icon">
        {unknown ? <DoorClosed size={36} /> : open ? <DoorOpen size={36} /> : <DoorClosed size={36} />}
      </div>
      <div className="gate-state">{unknown ? 'Menunggu Data' : open ? 'Terbuka' : 'Tertutup'}</div>
    </div>
  );
}
