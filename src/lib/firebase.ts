let _db: any | null = null
let _storage: any | null = null

async function dynamicImport(name: string): Promise<any> {
  try {
    const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>
    return await importer(name)
  } catch {
    throw new Error('missing-module')
  }
}

async function loadFirebase() {
  try {
    const [{ initializeApp }, { initializeFirestore, persistentLocalCache, persistentMultipleTabManager }, { getStorage }] = await Promise.all([
      dynamicImport('firebase/app'),
      dynamicImport('firebase/firestore'),
      dynamicImport('firebase/storage'),
    ])
    const firebaseConfig = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }
    const app = initializeApp(firebaseConfig)
    _db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
    _storage = getStorage(app)
    return { db: _db, storage: _storage }
  } catch {
    return { db: null, storage: null }
  }
}

export async function getDb() {
  if (_db) return _db
  const { db } = await loadFirebase()
  return db
}

export async function getStorage() {
  if (_storage) return _storage
  const { storage } = await loadFirebase()
  return storage
}
