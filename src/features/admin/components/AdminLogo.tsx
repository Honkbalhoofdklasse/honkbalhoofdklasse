import Image from 'next/image'
import logo from '@/features/admin/assets/hk-logo.webp'

export default function AdminLogo() {
  return <Image src={logo} alt="Honkbal Hoofdklasse" width={272} height={172} priority />
}
