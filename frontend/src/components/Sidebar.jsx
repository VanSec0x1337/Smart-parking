import { Activity, BarChart3, ChevronLeft, ChevronRight, LayoutDashboard, RadioTower } from 'lucide-react';

const navigation = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'reports', label: 'Laporan aktivitas', icon: BarChart3 },
];

export default function Sidebar({ active, collapsed, onToggle, onNavigate }) {
  return (
    <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="sidebar-brand">
        <div className="logo-mark"><RadioTower size={21} strokeWidth={2.2} /></div>
        {!collapsed && <div className="brand-copy"><span className="logo-title">PARK<span>SYNC</span></span><span className="logo-sub">IoT CONTROL CENTER</span></div>}
      </div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="sidebar-nav">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button key={id} title={collapsed ? label : undefined} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
            <Icon size={18} strokeWidth={1.8} /><span>{!collapsed && label}</span>
            {active === id && !collapsed && <i className="nav-indicator" />}
          </button>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      {!collapsed && <div className="sidebar-device"><span className="device-orbit"><RadioTower size={16} /></span><span><b>Arduino Nano</b><small>USB serial monitoring</small></span></div>}
      <button className="collapse-button" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed ? <ChevronRight size={17} /> : <><ChevronLeft size={17} /><span>Collapse sidebar</span></>}
      </button>
      {!collapsed && <div className="sidebar-footer"><span className="footer-mark">PS</span><span>Smart Parking System<small>Monitoring suite · v2.0</small></span></div>}
    </aside>
  );
}
