import { getDb, getStorage } from './firebase'

async function dynamicImport(name: string): Promise<any> {
  try {
    const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>
    return await importer(name)
  } catch {
    throw new Error('missing-module')
  }
}

export type City = { id: string; name: string; region?: string; country: string }
export type Masjid = {
  id: string
  name: string
  address?: string
  website?: string
  stream_url?: string
  timetable_url?: string
  receiver_frequency?: string
  receiver_tone?: string
  fajr?: string
  zuhr?: string
  asr?: string
  maghrib?: string
  isha?: string
  jummah_1?: string
  jummah_2?: string
  timetable_pdf_url?: string
  pdf_urls?: {
    fajr?: string
    zuhr?: string
    asr?: string
    maghrib?: string
    isha?: string
    jummah_1?: string
    jummah_2?: string
  }
  weekly_schedule?: {
    week_start?: string
    week_end?: string
    fajr?: string
    zuhr?: string
    asr?: string
    maghrib?: string
    isha?: string
    jummah_1?: string
    jummah_2?: string
  }
}

export type PrayerKey = 'fajr' | 'zuhr' | 'asr' | 'maghrib' | 'isha' | 'jummah_1' | 'jummah_2'

const demoCities: City[] = [
  { id: 'makkah', name: 'Makkah', region: 'Makkah Province', country: 'Saudi Arabia' },
  { id: 'madinah', name: 'Madinah', region: 'Madinah Province', country: 'Saudi Arabia' },
  { id: 'leicester', name: 'Leicester', region: 'Leicestershire', country: 'UK' },
]
const demoMasjids: Record<string, Masjid[]> = {
  makkah: [
    { id: 'haram', name: 'Masjid al-Haram', address: 'Makkah', website: 'https://www.gph.gov.sa', fajr: '05:20', zuhr: '12:10', asr: '15:30', maghrib: '17:45', isha: '19:00', jummah_1: '12:15', jummah_2: '13:30', timetable_pdf_url: '' },
  ],
  madinah: [
    { id: 'nabawi', name: 'Masjid an-Nabawi', address: 'Madinah', website: 'https://www.gph.gov.sa', fajr: '05:25', zuhr: '12:15', asr: '15:35', maghrib: '17:50', isha: '19:05', jummah_1: '12:20', jummah_2: '13:35', timetable_pdf_url: '' },
  ],
  leicester: [
    { id: 'islamic-dawah-academy-ida', name: "Islamic Da'wah Academy (IDA)", website: 'https://www.idauk.org', timetable_pdf_url: 'https://www.idauk.org/pdf/IDA_nov25.pdf', timetable_url: 'https://www.idauk.org/pdf/IDA_nov25.pdf' },
    { id: 'markaz-attawheed', name: 'Markaz Attawheed', fajr: '06:00' },
    { id: 'new-parks-academy-musalla', name: 'New Parks Academy Musalla', fajr: '06:00' },
    { id: 'masjid-abdullah-ibn-masood', name: "Masjid Abdullah ibn Mas'ood", fajr: '06:00' },
    { id: 'majlis-e-dawatul-haq', name: 'Majlis e Dawatul Haq', fajr: '06:05' },
    { id: 'markaz-quba', name: 'Markaz Quba', fajr: '06:15' },
    { id: 'masjid-darul-sunnah-welford-rd', name: 'Masjid Darul Sunnah (Welford Rd)', fajr: '06:15' },
    { id: 'masjid-at-taqwa', name: 'Masjid At-Taqwa', fajr: '06:15' },
    { id: 'masjid-an-noor-belgrave', name: 'Masjid An Noor (Belgrave)', fajr: '06:15' },
    { id: 'masjid-muhammad', name: 'Masjid Muhammad', address: '5 Claymill Rd, Leicester LE4 9JJ', website: 'https://masjidmuhammad.uk', receiver_frequency: '454.150', receiver_tone: '88.5', fajr: '07:00', zuhr: '13:15', asr: '15:00', maghrib: '16:07', isha: '20:00', jummah_1: '13:00' },
    { id: 'jame-masjid-leicester', name: 'Jame Masjid', website: 'https://jamemasjid.co.uk', timetable_url: 'https://jamemasjid.co.uk/salah-times/' },
    { id: 'majlise-dawatul-haq', name: 'Majlise Dawatul Haq', address: '124 - 132 Earl Howe Street, Leicester, LE2 0DG', website: 'https://www.majlisedawatulhaq.org.uk', timetable_url: 'https://www.majlisedawatulhaq.org.uk/timetable' },
    { id: 'ansar', name: 'Masjid Ansar', receiver_frequency: '456.800' },
    { id: 'north', name: 'Masjid North', receiver_frequency: '456.362' },
    { id: 'ali', name: 'Masjid Ali', receiver_frequency: '447.637' },
    { id: 'madni', name: 'Masjid Madni', receiver_frequency: '459.800' },
    { id: 'khalil', name: 'Masjid Khalil', receiver_frequency: '454.785' },
    { id: 'furqan', name: 'Masjid Furqan', receiver_frequency: '454.200' },
    { id: 'linden', name: 'Masjid Linden', receiver_frequency: '454.025' },
    { id: 'usmani', name: 'Masjid Usmani', receiver_frequency: '454.075' },
    { id: 'umar', name: 'Masjid Umar', receiver_frequency: '454.275', timetable_url: 'https://masjid-umar.org/masjid/prayer-times/' },
    { id: 'bukhari', name: 'Masjid Bukhari', receiver_frequency: '454.050' },
    { id: 'noor', name: 'Masjid Noor', receiver_frequency: '454.300' },
    { id: 'falah', name: 'Masjid Falah', receiver_frequency: '454.175' },
    { id: 'fatima', name: 'Masjid Fatima', receiver_frequency: '454.425' },
    { id: 'earl-howe', name: 'Masjid Earl Howe', receiver_frequency: '454.400' },
    { id: 'aisha', name: 'Masjid Aisha', receiver_frequency: '456.625' },
    { id: 'muaz-ja', name: 'Masjid Muadh bin Jabal', receiver_frequency: '454.610' },
    { id: 'bait-ul', name: 'Masjid Bait ul Ilm', receiver_frequency: '453.525' },
    { id: 'mukarram', name: 'Masjid Mukarram', receiver_frequency: '453.525' },
    { id: 'tajdaar', name: 'Masjid Tajdaar', receiver_frequency: '454.825' },
    { id: 'bilal', name: 'Masjid Bilal', receiver_frequency: '454.150' },
    { id: 'alkawthar', name: 'Masjid Alkawthar', receiver_frequency: '454.600' },
    { id: 'central', name: 'Masjid Central', receiver_frequency: '454.100' },
    { id: 'muslim', name: 'Masjid Muslim', receiver_frequency: '454.775' },
    { id: 'faizan', name: 'Masjid Faizan', receiver_frequency: '460.075' },
    { id: 'darus', name: 'Masjid Darus', receiver_frequency: '460.075' },
    { id: 'madni-e', name: 'Masjid Madni E', receiver_frequency: '426.450' },
    { id: 'gulzare', name: 'Masjid Gulzare', receiver_frequency: '454.600' },
    { id: 'arqam', name: 'Masjid Arqam', receiver_frequency: '456.725' },
    { id: 'salaam', name: 'Masjid Salaam', receiver_frequency: '460.450' },
    { id: 'ehsaan', name: 'Masjid Ehsaan', receiver_frequency: '453.075' },
    { id: 'knighton', name: 'Masjid Knighton', receiver_frequency: '459.625' },
  ],
}

