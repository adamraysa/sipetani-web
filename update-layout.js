const fs = require('fs')

let part2 = `
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<UserSession | null>(null)
  const [sensorOnline, setSensorOnline] = useState<boolean>(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch('/api/session')
        if (res.ok) {
          const json = await res.json()
          if (json.success) {
            setUser(json.data.user)
            setSensorOnline(json.data.sensorOnline)
          }
        } else if (res.status === 401) {
          router.push('/login')
        }
      } catch (err) {
        console.error('Failed to fetch session:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchSession()
    const interval = setInterval(fetchSession, 45000)
    return () => clearInterval(interval)
  }, [router])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('Logout failed:', err)
    }
  }

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Peringatan', href: '/peringatan', icon: AlertTriangle },
    { name: 'Threshold', href: '/threshold', icon: Sliders },
    { name: 'Kontak Notifikasi', href: '/kontak-notifikasi', icon: Bell },
    { name: 'Unduh Laporan', href: '/unduh-laporan', icon: FileText },
    { name: 'Catatan Kejadian', href: '/catatan-kejadian', icon: ClipboardList },
    {
      name: 'Kelola User',
      href: '/kelola-user',
      icon: Users,
      adminOnly: true,
    },
  ]

  const currentNavItem = navItems.find((item) => pathname.startsWith(item.href))
  const pageTitle = currentNavItem ? currentNavItem.name : 'Dashboard'

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#0F4C29] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-[#0F4C29] font-medium">Memuat SIPETANI...</p>
        </div>
      </div>
    )
  }
`

fs.appendFileSync('src/app/(dashboard)/layout.tsx', part2, 'utf8')
console.log('Part 2 appended')

