export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const pickRandom = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;

export const formatTime = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export const createSessionId = (prefix: string): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e8).toString(36)}`;
};

export const createRoomCode = (): string => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let room = '';
  for (let i = 0; i < 6; i += 1) {
    room += alphabet[Math.floor(Math.random() * alphabet.length)] as string;
  }
  return room;
};

/** 通过 WebRTC 获取本机局域网 IP，用于生成可分享的邀请链接 */
export const getLocalNetworkIP = (): Promise<string | null> => {
  return new Promise((resolve) => {
    let resolved = false;
    const doResolve = (value: string | null) => {
      if (resolved) return;
      resolved = true;
      resolve(value);
    };
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      pc.createDataChannel('');
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).catch(() => doResolve(null));
      pc.onicecandidate = (e) => {
        if (!e.candidate) {
          pc.close();
          doResolve(null);
          return;
        }
        const match = /([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3})/.exec(e.candidate.candidate ?? '');
        if (match && match[1]) {
          const ip = match[1];
          if (!ip.startsWith('127.') && !ip.startsWith('0.') && !ip.startsWith('198.18.') && !ip.startsWith('198.19.')) {
            pc.close();
            doResolve(ip);
          }
        }
      };
      setTimeout(() => {
        pc.close();
        doResolve(null);
      }, 4000);
    } catch {
      doResolve(null);
    }
  });
};

/** 优先从开发服务器获取本机 IP，失败则用 WebRTC，再失败则用当前页面的 hostname（非 localhost 时） */
export const getBestLocalHostForInvite = async (): Promise<string | null> => {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return hostname;
  }
  try {
    const res = await fetch('/__api__/local-ip');
    if (res.ok) {
      const data = (await res.json()) as { ip?: string | null };
      if (data?.ip) return data.ip;
    }
  } catch {
    /* ignore */
  }
  return getLocalNetworkIP();
};
