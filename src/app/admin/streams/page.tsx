import AdminGate from '@/features/admin/components/AdminGate'
import StreamsScreen from '@/features/admin/screens/StreamsScreen'

export default function StreamsPage() {
  return (
    <AdminGate section="streams">
      <StreamsScreen />
    </AdminGate>
  )
}
