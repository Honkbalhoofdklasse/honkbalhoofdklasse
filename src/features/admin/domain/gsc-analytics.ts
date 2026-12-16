export type Totals = { clicks: number; impressions: number; ctr: number; position: number }
export type Point = { date: string; clicks: number; impressions: number }
export type QueryRow = {
  query: string
  clicks: number
  impressions: number
  ctr: number
  position: number
}
export type PageRow = {
  page: string
  clicks: number
  impressions: number
  ctr: number
  position: number
}
export type GeoRow = { country: string; clicks: number; impressions: number }
export type DeviceRow = { device: string; clicks: number; impressions: number }

export type GscData = {
  totals: Totals
  timeseries: Point[]
  queries: QueryRow[]
  pages: PageRow[]
  countries: GeoRow[]
  devices: DeviceRow[]
  error?: string
}

export const COUNTRY_NAMES: Record<string, string> = {
  nld: 'Nederland',
  deu: 'Duitsland',
  bel: 'België',
  jpn: 'Japan',
  usa: 'Verenigde Staten',
  gbr: 'Verenigd Koninkrijk',
  fra: 'Frankrijk',
  abw: 'Aruba',
  ven: 'Venezuela',
  aus: 'Australië',
  can: 'Canada',
  esp: 'Spanje',
  cuw: 'Curaçao',
  cur: 'Curaçao',
  ita: 'Italië',
  tha: 'Thailand',
  kor: 'Zuid-Korea',
  dom: 'Dominicaanse Republiek',
}

export const DEVICE_NAMES: Record<string, string> = {
  MOBILE: 'Telefoon',
  DESKTOP: 'Computer',
  TABLET: 'Tablet',
}

export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString('nl-NL')
}

export function fmtDecimal(n: number): string {
  return n.toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
