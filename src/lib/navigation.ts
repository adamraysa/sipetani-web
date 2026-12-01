import {
  LayoutDashboard,
  Bell,
  Sliders,
  PhoneCall,
  Download,
  FileClock,
  UserCog,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  adminOnly?: boolean
}

export const NAVIGATION_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Peringatan', path: '/peringatan', icon: Bell },
  { label: 'Threshold', path: '/threshold', icon: Sliders },
  { label: 'Kontak Notifikasi', path: '/kontak-notifikasi', icon: PhoneCall },
  { label: 'Unduh Laporan', path: '/unduh-laporan', icon: Download },
  { label: 'Catatan Kejadian', path: '/catatan-kejadian', icon: FileClock },
  { label: 'Kelola User', path: '/kelola-user', icon: UserCog, adminOnly: true },
]
