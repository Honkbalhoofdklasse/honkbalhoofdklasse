import AdminGate from '@/features/admin/components/AdminGate'
import AnalyticsScreen from '@/features/admin/screens/AnalyticsScreen'

export default function AdminAnalyticsPage() {
  return (
    <AdminGate section="analytics">
      <AnalyticsScreen />
    </AdminGate>
  )
}
