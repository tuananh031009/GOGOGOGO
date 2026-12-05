// GoNow Shared Real-Time Chat Bridge (Customer App: Firestore + BroadcastChannel + localStorage)
(function initGoNowRealtimeChat() {
  const STORAGE_KEY = 'gonow_realtime_chats_v1';
  const CHANNEL_NAME = 'gonow_realtime_chat_v1';

  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch {
    bc = null;
  }

  const subscribers = new Set();
  const roomUnsubs = new Map();
  let roomsListUnsub = null;

  function loadStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (parsed && typeof parsed === 'object') {
        return {
          rooms: parsed.rooms && typeof parsed.rooms === 'object' ? parsed.rooms : {},
          messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {}
        };
      }
    } catch {
      // ignore
    }
    return { rooms: {}, messages: {} };
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
  }

  function notifyAll(roomId) {
    subscribers.forEach((cb) => {
      try {
        cb(roomId || null);
      } catch {
        // ignore
      }
    });
  }

  function broadcastSync(roomId) {
    if (!bc) return;
    try {
      bc.postMessage({ type: 'CHAT_SYNC', roomId: roomId || '' });
    } catch {
      // ignore
    }
  }

  function seedDefaultRoomsIfEmpty() {
    const store = loadStore();
    let changed = false;
    if (!store.rooms['promo_gonow']) {
      store.rooms['promo_gonow'] = {
        roomId: 'promo_gonow',
        type: 'promo',
        title: 'Ưu đãi GoNow',
        subtitle: 'Khuyến mãi · Hôm nay',
        lastMessage: 'Nhập mã FOOD10 giảm 10% và FREESHIP cho đơn từ 100.000đ hôm nay!',
        lastSenderRole: 'system',
        lastSenderName: 'GoNow',
        updatedAt: Date.now() - 3600000
      };
      store.messages['promo_gonow'] = [
        {
          id: 'promo-1',
          roomId: 'promo_gonow',
          senderRole: 'system',
          senderName: 'Ưu đãi GoNow',
          text: 'Nhập mã FOOD10 giảm 10% và FREESHIP cho đơn từ 100.000đ hôm nay!',
          kind: 'text',
          createdAt: Date.now() - 3600000,
          time: '09:30'
        }
      ];
      changed = true;
    }
    if (!store.rooms['support_gonow']) {
      store.rooms['support_gonow'] = {
        roomId: 'support_gonow',
        type: 'chat',
        title: 'Trung tâm Hỗ trợ GoNow',
        subtitle: 'Chăm sóc khách hàng 24/7',
        lastMessage: 'Chào bạn! Nhắn tin tại đây khi cần hỗ trợ đơn hàng hoặc chuyến xe.',
        lastSenderRole: 'system',
        lastSenderName: 'Hỗ trợ GoNow',
        updatedAt: Date.now() - 1800000
      };
      store.messages['support_gonow'] = [
        {
          id: 'sup-1',
          roomId: 'support_gonow',
          senderRole: 'system',
          senderName: 'Hỗ trợ GoNow',
          text: 'Chào bạn! Nhắn tin tại đây khi cần hỗ trợ đơn hàng hoặc chuyến xe.',
          kind: 'text',
          createdAt: Date.now() - 1800000,
          time: '10:00'
        }
      ];
      changed = true;
    }
    if (changed) saveStore(store);
  }

  seedDefaultRoomsIfEmpty();

  function getFs() {
    return typeof DB !== 'undefined' && DB && DB.fs ? DB.fs : null;
  }

  function ensureRoom(roomMeta) {
    if (!roomMeta || !roomMeta.roomId) return null;
    const store = loadStore();
    const prev = store.rooms[roomMeta.roomId] || {};
    const merged = {
      ...prev,
      ...roomMeta,
      updatedAt: Math.max(Number(prev.updatedAt || 0), Number(roomMeta.updatedAt || Date.now()))
    };
    store.rooms[roomMeta.roomId] = merged;
    if (!Array.isArray(store.messages[roomMeta.roomId])) {
      store.messages[roomMeta.roomId] = [];
    }
    saveStore(store);

    const fs = getFs();
    if (fs) {
      fs.collection('chats')
        .doc(String(roomMeta.roomId))
        .set(merged, { merge: true })
        .catch(() => {});
    }
    broadcastSync(roomMeta.roomId);
    return merged;
  }

  function listRooms() {
    seedDefaultRoomsIfEmpty();
    const store = loadStore();
    const map = new Map(Object.entries(store.rooms || {}));

    // Surface all active & recent orders from gonow_orders as real chat rooms
    try {
      const localOrders = JSON.parse(localStorage.getItem('gonow_orders') || '[]');
      if (Array.isArray(localOrders)) {
        localOrders.slice(0, 20).forEach((o) => {
          if (!o || !o.id) return;
          const roomId = `order_${o.id}`;
          const existing = map.get(roomId) || {};
          const drvName = o.driver && o.driver.name ? o.driver.name : '';
          const storeTitle = o.storeName || (o.type === 'ride' ? 'Chuyến xe GoNow' : 'Đơn hàng GoNow');
          const subtitleParts = [];
          if (drvName) subtitleParts.push(`Tài xế ${drvName}`);
          if (o.type === 'food' && o.storeName) subtitleParts.push(o.storeName);
          if (!subtitleParts.length) {
            subtitleParts.push(o.cancelled ? 'Đã hủy' : Number(o.status || 0) >= 4 ? 'Đã hoàn thành' : 'Đang kết nối tài xế & quán');
          }
          map.set(roomId, {
            roomId,
            type: 'chat',
            orderId: String(o.id),
            orderType: o.type || 'food',
            title: `Đơn #${o.id} · ${storeTitle}`,
            subtitle: subtitleParts.join(' · '),
            driverName: drvName,
            partnerName: o.storeName || '',
            customerName: o.customer || 'Bạn',
            lastMessage: existing.lastMessage || 'Chạm để nhắn tin trực tiếp với tài xế & quán',
            lastSenderRole: existing.lastSenderRole || 'system',
            updatedAt: existing.updatedAt || Number(o.upd || o.ts || Date.now()),
            ...existing
          });
        });
      }
    } catch {
      // ignore
    }

    return Array.from(map.values()).sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
  }

  function getMessages(roomId) {
    if (!roomId) return [];
    const store = loadStore();
    const list = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
    return [...list].sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
  }

  function watchRoom(roomId) {
    if (!roomId) return;
    const fs = getFs();
    if (!fs || roomUnsubs.has(roomId)) return;
    try {
      const unsub = fs
        .collection('chats')
        .doc(String(roomId))
        .collection('messages')
        .orderBy('createdAt', 'asc')
        .limit(120)
        .onSnapshot(
          (snap) => {
            const store = loadStore();
            const existing = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
            const byId = new Map(existing.map((m) => [m.id, m]));
            snap.docs.forEach((docSnap) => {
              const d = docSnap.data();
              if (d && d.id) byId.set(d.id, d);
              else if (d) byId.set(docSnap.id, { ...d, id: docSnap.id });
            });
            const merged = Array.from(byId.values()).sort(
              (a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)
            );
            store.messages[roomId] = merged;
            if (merged.length) {
              const last = merged[merged.length - 1];
              const room = store.rooms[roomId] || { roomId, type: 'chat', title: `Phòng ${roomId}` };
              room.lastMessage = last.text;
              room.lastSenderRole = last.senderRole;
              room.lastSenderName = last.senderName;
              room.updatedAt = Math.max(Number(room.updatedAt || 0), Number(last.createdAt || 0));
              store.rooms[roomId] = room;
            }
            saveStore(store);
            notifyAll(roomId);
          },
          () => {
            // Firestore rules/offline fallback — localStorage + BroadcastChannel already work
          }
        );
      roomUnsubs.set(roomId, unsub);
    } catch {
      // ignore
    }
  }

  function startFirestoreRoomsWatch() {
    const fs = getFs();
    if (!fs || roomsListUnsub) return;
    try {
      roomsListUnsub = fs
        .collection('chats')
        .orderBy('updatedAt', 'desc')
        .limit(30)
        .onSnapshot(
          (snap) => {
            const store = loadStore();
            let changed = false;
            snap.docs.forEach((d) => {
              const data = d.data();
              if (!data) return;
              const rid = data.roomId || d.id;
              const prev = store.rooms[rid] || {};
              if (Number(data.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
                store.rooms[rid] = { ...prev, ...data, roomId: rid };
                changed = true;
              }
            });
            if (changed) {
              saveStore(store);
              notifyAll(null);
            }
          },
          () => {}
        );
    } catch {
      // ignore
    }
  }

  async function sendMessage(roomId, opts) {
    if (!roomId || !opts || !String(opts.text || '').trim()) return null;
    const now = Date.now();
    const timeStr = new Date(now).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const msgId = `msg_${now}_${Math.random().toString(36).slice(2, 6)}`;
    const msg = {
      id: msgId,
      roomId: String(roomId),
      senderRole: opts.senderRole || 'customer',
      senderName: opts.senderName || 'Bạn (Khách hàng)',
      text: String(opts.text).trim(),
      kind: opts.kind || 'text',
      ...(typeof opts.lat === 'number' ? { lat: opts.lat } : {}),
      ...(typeof opts.lng === 'number' ? { lng: opts.lng } : {}),
      createdAt: now,
      time: timeStr
    };

    const store = loadStore();
    const list = Array.isArray(store.messages[roomId]) ? store.messages[roomId] : [];
    list.push(msg);
    store.messages[roomId] = list.slice(-150);

    const prevRoom = store.rooms[roomId] || {
      roomId: String(roomId),
      type: 'chat',
      title: opts.roomTitle || `Đơn #${String(roomId).replace(/^order_/, '')}`,
      subtitle: opts.roomSubtitle || 'Trò chuyện trực tiếp'
    };
    const nextRoom = {
      ...prevRoom,
      lastMessage: msg.text,
      lastSenderRole: msg.senderRole,
      lastSenderName: msg.senderName,
      updatedAt: now
    };
    store.rooms[roomId] = nextRoom;
    saveStore(store);
    notifyAll(roomId);
    broadcastSync(roomId);

    const fs = getFs();
    if (fs) {
      try {
        await fs.collection('chats').doc(String(roomId)).set(nextRoom, { merge: true });
        await fs.collection('chats').doc(String(roomId)).collection('messages').doc(msgId).set(msg);
      } catch {
        // local + BroadcastChannel still active
      }
    }
    return msg;
  }

  function subscribe(cb) {
    if (typeof cb !== 'function') return () => {};
    subscribers.add(cb);
    startFirestoreRoomsWatch();
    return () => subscribers.delete(cb);
  }

  if (bc) {
    bc.onmessage = (ev) => {
      if (ev && ev.data && ev.data.type === 'CHAT_SYNC') {
        notifyAll(ev.data.roomId || null);
      }
    };
  }

  window.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY || ev.key === 'gonow_orders') {
      notifyAll(null);
    }
  });

  window.GoNowRealtimeChat = {
    listRooms,
    getMessages,
    ensureRoom,
    watchRoom,
    sendMessage,
    subscribe,
    startFirestoreRoomsWatch
  };
})();