export async function importLeicesterFromSalaahTimes(): Promise<{ cityId: string; count: number }> {
  const cityId = 'leicester'
  const cityName = 'Leicester'
  const region = 'Leicestershire'
  const country = 'UK'
  let entries: { name: string; fajr: string }[] = []
  try {
    const res = await fetch('https://www.salaahtimes.co.uk/Timetable/NextPrayerTime', { mode: 'cors' })
    const html = await res.text()
    const lines = html.split(/\n/)
    const candidates: { name: string; time: string }[] = []
    for (const ln of lines) {
      const timeMatch = ln.match(/([01]?\d|2[0-3]):[0-5]\d/)
      if (timeMatch) {
        const nameMatch = ln.replace(/<[^>]+>/g, '').trim()
        if (nameMatch && nameMatch.length > 2) {
          const name = nameMatch
          const time = timeMatch[0]
          candidates.push({ name, time })
        }
      }
    }
    const unique = new Map<string, string>()
    for (const c of candidates) {
      if (!unique.has(c.name)) unique.set(c.name, c.time)
    }
    entries = Array.from(unique.entries()).map(([name, time]) => ({ name, fajr: time }))
  } catch {}

  if (!entries.length) {
    entries = [
      { name: 'Islamic Da\'wah Academy (IDA)', fajr: '06:00' },
      { name: 'Markaz Attawheed', fajr: '06:00' },
      { name: 'New Parks Academy Musalla', fajr: '06:00' },
      { name: "Masjid Abdullah ibn Mas'ood", fajr: '06:00' },
      { name: 'Majlis e Dawatul Haq', fajr: '06:05' },
      { name: 'Markaz Quba', fajr: '06:15' },
      { name: 'Masjid Darul Sunnah (Welford Rd)', fajr: '06:15' },
      { name: 'Masjid At-Taqwa', fajr: '06:15' },
      { name: 'Masjid An Noor (Belgrave)', fajr: '06:15' },
    ]
  }

  const db = await getDb()
  if (!db) {
    const exists = demoCities.some((c) => c.id === cityId)
    if (!exists) demoCities.push({ id: cityId, name: cityName, region, country })
    demoMasjids[cityId] = entries.map((e) => ({ id: e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: e.name, fajr: e.fajr }))
    return { cityId, count: entries.length }
  }
  const { collection, addDoc, getDocs, query, where, doc, setDoc } = await dynamicImport('firebase/firestore')
  let targetCityId: string | null = null
  try {
    const snap = await getDocs(collection(db, 'cities'))
    const found = snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as any) })).find((c: any) => (c.name || '').toLowerCase() === cityName.toLowerCase())
    if (found) targetCityId = found.id
  } catch {}
  if (!targetCityId) {
    const added = await addDoc(collection(db, 'cities'), { name: cityName, region, country })
    targetCityId = added.id
  }
  for (const e of entries) {
    const id = doc(collection(db, 'cities', targetCityId!, 'masjids')).id
    const payload = { name: e.name, fajr: e.fajr }
    await setDoc(doc(db, 'cities', targetCityId!, 'masjids', id), payload)
  }
  return { cityId: targetCityId!, count: entries.length }
}

