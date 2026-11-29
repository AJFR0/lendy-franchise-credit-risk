import { createBrowserRouter, RouterProvider, NavLink, Outlet } from 'react-router';
import { useState } from 'react';
import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, useIsMobile } from '@databricks/appkit-ui/react';
import { Menu, UserRound } from 'lucide-react';
import { PortfolioPage } from './pages/portfolio/PortfolioPage';
import { QueuePage } from './pages/queue/QueuePage';
import { RegistryPage } from './pages/registry/RegistryPage';
import { FilingPage } from './pages/registry/FilingPage';
import { GeniePage } from './pages/genie/GeniePage';
import { useMe } from './lib/useMe';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`;

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`;

type NavLinkClassFn = (props: { isActive: boolean }) => string;

const LINKS: { to: string; label: string; end?: boolean }[] = [
  { to: '/', label: 'Portfolio', end: true },
  { to: '/queue', label: 'Underwriting queue' },
  { to: '/registry', label: 'Franchise registry' },
  { to: '/genie', label: 'Ask Genie' },
];

function NavLinks({ className, linkClass, onClick }: { className?: string; linkClass: NavLinkClassFn; onClick?: () => void }) {
  return (
    <nav className={className}>
      {LINKS.map((l) => (
        <NavLink key={l.to} to={l.to} end={l.end} className={linkClass} onClick={onClick}>
          {l.label}
        </NavLink>
      ))}
    </nav>
  );
}

function Layout() {
  const isMobile = useIsMobile();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const me = useMe();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 flex items-center gap-5 border-b bg-card/95 px-4 py-2.5 backdrop-blur md:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--brand)] text-sm font-bold text-primary-foreground">L</div>
          <div className="leading-tight">
            <h1 className="text-sm font-semibold text-foreground">Lendy</h1>
            <div className="text-xs text-muted-foreground">Franchise credit desk</div>
          </div>
        </div>
        <NavLinks className="hidden gap-1 md:flex" linkClass={navLinkClass} />
        <div className="ml-auto hidden items-center gap-2 text-xs text-muted-foreground md:flex">
          <UserRound className="h-4 w-4" />
          <span>{me?.email ?? 'Signed in'}</span>
        </div>
        <div className="ml-auto md:hidden">
          {/* Gate on isMobile so the portaled sheet can't linger on desktop. */}
          <Sheet open={mobileNavOpen && isMobile} onOpenChange={setMobileNavOpen}>
            <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open navigation</span>
            </Button>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <NavLinks className="flex flex-col gap-1" linkClass={mobileNavLinkClass} onClick={() => setMobileNavOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>
      <footer className="border-t px-6 py-3 text-xs text-muted-foreground">
        Prototype on public data: SBA 7(a) franchise loans and state-filed Franchise Disclosure Documents. Not Lendy's own book.
      </footer>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <PortfolioPage /> },
      { path: '/queue', element: <QueuePage /> },
      { path: '/registry', element: <RegistryPage /> },
      { path: '/registry/filing', element: <FilingPage /> },
      { path: '/genie', element: <GeniePage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
