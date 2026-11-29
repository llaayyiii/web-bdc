"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Award,
  ArrowLeft,
  Menu,
  X,
  Shield,
  QrCode,
  FolderGit2,
  Eye,
  EyeOff,
  LogOut,
  Megaphone,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { BdcDots } from "@/components/ui/BdcDots";

export function AdminSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [showEmail, setShowEmail] = useState(true);

  // Pulihkan preferensi tampil/sembunyi email (disimpan di browser)
  useEffect(() => {
    if (localStorage.getItem("bdc_admin_hide_email") === "1") {
      setShowEmail(false);
    }
  }, []);

  const toggleEmail = () => {
    setShowEmail((prev) => {
      const next = !prev;
      localStorage.setItem("bdc_admin_hide_email", next ? "0" : "1");
      return next;
    });
  };

  // Mode Proyektor Aktif (Live Presentation): sembunyikan sidebar otomatis
  if (pathname.includes("/presenter")) {
    return null;
  }

  const navItems = [
    {
      name: "Ringkasan Analitik",
      href: "/admin",
      icon: LayoutDashboard,
      code: "01",
    },
    {
      name: "Sesi Pertemuan & QR",
      href: "/admin/sessions",
      icon: QrCode,
      code: "02",
    },
    {
      name: "Tugas & Essay",
      href: "/admin/assignments",
      icon: FolderGit2,
      code: "03",
    },
    {
      name: "Manajemen Mahasiswa",
      href: "/admin/students",
      icon: Users,
      code: "04",
    },
    {
      name: "Editor Sertifikat",
      href: "/admin/certificates",
      icon: Award,
      code: "05",
    },
    {
      name: "Manajemen Pengguna",
      href: "/admin/users",
      icon: Shield,
      code: "06",
    },
    {
      name: "Info Lomba & Event",
      href: "/admin/competitions",
      icon: Megaphone,
      code: "07",
    },
    {
      name: "Manajemen Materi",
      href: "/admin/courses",
      icon: BookOpen,
      code: "08",
    },
  ];

  return (
    <>
      {/* Mobile Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#f4f3ea] text-bdc-midnight border-b border-[#d9dfd7] sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-bdc-midnight text-bdc-yellow flex items-center justify-center font-pixel text-xs border border-bdc-midnight shadow-retro-sm">
            ADM
          </div>
          <span className="font-space font-bold text-sm text-bdc-midnight">Admin Panel BDC</span>
          <BdcDots size="sm" />
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="retro-btn p-1.5 rounded-xl bg-white border border-[#d9dfd7] text-bdc-midnight shadow-retro-sm"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 ${
          isCollapsed ? "lg:w-16" : "lg:w-64"
        } bg-[#f4f3ea] text-slate-700 flex flex-col border-r border-[#d9dfd7] transition-[width,transform] duration-200 overflow-hidden font-sans ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div
          className={`border-b border-[#d9dfd7] ${
            isCollapsed ? "p-5 lg:px-2 lg:py-4" : "p-5"
          }`}
        >
          {isCollapsed && (
            <div className="hidden lg:flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                aria-label="Tampilkan sidebar admin"
                title="Tampilkan sidebar admin"
                className="p-1.5 rounded-xl hover:bg-[#eae9dc] transition-colors cursor-pointer"
              >
                <Image
                  src="/logo.svg"
                  alt="BDC Logo"
                  width={48}
                  height={27}
                  className="h-7 w-auto object-contain"
                />
              </button>
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                aria-label="Buka menu sidebar admin"
                title="Buka menu sidebar admin"
                className="retro-btn p-1.5 rounded-xl bg-white border border-[#d9dfd7] text-bdc-midnight shadow-retro-sm transition-colors cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className={isCollapsed ? "lg:hidden" : ""}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src="/logo.svg"
                  alt="BDC Logo"
                  width={48}
                  height={27}
                  className="h-8 w-auto object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-space font-bold text-sm text-bdc-midnight tracking-tight truncate">
                      Admin BDC
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-bdc-yellow text-bdc-midnight border border-bdc-midnight shadow-retro-sm uppercase shrink-0">
                      Curator
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 font-medium block truncate">
                    Biro Kemahasiswaan UTDI
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                aria-label="Sembunyikan sidebar admin"
                title="Sembunyikan sidebar admin"
                className="hidden lg:inline-flex retro-btn p-1.5 rounded-xl bg-white border border-[#d9dfd7] text-bdc-midnight shadow-retro-sm shrink-0 cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 pt-3 border-t border-[#d9dfd7] flex items-center justify-between">
              <span className="font-mono text-[10px] text-bdc-blue font-bold tracking-wider">
                [ ADMIN CONSOLE ]
              </span>
              <BdcDots size="sm" />
            </div>
          </div>
        </div>

        {/* Links */}
        <nav
          className={`flex-1 p-3 space-y-1.5 overflow-y-auto ${
            isCollapsed ? "lg:px-2" : ""
          }`}
        >
          <div
            className={`px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 ${
              isCollapsed ? "lg:hidden" : ""
            }`}
          >
            [ ADMINISTRASI AKADEMIK ]
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                title={item.name}
                aria-label={item.name}
                className={`retro-btn flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                  isCollapsed ? "lg:justify-center lg:px-0" : ""
                } ${
                  isActive
                    ? "bg-bdc-navy text-white shadow-[3px_3px_0_#000741] border border-bdc-midnight"
                    : "text-slate-700 hover:bg-[#fffefa] hover:text-bdc-midnight hover:shadow-retro-sm border border-transparent hover:border-[#d9dfd7]"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-bdc-yellow" : "text-slate-500"}`} />
                <span className={`flex-1 ${isCollapsed ? "lg:hidden" : ""}`}>{item.name}</span>
                <span
                  className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${
                    isCollapsed ? "lg:hidden" : ""
                  } ${
                    isActive ? "bg-white/20 text-white" : "text-slate-400 bg-black/5"
                  }`}
                >
                  {item.code}
                </span>
              </Link>
            );
          })}

          <div className="pt-6 mt-6 border-t border-[#d9dfd7]">
            <Link
              href="/dashboard"
              title="Buka Portal Mahasiswa"
              aria-label="Buka Portal Mahasiswa"
              className={`retro-btn flex items-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold text-bdc-midnight bg-[#fffefa] hover:bg-white border border-[#d9dfd7] shadow-retro-sm transition-all ${
                isCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <ArrowLeft className="w-4 h-4 text-bdc-blue shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>Buka Portal Mahasiswa</span>
            </Link>
          </div>
        </nav>

        {/* Footer info card */}
        <div
          className={`p-3 border-t border-[#d9dfd7] ${
            isCollapsed ? "lg:hidden" : ""
          }`}
        >
          <div className="p-3 rounded-2xl bg-[#fffefa] border border-[#d9dfd7] shadow-retro-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-bdc-midnight text-bdc-yellow font-pixel text-xs flex items-center justify-center shrink-0 border border-bdc-midnight shadow-retro-sm">
              SA
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-space text-xs font-bold text-bdc-midnight truncate">Super Admin BDC</p>
              <p className="font-mono text-[10px] text-slate-500 truncate">
                {showEmail ? "admin@utdi.ac.id" : "••••••••••"}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleEmail}
              aria-label={showEmail ? "Sembunyikan alamat email" : "Tampilkan alamat email"}
              title={showEmail ? "Sembunyikan email" : "Tampilkan email"}
              className="retro-btn p-1.5 rounded-lg bg-[#EFF0F0] hover:bg-white border border-[#d9dfd7] text-slate-400 hover:text-bdc-midnight shadow-retro-sm shrink-0"
            >
              {showEmail ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
            <form action={logoutAction}>
              <button
                type="submit"
                title="Keluar dari Akun"
                aria-label="Keluar dari Akun"
                className="retro-btn p-1.5 rounded-lg bg-[#EFF0F0] hover:bg-rose-50 border border-[#d9dfd7] text-slate-400 hover:text-rose-600 shadow-retro-sm shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