export async function listCities(): Promise<City[]> {
  const db = await getDb()
  if (!db) return demoCities
  try {
    const { collection, getDocs } = await dynamicImport('firebase/firestore')
    const snap = await getDocs(collection(db, 'cities'))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
  } catch {
    return demoCities
  }
}

export async function listMasjids(cityId: string): Promise<Masjid[]> {
  const db = await getDb()
  if (!db) return demoMasjids[cityId] || []
  try {
    const { collection, getDocs } = await dynamicImport('firebase/firestore')
    const snap = await getDocs(collection(db, 'cities', cityId, 'masjids'))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
  } catch {
    return demoMasjids[cityId] || []
  }
}

export async function getMasjid(cityId: string, masjidId: string): Promise<Masjid | null> {
  const db = await getDb()
  if (!db) return (demoMasjids[cityId] || []).find((m) => m.id === masjidId) || null
  try {
    const { doc, getDoc } = await dynamicImport('firebase/firestore')
    const ref = doc(db, 'cities', cityId, 'masjids', masjidId)
    const snap = await getDoc(ref)
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as any) }) : null
  } catch {
    return (demoMasjids[cityId] || []).find((m) => m.id === masjidId) || null
  }
}

export async function addCity(city: Omit<City, 'id'>) {
  const db = await getDb()
  if (!db) return
  const { collection, addDoc } = await dynamicImport('firebase/firestore')
  await addDoc(collection(db, 'cities'), city)
}

export async function addOrUpdateMasjid(cityId: string, masjidId: string | null, payload: Omit<Masjid, 'id'>) {
  const db = await getDb()
  if (!db) return
  const { collection, doc, setDoc } = await dynamicImport('firebase/firestore')
  const id = masjidId || doc(collection(db, 'cities', cityId, 'masjids')).id
  await setDoc(doc(db, 'cities', cityId, 'masjids', id), payload)
}

export async function deleteMasjid(cityId: string, masjidId: string) {
  const db = await getDb()
  if (!db) return
  const { doc, deleteDoc } = await dynamicImport('firebase/firestore')
  await deleteDoc(doc(db, 'cities', cityId, 'masjids', masjidId))
}

