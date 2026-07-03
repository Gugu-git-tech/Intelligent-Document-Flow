import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import {
  LayoutDashboard,
  Files,
  Upload,
  CheckSquare,
  BarChart3,
  Lightbulb,
  Users,
  Settings,
  LogOut,
  Menu,
  Search,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/documents", label: "Documents", icon: Files },
  { href: "/documents/upload", label: "Upload", icon: Upload },
  { href: "/approvals", label: "Approvals", icon: CheckSquare },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/insights", label: "AI Insights", icon: Lightbulb },
];

const adminItems = [
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [search, setSearch] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) setLocation(`/documents?search=${encodeURIComponent(search.trim())}`);
  };

  const NavLinks = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-sidebar-border">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-sm text-[hsl(220_45%_8%)] shadow-md shadow-cyan-500/30 shrink-0">
            DF
          </div>
          <span className="font-bold text-base">
            DocFlow <span className="text-cyan-400">AI</span>
          </span>
        </Link>
      </div>

      {/* Main nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            location === item.href ||
            (item.href !== "/dashboard" && location.startsWith(`${item.href}/`));
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-cyan-400/15 text-cyan-400 border border-cyan-400/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </div>
            </Link>
          );
        })}

        {/* Admin section */}
        <div className="pt-5 pb-1.5 px-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
            Admin
          </p>
        </div>
        {adminItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-cyan-400/15 text-cyan-400 border border-cyan-400/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </div>
            </Link>
          );
        })}
      </div>

      {/* User footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-1 mb-3">
          <div className="w-8 h-8 rounded-full bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center text-xs font-bold text-cyan-400 shrink-0">
            {user?.firstName?.charAt(0) ||
              user?.emailAddresses[0]?.emailAddress?.charAt(0)?.toUpperCase() ||
              "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.fullName || "User"}</p>
            <p className="text-xs text-muted-foreground truncate">
              {user?.primaryEmailAddress?.emailAddress}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-muted/50 text-sm"
          onClick={() => signOut({ redirectUrl: "/" })}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 border-r border-sidebar-border bg-sidebar shrink-0">
        <NavLinks />
      </aside>

      {/* Mobile */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden flex items-center h-14 px-4 border-b border-border bg-card shrink-0">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-60 p-0 bg-sidebar border-r border-sidebar-border">
              <NavLinks />
            </SheetContent>
          </Sheet>
          <div className="ml-3 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-xs text-[hsl(220_45%_8%)]">
              DF
            </div>
            <span className="font-bold text-sm">
              DocFlow <span className="text-cyan-400">AI</span>
            </span>
          </div>
        </header>

        {/* Desktop topbar */}
        <header className="hidden md:flex items-center gap-4 h-16 px-6 border-b border-border bg-card/60 shrink-0">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search documents, vendors, invoice #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-input border-border/60 focus-visible:ring-cyan-400/40 h-9"
            />
          </form>
          <div className="flex-1" />
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-cyan-400 relative">
            <Bell className="w-4.5 h-4.5" />
          </Button>
          <div className="flex items-center gap-2.5 pl-3 border-l border-border/50">
            <div className="w-8 h-8 rounded-full bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center text-xs font-bold text-cyan-400 shrink-0">
              {user?.firstName?.charAt(0) ||
                user?.emailAddresses[0]?.emailAddress?.charAt(0)?.toUpperCase() ||
                "U"}
            </div>
            <div className="text-sm">
              <p className="font-medium leading-tight">Welcome back{user?.firstName ? `, ${user.firstName}` : ""}</p>
              <p className="text-xs text-muted-foreground leading-tight">{user?.primaryEmailAddress?.emailAddress}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-background">
          <div className="max-w-6xl mx-auto p-5 md:p-8 h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
