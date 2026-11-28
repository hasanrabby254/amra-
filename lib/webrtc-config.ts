/**
 * WebRTC ICE Server Configuration
 *
 * Uses Google Public STUN servers by default for peer-to-peer NAT discovery.
 * For symmetric NATs or strict corporate/mobile firewalls, configure TURN
 * credentials in `.env` (or `.env.local`):
 *   NEXT_PUBLIC_TURN_URL="turn:your-turn-server.example.com:3478"
 *   NEXT_PUBLIC_TURN_USERNAME="your-username"
 *   NEXT_PUBLIC_TURN_CREDENTIAL="your-password"
 */

export const PUBLIC_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
];

export const TURN_ICE_SERVERS: RTCIceServer[] = (() => {
  const url = process.env.NEXT_PUBLIC_TURN_URL?.trim();
  const username = process.env.NEXT_PUBLIC_TURN_USERNAME?.trim();
  const credential = process.env.NEXT_PUBLIC_TURN_CREDENTIAL?.trim();

  if (!url) return [];

  return [
    {
      urls: url.split(',').map((u) => u.trim()).filter(Boolean),
      ...(username ? { username } : {}),
      ...(credential ? { credential } : {}),
    },
  ];
})();

export function getRtcConfiguration(): RTCConfiguration {
  return {
    iceServers: [...PUBLIC_STUN_SERVERS, ...TURN_ICE_SERVERS],
    iceCandidatePoolSize: 10,
  };
}
