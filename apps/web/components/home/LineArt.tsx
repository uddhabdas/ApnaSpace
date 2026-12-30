'use client';

import React from 'react';

const INK = '#111A2E';
const BLUE = '#2152E0';
const BLUE_PALE = '#DBEAFE';
const LIT = '#F5CB80';

export function SearchLineArt() {
  return (
    <svg
      viewBox="0 0 280 180"
      fill="none"
      className="line-art w-full h-auto max-w-[280px]"
      aria-hidden="true"
    >
      {/* Fills (fade in after lines finish) */}
      <path data-fill="house" d="M118 164V94l24-22 24 22v70z" fill={BLUE_PALE} />
      <rect data-fill="window" x="126" y="78" width="14" height="18" fill={LIT} />

      {/* Ground line */}
      <line data-draw="1" pathLength={1} x1="6" y1="164" x2="274" y2="164" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />

      {/* Left small building */}
      <path data-draw="1" pathLength={1} d="M24 164V88h36v76" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <rect data-draw="1" pathLength={1} x="32" y="104" width="8" height="12" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="44" y="104" width="8" height="12" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="32" y="126" width="8" height="12" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="44" y="126" width="8" height="12" stroke={INK} strokeWidth={1.4} />

      {/* Tall center-left building */}
      <path data-draw="1" pathLength={1} d="M68 164V52h44v112" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <rect data-draw="1" pathLength={1} x="76" y="66" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="94" y="66" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="76" y="90" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="94" y="90" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="76" y="114" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="94" y="114" width="10" height="14" stroke={INK} strokeWidth={1.4} />
      <path data-draw="1" pathLength={1} d="M85 164v-20h10v20" stroke={INK} strokeWidth={1.4} />

      {/* Highlighted blue PG house */}
      <path data-draw="1" pathLength={1} d="M118 164V94l24-22 24 22v70" stroke={BLUE} strokeWidth={1.8} strokeLinejoin="round" />
      <rect data-draw="1" pathLength={1} x="126" y="78" width="14" height="18" stroke={BLUE} strokeWidth={1.5} />
      <rect data-draw="1" pathLength={1} x="146" y="110" width="12" height="14" stroke={BLUE} strokeWidth={1.5} />
      <path data-draw="1" pathLength={1} d="M136 164v-22h12v22" stroke={BLUE} strokeWidth={1.5} />

      {/* Location pin floating above */}
      <path
        data-draw="1"
        pathLength={1}
        d="M164 62c0-10-16-24-16-34a16 16 0 1 1 32 0c0 10-16 24-16 34z"
        stroke={BLUE}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <path data-draw="1" pathLength={1} d="M164 23a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" stroke={BLUE} strokeWidth={1.6} />

      {/* Right building */}
      <path data-draw="1" pathLength={1} d="M178 164v-58h48v58" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <rect data-draw="1" pathLength={1} x="188" y="118" width="10" height="10" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="206" y="118" width="10" height="10" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="188" y="138" width="10" height="10" stroke={INK} strokeWidth={1.4} />
      <rect data-draw="1" pathLength={1} x="206" y="138" width="10" height="10" stroke={INK} strokeWidth={1.4} />

      {/* Minimal tree */}
      <line data-draw="1" pathLength={1} x1="244" y1="164" x2="244" y2="138" stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
      <path data-draw="1" pathLength={1} d="M244 140c-9 0-14-9-14-20s5-20 14-20 14 9 14 20-5 20-14 20z" stroke={INK} strokeWidth={1.5} />
    </svg>
  );
}

