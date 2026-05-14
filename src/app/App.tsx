import { useEffect, useState } from 'react';
import { LayoutDashboard, Package, ShoppingCart, BookOpen, Trash2, BarChart3, Menu, X, LogOut } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { RawMaterials } from './components/RawMaterials';
import { FinishedGoods } from './components/FinishedGoods';
import { Recipes } from './components/Recipes';
import { Waste } from './components/Waste';
import { Analytics } from './components/Analytics';
import { Login } from './components/Login';

type Page = 'dashboard' | 'rawMaterials' | 'finishedGoods' | 'recipes' | 'waste' | 'analytics';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem('dayka-bakeshop-authenticated') === 'true');

  useEffect(() => {
    if (!isAuthenticated) {
      sessionStorage.removeItem('dayka-bakeshop-authenticated');
    }
  }, [isAuthenticated]);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('dayka-bakeshop-authenticated');
    setIsAuthenticated(false);
    setCurrentPage('dashboard');
    setSidebarOpen(true);
  };

  const navigation = [
    { id: 'dashboard' as Page, name: 'Dashboard', icon: LayoutDashboard },
    { id: 'rawMaterials' as Page, name: 'Raw Materials', icon: Package },
    { id: 'finishedGoods' as Page, name: 'Finished Goods', icon: ShoppingCart },
    { id: 'recipes' as Page, name: 'Recipe & BOM', icon: BookOpen },
    { id: 'waste' as Page, name: 'Waste Management', icon: Trash2 },
    { id: 'analytics' as Page, name: 'Analytics', icon: BarChart3 }
  ];

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'rawMaterials':
        return <RawMaterials />;
      case 'finishedGoods':
        return <FinishedGoods />;
      case 'recipes':
        return <Recipes />;
      case 'waste':
        return <Waste />;
      case 'analytics':
        return <Analytics />;
      default:
        return <Dashboard />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="size-full flex bg-background">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border overflow-hidden`}>
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg p-2">
              <img src="/src/imports/image.png" alt="Dayka Bakeshop" className="h-8" />
            </div>
          </div>
          <h2 className="mt-3">Inventory System</h2>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                currentPage === item.id
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="bg-sidebar-accent rounded-lg p-4">
            <p className="text-sidebar-accent-foreground text-sm">
              Need help? Contact support at support@dayka.ph
            </p>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-card border-b border-border p-4 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-muted rounded-lg"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p>Admin User</p>
              <p className="text-muted-foreground text-sm">Dayka Bakeshop</p>
            </div>
            <div className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
              A
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}