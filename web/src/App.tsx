import { NavLink, Route, Routes } from 'react-router-dom';
import OrdersPage from './pages/OrdersPage';
import OrderPage from './pages/OrderPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              ЛК
            </span>
            <span className="hidden sm:inline">Кабинет покупателя</span>
          </NavLink>
          <nav className="flex items-center gap-1 text-sm">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 transition-colors ${
                  isActive ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              Мои заявки
            </NavLink>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 transition-colors ${
                  isActive ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              Админ-панель
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <Routes>
          <Route path="/" element={<OrdersPage />} />
          <Route path="/orders/:number" element={<OrderPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-400">
        Учебный прототип. Все данные вымышленные и не используются для реальных платежей.
      </footer>
    </div>
  );
}

function NotFound() {
  return (
    <div className="py-20 text-center text-slate-500">
      Страница не найдена. <NavLink to="/" className="text-blue-600 underline">К списку заявок</NavLink>
    </div>
  );
}