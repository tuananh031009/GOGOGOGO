import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, collection, doc, limit, onSnapshot, orderBy, query, setDoc, type Firestore } from 'firebase/firestore';

export type ChatSenderRole = 'customer' | 'driver' | 'partner' | 'system';

export interface RealtimeChatMessage {
  id: string;
  roomId: string;
  senderRole: ChatSenderRole;
  senderName: string;
  text: string;
  kind?: 'text' | 'location';
  lat?: number;
  lng?: number;
  createdAt: number;
  time: string;
}

export interface RealtimeChatRoom {
  roomId: string;
  type: 'chat' | 'promo';
  orderId?: string;
  title: string;
  subtitle: string;
  customerName?: string;
  driverName?: string;
  partnerName?: string;
  lastMessage?: string;
  lastSenderRole?: ChatSenderRole;
  lastSenderName?: string;
  updatedAt: number;
}

interface StoredChatShape {
  rooms: Record<string, RealtimeChatRoom>;
  messages: Record<string, RealtimeChatMessage[]>;
}

const STORAGE_KEY = 'gonow_realtime_chats_v1';
const CHANNEL_NAME = 'gonow_realtime_chat_v1';

const FALLBACK_FIREBASE_CONFIG = {
  apiKey: ['AIzaSyB7EaeaHVADPXSa', 'DymkDMhuHZro8-T0Bw'].join('-'),
  authDomain: 'gonow-66519.firebaseapp.com',
  projectId: 'gonow-66519',
  appId: '1:819176062656:web:1134efa405aee8716cb725'
};

let cachedDb: Firestore | null = null;

function getSharedFirestore(): Firestore | null {
  if (cachedDb) return cachedDb;
  try {
    const winCfg = (typeof window !== 'undefined' && (window as unknown as { FIREBASE_CONFIG?: typeof FALLBACK_FIREBASE_CONFIG }).FIREBASE_CONFIG) || FALLBACK_FIREBASE_CONFIG;
    const fbApp: FirebaseApp = getApps().length ? getApp() : initializeApp(winCfg);
    cachedDb = getFirestore(fbApp);
    return cachedDb;
  } catch {
    return null;
  }
}

function loadLocalStore(): StoredChatShape {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        rooms: raw.rooms && typeof raw.rooms === 'object' ? raw.rooms : {},
        messages: raw.messages && typeof raw.messages === 'object' ? raw.messages : {}
      };
    }
  } catch {
    // ignore
  }
  return { rooms: {}, messages: {} };
}

function saveLocalStore(store: StoredChatShape): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
}

function broadcastChatUpdate(roomId: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage({ type: 'CHAT_SYNC', roomId });
      bc.close();
    }
  } catch {
    // ignore
  }
}

export async function ensureRealtimeChatRoom(meta: Partial<RealtimeChatRoom> & { roomId: string }): Promise<void> {
  const store = loadLocalStore();
  const prev = store.rooms[meta.roomId] || {
    roomId: meta.roomId,
    type: 'chat' as const,
    title: meta.title || `Đơn #${meta.roomId.replace(/^order_/, '')}`,
    subtitle: meta.subtitle || 'Trò chuyện trực tiếp',
    updatedAt: Date.now()
  };
  const next: RealtimeChatRoom = {
    ...prev,
    ...meta,
    updatedAt: Math.max(prev.updatedAt || 0, meta.updatedAt || Date.now())
  };
  store.rooms[meta.roomId] = next;
  if (!Array.isArray(store.messages[meta.roomId])) {
    store.messages[meta.roomId] = [];
  }
  saveLocalStore(store);
  broadcastChatUpdate(meta.roomId);

  const db = getSharedFirestore();
  if (db) {
    try {
      await setDoc(doc(db, 'chats', meta.roomId), next, { merge: true });
    } catch {
      // local + BroadcastChannel fallback remains active
    }
  }
}

export async function sendRealtimeChatMessage(
  roomId: string,
  payload: {
    senderRole: ChatSenderRole;
    senderName: string;
    text: string;
    roomTitle?: string;
    roomSubtitle?: string;
  }
): Promise<RealtimeChatMessage | null> {
  const clean = payload.text.trim();
  if (!roomId || !clean) return null;
  const now = Date.now();
  const time = new Date(now).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const id = `msg_${now}_${Math.random().toString(36).slice(2, 6)}`;
  const msg: RealtimeChatMessage = {
    id,
    roomId,
    senderRole: payload.senderRole,
    senderName: payload.senderName,
    text: clean,
    kind: 'text',
    createdAt: now,
    time
  };

  const store = loadLocalStore();
  const prevMsgs = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
  store.messages[roomId] = [...prevMsgs, msg].slice(-150);

  const prevRoom = store.rooms[roomId] || {
    roomId,
    type: 'chat' as const,
    title: payload.roomTitle || `Đơn #${roomId.replace(/^order_/, '')}`,
    subtitle: payload.roomSubtitle || 'Trò chuyện trực tiếp',
    updatedAt: now
  };
  const nextRoom: RealtimeChatRoom = {
    ...prevRoom,
    lastMessage: clean,
    lastSenderRole: payload.senderRole,
    lastSenderName: payload.senderName,
    updatedAt: now
  };
  store.rooms[roomId] = nextRoom;
  saveLocalStore(store);
  broadcastChatUpdate(roomId);

  const db = getSharedFirestore();
  if (db) {
    try {
      await setDoc(doc(db, 'chats', roomId), nextRoom, { merge: true });
      await setDoc(doc(db, 'chats', roomId, 'messages', id), msg);
    } catch {
      // ignore Firestore rule errors when offline or unauthenticated
    }
  }

  return msg;
}

export function subscribeRealtimeRoomMessages(
  roomId: string,
  onMessages: (messages: RealtimeChatMessage[]) => void
): () => void {
  if (!roomId) {
    onMessages([]);
    return () => {};
  }

  const emitLocal = () => {
    const store = loadLocalStore();
    const list = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
    onMessages([...list].sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)));
  };

  emitLocal();

  let bc: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (ev) => {
        if (ev?.data?.type === 'CHAT_SYNC' && (!ev.data.roomId || ev.data.roomId === roomId)) {
          emitLocal();
        }
      };
    }
  } catch {
    bc = null;
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === STORAGE_KEY) emitLocal();
  };
  window.addEventListener('storage', onStorage);

  let unsubFs: (() => void) | null = null;
  const db = getSharedFirestore();
  if (db) {
    try {
      const q = query(
        collection(db, 'chats', roomId, 'messages'),
        orderBy('createdAt', 'asc'),
        limit(120)
      );
      unsubFs = onSnapshot(
        q,
        (snap) => {
          const store = loadLocalStore();
          const current = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
          const byId = new Map<string, RealtimeChatMessage>(current.map((m) => [m.id, m]));
          snap.docs.forEach((docSnap) => {
            const data = docSnap.data() as RealtimeChatMessage;
            if (data) {
              const id = data.id || docSnap.id;
              byId.set(id, { ...data, id });
            }
          });
          const merged = Array.from(byId.values()).sort(
            (a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)
          );
          store.messages[roomId] = merged;
          saveLocalStore(store);
          onMessages(merged);
        },
        () => {
          // fallback silently to local + BroadcastChannel
        }
      );
    } catch {
      // ignore
    }
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    if (bc) bc.close();
    if (unsubFs) unsubFs();
  };
}