export function RoomsLineArt() {
  return (
    <svg
      viewBox="0 0 280 180"
      fill="none"
      className="line-art w-full h-auto max-w-[280px]"
      aria-hidden="true"
    >
      {/* Fills (fade in after lines finish) */}
      <rect data-fill="room" x="140" y="36" width="114" height="64" fill={BLUE_PALE} />
      <rect data-fill="window" x="52" y="54" width="22" height="22" fill={LIT} />

      {/* Ground line */}
      <line data-draw="1" pathLength={1} x1="6" y1="164" x2="274" y2="164" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />

      {/* Cutaway outer shell & roof */}
      <path data-draw="1" pathLength={1} d="M26 164V36h228v128" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <line data-draw="1" pathLength={1} x1="18" y1="36" x2="262" y2="36" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <line data-draw="1" pathLength={1} x1="26" y1="100" x2="254" y2="100" stroke={INK} strokeWidth={1.6} />
      <line data-draw="1" pathLength={1} x1="140" y1="36" x2="140" y2="164" stroke={INK} strokeWidth={1.6} />

      {/* Top-left room */}
      <rect data-draw="1" pathLength={1} x="52" y="54" width="22" height="22" stroke={INK} strokeWidth={1.5} />
      <line data-draw="1" pathLength={1} x1="63" y1="54" x2="63" y2="76" stroke={INK} strokeWidth={1.2} />
      <path data-draw="1" pathLength={1} d="M84 100V84h44v16M84 88h14v-6h-10" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />

      {/* Top-right room (highlighted blue) */}
      <rect data-draw="1" pathLength={1} x="140" y="36" width="114" height="64" stroke={BLUE} strokeWidth={1.8} strokeLinejoin="round" />
      <rect data-draw="1" pathLength={1} x="186" y="52" width="24" height="20" stroke={BLUE} strokeWidth={1.4} />
      <line data-draw="1" pathLength={1} x1="198" y1="52" x2="198" y2="72" stroke={BLUE} strokeWidth={1.4} />
      <path data-draw="1" pathLength={1} d="M150 100V86h36v14M208 100V86h36v14" stroke={BLUE} strokeWidth={1.5} strokeLinejoin="round" />

      {/* Bottom-left room */}
      <path data-draw="1" pathLength={1} d="M46 164v-24h42v24M56 140v-12h12v12" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path data-draw="1" pathLength={1} d="M104 164v-16h24v16" stroke={INK} strokeWidth={1.5} />

      {/* Bottom-right room */}
      <path data-draw="1" pathLength={1} d="M168 100v14M162 114h12M197 100v14M191 114h12M226 100v14M220 114h12" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <path data-draw="1" pathLength={1} d="M150 164v-14h26v14M184 164v-14h26v14M218 164v-14h26v14" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

export function EnquiryLineArt() {
  return (
    <svg
      viewBox="0 0 280 180"
      fill="none"
      className="line-art w-full h-auto max-w-[280px]"
      aria-hidden="true"
    >
      {/* Fills (fade in after lines finish) */}
      <path data-fill="arch" d="M116 86a24 24 0 0 1 48 0H116z" fill={LIT} />
      <rect data-fill="envelope" x="196" y="58" width="68" height="46" fill={BLUE_PALE} />

      {/* Ground line */}
      <line data-draw="1" pathLength={1} x1="6" y1="164" x2="274" y2="164" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />

      {/* Calendar with checkmark */}
      <rect data-draw="1" pathLength={1} x="24" y="54" width="64" height="54" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <line data-draw="1" pathLength={1} x1="24" y1="68" x2="88" y2="68" stroke={INK} strokeWidth={1.6} />
      <line data-draw="1" pathLength={1} x1="40" y1="46" x2="40" y2="60" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      <line data-draw="1" pathLength={1} x1="72" y1="46" x2="72" y2="60" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      <path data-draw="1" pathLength={1} d="M46 86l7 7 15-15" stroke={INK} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />

      {/* Arched doorway */}
      <path data-draw="1" pathLength={1} d="M104 164V86a36 36 0 0 1 72 0v78" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path data-draw="1" pathLength={1} d="M116 164V86a24 24 0 0 1 48 0v78" stroke={INK} strokeWidth={1.5} />
      <line data-draw="1" pathLength={1} x1="116" y1="86" x2="164" y2="86" stroke={INK} strokeWidth={1.5} />
      <path data-draw="1" pathLength={1} d="M150 124h.01" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />

      {/* Potted plant */}
      <path data-draw="1" pathLength={1} d="M196 164l4-24h22l4 24z" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path data-draw="1" pathLength={1} d="M211 140v-22M211 128c-10-2-14-10-12-16 8 0 12 6 12 16zm0-4c10-2 14-10 12-16-8 0-12 6-12 16z" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />

      {/* Blue envelope */}
      <rect data-draw="1" pathLength={1} x="196" y="58" width="68" height="46" stroke={BLUE} strokeWidth={1.8} strokeLinejoin="round" />
      <path data-draw="1" pathLength={1} d="M196 58l34 26 34-26" stroke={BLUE} strokeWidth={1.8} strokeLinejoin="round" />
    </svg>
  );
}

export function OwnerBuildingLineArt() {
  return (
    <svg
      viewBox="0 0 420 340"
      fill="none"
      className="line-art w-full h-auto max-w-[440px]"
      aria-hidden="true"
    >
      {/* Two windows that fade to yellow last */}
      <rect data-fill="owner-window" x="194" y="94" width="34" height="40" fill={LIT} />
      <rect data-fill="owner-window" x="276" y="164" width="34" height="40" fill={LIT} />

      {/* 1. Roof */}
      <path data-part="roof" pathLength={1} d="M180 62V36h60v26" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <line data-part="roof" pathLength={1} x1="88" y1="62" x2="332" y2="62" stroke={INK} strokeWidth={2} strokeLinecap="round" />

      {/* 2. Floors / building shell & ground line */}
      <path data-part="floors" pathLength={1} d="M98 62v264h224V62" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <line data-part="floors" pathLength={1} x1="12" y1="326" x2="408" y2="326" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />

      {/* 3. Windows */}
      <rect data-part="windows" pathLength={1} x="118" y="94" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="194" y="94" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="276" y="94" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="118" y="164" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="194" y="164" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="276" y="164" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="118" y="234" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
      <rect data-part="windows" pathLength={1} x="276" y="234" width="34" height="40" stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />

      {/* 4. Door */}
      <path data-part="door" pathLength={1} d="M190 326v-54h42v54" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <line data-part="door" pathLength={1} x1="211" y1="272" x2="211" y2="326" stroke={INK} strokeWidth={1.8} />

      {/* 5. Tree */}
      <line data-part="tree" pathLength={1} x1="366" y1="326" x2="366" y2="240" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      <path
        data-part="tree"
        pathLength={1}
        d="M366 254c-18 0-28-22-28-48s10-48 28-48 28 22 28 48-10 48-28 48z"
        stroke={INK}
        strokeWidth={1.6}
      />
    </svg>
  );
}