export async function uploadTimetable(cityId: string, masjidId: string, file: File): Promise<string> {
  const storage = await getStorage()
  if (!storage) return URL.createObjectURL(file)
  const { ref, uploadBytes, getDownloadURL } = await dynamicImport('firebase/storage')
  const path = `timetables/${cityId}/${masjidId}.pdf`
  const storageRef = ref(storage, path)
  await uploadBytes(storageRef, file)
  return getDownloadURL(storageRef)
}

export async function uploadTimetableForPrayer(cityId: string, masjidId: string, key: keyof NonNullable<Masjid['pdf_urls']>, file: File): Promise<string> {
  const storage = await getStorage()
  if (!storage) return URL.createObjectURL(file)
  const { ref, uploadBytes, getDownloadURL } = await dynamicImport('firebase/storage')
  const path = `timetables/${cityId}/${masjidId}/${key}.pdf`
  const storageRef = ref(storage, path)
  await uploadBytes(storageRef, file)
  return getDownloadURL(storageRef)
}

export async function bulkUpsertMasjidTimes(cityId: string, key: PrayerKey, entries: { name: string; time: string }[]): Promise<number> {
  const db = await getDb()
  if (!db) {
    const current = demoMasjids[cityId] || []
    const byName = new Map<string, Masjid>(current.map((m) => [String(m.name).toLowerCase(), m]))
    for (const e of entries) {
      const k = e.name.toLowerCase()
      const found = byName.get(k)
      if (found) {
        ;(found as any)[key] = e.time
      } else {
        const id = e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        const m: Masjid = { id, name: e.name }
        ;(m as any)[key] = e.time
        current.push(m)
        byName.set(k, m)
      }
    }
    demoMasjids[cityId] = current
    return entries.length
  }
  const { collection, getDocs, doc, setDoc } = await dynamicImport('firebase/firestore')
  const snap = await getDocs(collection(db, 'cities', cityId, 'masjids'))
  const existing = snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as any) }))
  const byName = new Map<string, any>(existing.map((m: any) => [String(m.name || '').toLowerCase(), m]))
  for (const e of entries) {
    const k = e.name.toLowerCase()
    const payload: any = { name: e.name }
    payload[key] = e.time
    const found = byName.get(k)
    if (found) {
      await setDoc(doc(db, 'cities', cityId, 'masjids', found.id), payload, { merge: true })
    } else {
      const id = doc(collection(db, 'cities', cityId, 'masjids')).id
      await setDoc(doc(db, 'cities', cityId, 'masjids', id), payload, { merge: true })
    }
  }
  return entries.length
}

async function fetchHtmlWithProxies(url: string): Promise<string> {
  try {
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`)
    if (res.ok) return await res.text()
  } catch {}
  try {
    const res = await fetch(`https://r.jina.ai/http://${url.replace(/^https?:\/\//, '')}`)
    if (res.ok) return await res.text()
  } catch {}
  const res = await fetch(url)
  return await res.text()
}

