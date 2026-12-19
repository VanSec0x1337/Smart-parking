import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import './App.css';

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');

  const navigateTo = (section) => {
    setActiveSection(section);
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        active={activeSection}
        onToggle={() => setCollapsed((value) => !value)}
        onNavigate={navigateTo}
      />
      <main className="main-area">
        <Dashboard />
      </main>
    </div>
  );
}
