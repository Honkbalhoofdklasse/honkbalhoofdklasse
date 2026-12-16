import AdminGate from '@/features/admin/components/AdminGate'
import PhotosScreen from '@/features/admin/screens/PhotosScreen'

export default function AdminPhotosPage() {
  return (
    <AdminGate permission="can_photos">
      <PhotosScreen />
    </AdminGate>
  )
}