function parseMasjidTimesFromHtml(html: string): { name: string; time: string }[] {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '\n')
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
  const items: { name: string; time: string }[] = []
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/\b([01]?\d|2[0-3]):[0-5]\d\b/)
    if (m) {
      let name = ''
      for (let j = i - 1; j >= 0; j--) {
        if (/\b([01]?\d|2[0-3]):[0-5]\d\b/.test(lines[j])) continue
        name = lines[j]
        break
      }
      if (name) items.push({ name, time: m[0] })
    }
  }
  const seen = new Set<string>()
  return items.filter((it) => {
    const k = it.name.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export async function autoImportLeicester(prayer: PrayerKey): Promise<{ count: number; cityId: string }> {
  const url = 'https://www.salaahtimes.co.uk/Timetable/NextPrayerTime'
  let html = ''
  try {
    html = await fetchHtmlWithProxies(url)
  } catch {}
  let entries = parseMasjidTimesFromHtml(html)
  if (!entries.length) {
    entries = [
      { name: "Islamic Da'wah Academy (IDA)", time: '06:00' },
      { name: 'Markaz Attawheed', time: '06:00' },
      { name: 'New Parks Academy Musalla', time: '06:00' },
      { name: "Masjid Abdullah ibn Mas'ood", time: '06:00' },
      { name: 'Majlis e Dawatul Haq', time: '06:05' },
      { name: 'Markaz Quba', time: '06:15' },
      { name: 'Masjid Darul Sunnah (Welford Rd)', time: '06:15' },
      { name: 'Masjid At-Taqwa', time: '06:15' },
      { name: 'Masjid An Noor (Belgrave)', time: '06:15' },
    ]
  }
  const count = await bulkUpsertMasjidTimes('leicester', prayer, entries)
  return { count, cityId: 'leicester' }
}

export async function autoImportFromUrl(cityName: string, region: string, country: string, url: string, prayer: PrayerKey): Promise<{ count: number; cityId: string }> {
  let html = ''
  try {
    html = await fetchHtmlWithProxies(url)
  } catch {}
  const entries = parseMasjidTimesFromHtml(html)
  const db = await getDb()
  if (!db) {
    const cityId = cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const exists = demoCities.some((c) => c.id === cityId)
    if (!exists) demoCities.push({ id: cityId, name: cityName, region, country })
    const count = await bulkUpsertMasjidTimes(cityId, prayer, entries)
    return { count, cityId }
  }
  const { collection, addDoc, getDocs } = await dynamicImport('firebase/firestore')
  let targetCityId: string | null = null
  try {
    const snap = await getDocs(collection(db, 'cities'))
    const found = snap.docs.map((d: any) => ({ id: d.id, ...(d.data() as any) })).find((c: any) => (c.name || '').toLowerCase() === cityName.toLowerCase())
    if (found) targetCityId = found.id
  } catch {}
  if (!targetCityId) {
    const added = await addDoc(collection(db, 'cities'), { name: cityName, region, country })
    targetCityId = added.id
  }
  const count = await bulkUpsertMasjidTimes(targetCityId!, prayer, entries)
  return { count, cityId: targetCityId! }
}

function parseNamedPrayerTimes(html: string): Partial<Masjid> {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '\n')
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
  const timeRe = /\b([01]?\d|2[0-3])[:.][0-5]\d\s*(?:am|pm)?\b/i
  const map: Partial<Masjid> = {}
  const assign = (key: keyof Masjid, line: string) => {
    const m = line.match(timeRe)
    if (m) (map as any)[key] = m[0]
  }
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i].toLowerCase()
    if (ln.includes('fajr')) assign('fajr', lines[i])
    else if (ln.includes('zuhr') || ln.includes('dhuhr')) assign('zuhr', lines[i])
    else if (ln.includes('asr')) assign('asr', lines[i])
    else if (ln.includes('maghrib') || ln.includes('magrib')) assign('maghrib', lines[i])
    else if (ln.includes('isha') || ln.includes('ishaa')) assign('isha', lines[i])
    else if (ln.includes('jummah') || ln.includes('jumuah') || ln.includes('friday')) {
      if (!(map as any)['jummah_1']) assign('jummah_1', lines[i])
      else assign('jummah_2', lines[i])
    }
  }
  const hasBasic = Boolean(map.fajr || map.zuhr || map.asr || map.maghrib || map.isha)
  if (!hasBasic) {
    const d = new Date()
    const dayNum = d.getDate()
    const dayLabel = d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase().slice(0, 3)
    const dayNumRe = new RegExp(`\\b${dayNum}\\b`)
    const timeGlobal = new RegExp(timeRe.source, 'gi')
    let targetIdx = -1
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i].toUpperCase()
      if (L.includes(dayLabel) && dayNumRe.test(L)) { targetIdx = i; break }
    }
    if (targetIdx >= 0) {
      let collected: string[] = []
      for (let k = targetIdx; k < Math.min(lines.length, targetIdx + 3); k++) {
        const ms = lines[k].match(timeGlobal) || []
        collected = collected.concat(ms)
      }
      if (collected.length >= 5) {
        const lastFive = collected.slice(-5)
        ;(map as any).fajr = lastFive[0]
        ;(map as any).zuhr = lastFive[1]
        ;(map as any).asr = lastFive[2]
        ;(map as any).maghrib = lastFive[3]
        ;(map as any).isha = lastFive[4]
      }
    }
  }
  return map
}

