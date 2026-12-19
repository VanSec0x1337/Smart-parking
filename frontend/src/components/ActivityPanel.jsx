import { ArrowUpCircle, ArrowDownCircle } from 'lucide-react';

export default function ActivityPanel({ value, connected }) {
  const masuk = value === 'Kendaraan Masuk';
  const keluar = value === 'Kendaraan Keluar';
  const unknown = !connected || !value;

  return (
    <div className={`card activity-panel ${unknown ? 'unknown' : masuk ? 'in flash' : 'out flash'}`}>
      <div className="card-title">Aktivitas Terakhir</div>
      <div className="activity-icon">
        {unknown ? null : masuk ? <ArrowUpCircle size={32} /> : <ArrowDownCircle size={32} />}
      </div>
      <div className="activity-state">
        {unknown ? 'Menunggu Data' : masuk ? 'Kendaraan Masuk' : keluar ? 'Kendaraan Keluar' : value}
      </div>
    </div>
  );
}