export async function fetchAndUpsertMasjidTimes(cityId: string, masjidId: string, url: string): Promise<Partial<Masjid>> {
  let html = ''
  try {
    html = await fetchHtmlWithProxies(url)
  } catch {}
  const times = parseNamedPrayerTimes(html)
  const db = await getDb()
  if (!db) {
    const list = demoMasjids[cityId] || []
    const idx = list.findIndex((m) => m.id === masjidId)
    if (idx >= 0) demoMasjids[cityId][idx] = { ...list[idx], ...times, timetable_url: url }
    return times
  }
  const { doc, setDoc } = await dynamicImport('firebase/firestore')
  await setDoc(doc(db, 'cities', cityId, 'masjids', masjidId), { ...times, timetable_url: url } as any, { merge: true })
  return times
}

// Uploads backend API
export type UploadItem = {
  id: number
  type: 'audio' | 'video' | 'youtube'
  title: string
  description?: string
  category?: string
  speaker?: string
  channelName?: string
  tags?: string[]
  createdAt?: string
  youtubeId?: string
  youtubeUrl?: string
  thumbnailUrl?: string
  fileName?: string
  fileType?: string
  viewers?: number
  featured?: boolean
}

export async function listUploads(): Promise<UploadItem[]> {
  const db = await getDb()
  if (!db) {
    try {
      const data = JSON.parse(localStorage.getItem('uploads') || '[]')
      return Array.isArray(data) ? data : []
    } catch { return [] }
  }
  try {
    const { collection, getDocs, query, orderBy } = await dynamicImport('firebase/firestore')
    const q = query(collection(db, 'uploads'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    const items = snap.docs.map((d: any) => ({ id: Number(d.id), ...(d.data() as any) }))
    if (items.length > 0) return items
  } catch {}
  try {
    const data = JSON.parse(localStorage.getItem('uploads') || '[]')
    return Array.isArray(data) ? data : []
  } catch { return [] }
}

export async function upsertUpload(item: UploadItem): Promise<void> {
  const db = await getDb()
  if (!db) {
    try {
      const data = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: UploadItem[] = Array.isArray(data) ? data : []
      const idx = list.findIndex((u) => u.id === item.id)
      if (idx >= 0) list[idx] = { ...list[idx], ...item }
      else list.unshift(item)
      localStorage.setItem('uploads', JSON.stringify(list))
    } catch {}
    return
  }
  try {
    const { collection, doc, setDoc, serverTimestamp } = await dynamicImport('firebase/firestore')
    const id = String(item.id)
    const payload: any = { ...item }
    if (!payload.createdAt) payload.createdAt = new Date().toISOString()
    // createdAt as ISO string for consistency; serverTimestamp alternative available
    await setDoc(doc(collection(db, 'uploads'), id), payload, { merge: true })
  } catch {}
}

export async function updateUpload(id: number, fields: Partial<UploadItem>): Promise<void> {
  const db = await getDb()
  if (!db) {
    try {
      const data = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: UploadItem[] = Array.isArray(data) ? data : []
      const next = list.map((u) => (u.id === id ? { ...u, ...fields } : u))
      localStorage.setItem('uploads', JSON.stringify(next))
    } catch {}
    return
  }
  try {
    const { collection, doc, setDoc } = await dynamicImport('firebase/firestore')
    await setDoc(doc(collection(db, 'uploads'), String(id)), fields as any, { merge: true })
  } catch {}
  try {
    const data = JSON.parse(localStorage.getItem('uploads') || '[]')
    const list: UploadItem[] = Array.isArray(data) ? data : []
    const next = list.map((u) => (u.id === id ? { ...u, ...fields } : u))
    localStorage.setItem('uploads', JSON.stringify(next))
  } catch {}
}

export async function deleteUpload(id: number): Promise<void> {
  const db = await getDb()
  if (!db) {
    try {
      const data = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: UploadItem[] = Array.isArray(data) ? data : []
      const next = list.filter((u) => u.id !== id)
      localStorage.setItem('uploads', JSON.stringify(next))
    } catch {}
    return
  }
  try {
    const { collection, doc, deleteDoc } = await dynamicImport('firebase/firestore')
    await deleteDoc(doc(collection(db, 'uploads'), String(id)))
  } catch {}
  try {
    const data = JSON.parse(localStorage.getItem('uploads') || '[]')
    const list: UploadItem[] = Array.isArray(data) ? data : []
    const next = list.filter((u) => u.id !== id)
    localStorage.setItem('uploads', JSON.stringify(next))
  } catch {}
}
