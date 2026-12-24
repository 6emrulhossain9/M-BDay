import type { WishId } from '@/strings';

const STARS: ReadonlyArray<[number, number, number]> = [
  [28, 25, 1.2], [76, 47, 0.8], [124, 22, 1.1], [176, 39, 0.7],
  [215, 18, 1.1], [315, 33, 0.8], [338, 67, 0.7], [44, 80, 0.7],
];

function Blossom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle r="9" fill="#e9b8ad" opacity=".18" filter="url(#wishGlow)" />
      <path d="M0 0C-9-2-10-12-3-13C1-12 2-5 0 0Z" fill="url(#petal)" />
      <path d="M0 0C3-9 12-9 12-3C10 1 5 2 0 0Z" fill="url(#petal)" />
      <path d="M0 0C9 3 9 12 3 12C-1 10-2 5 0 0Z" fill="url(#petal)" />
      <path d="M0 0C-3 9-12 9-12 3C-10-1-5-2 0 0Z" fill="url(#petal)" />
      <path d="M0 0C-6-6-3-14 2-12C6-9 5-4 0 0Z" fill="url(#petal)" />
      <circle r="2.2" fill="#d7a95f" />
    </g>
  );
}

export function WishArt({ id }: { id: WishId }) {
  const uid = `wish-${id}`;
  return (
    <svg
      viewBox="0 0 360 220"
      className="wish-art"
      role="img"
      aria-label={`${id} wish illustration`}
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x2="0" y2="1">
          <stop stopColor="#101a29" />
          <stop offset=".6" stopColor="#24404a" />
          <stop offset="1" stopColor="#776448" />
        </linearGradient>
        <linearGradient id={`${uid}-water`} x2="0" y2="1">
          <stop stopColor="#314a4b" />
          <stop offset="1" stopColor="#101b24" />
        </linearGradient>
        <radialGradient id={`${uid}-moon`}>
          <stop stopColor="#fff8d8" />
          <stop offset=".72" stopColor="#e8d9ae" />
          <stop offset="1" stopColor="#b7b99e" />
        </radialGradient>
        <radialGradient id={`${uid}-lantern`}>
          <stop stopColor="#ffda96" />
          <stop offset=".5" stopColor="#d16b3c" />
          <stop offset="1" stopColor="#6b292b" />
        </radialGradient>
        <linearGradient id="petal" x2=".8" y2="1">
          <stop stopColor="#f4d6c9" />
          <stop offset="1" stopColor="#bd7180" />
        </linearGradient>
        <linearGradient id={`${uid}-fish`} x2=".2" y2="1">
          <stop stopColor="#f0b05f" />
          <stop offset=".55" stopColor="#bd4e39" />
          <stop offset="1" stopColor="#6f2930" />
        </linearGradient>
        <filter id="wishGlow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${uid}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="2" seed="11" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncA type="table" tableValues="0 .13" /></feComponentTransfer>
        </filter>
      </defs>

      <rect width="360" height="220" fill={`url(#${uid}-sky)`} />
      <path d="M0 118Q48 92 91 112T179 105T268 111T360 97V160H0Z" fill="#25373c" opacity=".86" />
      <path d="M0 135Q55 118 104 132T198 123T285 132T360 118V166H0Z" fill="#17272e" />
      <rect y="145" width="360" height="75" fill={`url(#${uid}-water)`} />
      <path d="M0 145Q47 138 93 146T180 142T273 147T360 140" fill="none" stroke="#b5a17c" strokeOpacity=".36" />
      <g fill="#dbe2d9" opacity=".72">
        {STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
      </g>

      {/* Shared water sheen and a single warm festival lantern for cohesion. */}
      <path d="M16 169Q62 164 103 169M255 181Q301 176 342 181M118 197Q180 192 238 197" fill="none" stroke="#8ea8a0" strokeOpacity=".3" strokeWidth="1.2" />
      <circle cx="43" cy="59" r="28" fill="#e78a49" opacity=".22" filter="url(#wishGlow)" />
      <path d="M43 30V40M43 81V93" stroke="#d8bd88" strokeWidth="1.3" />
      <path d="M32 42Q43 37 54 42L57 69Q43 78 29 69Z" fill={`url(#${uid}-lantern)`} stroke="#d8bd88" strokeWidth="1.2" />
      <path d="M33 46Q43 49 54 46M31 66Q43 70 55 66" fill="none" stroke="#efc781" strokeOpacity=".55" />
      <path d="M43 76V88" stroke="#ad3440" strokeWidth="2" />

      {id === 'moon' && (
        <g>
          <circle cx="250" cy="67" r="50" fill="#e8e2bc" opacity=".1" />
          <circle cx="250" cy="67" r="33" fill={`url(#${uid}-moon)`} />
          <circle cx="238" cy="57" r="5" fill="#8f927f" opacity=".18" />
          <circle cx="262" cy="74" r="7" fill="#8f927f" opacity=".14" />
          <circle cx="250" cy="44" r="3" fill="#7d877c" opacity=".15" />
          {[0, 1, 2, 3, 4].map((n) => (
            <path key={n} d={`M${226 + n * 11} 150q-6 ${9 + n % 2 * 3} 2 ${20 + n * 2}`} fill="none" stroke="#d8c98d" strokeOpacity={0.42 - n * 0.05} strokeWidth="2" />
          ))}
        </g>
      )}

      {id === 'plum' && (
        <g fill="none" strokeLinecap="round">
          <path d="M71 199Q114 155 143 127T212 72Q238 49 286 42" stroke="#382b28" strokeWidth="8" />
          <path d="M137 132Q139 99 120 81M192 91Q207 112 238 113M228 68Q250 78 268 99" stroke="#49302c" strokeWidth="4" />
          <path d="M72 198Q114 155 143 127T212 72Q238 49 286 42" stroke="#927354" strokeOpacity=".58" strokeWidth="1.3" />
          <Blossom x={120} y={81} scale={0.8} /><Blossom x={144} y={122} scale={0.92} />
          <Blossom x={192} y={91} scale={0.8} /><Blossom x={238} y={111} scale={0.72} />
          <Blossom x={263} y={58} scale={0.9} /><Blossom x={283} y={42} scale={0.68} />
        </g>
      )}

      {id === 'crane' && (
        <g>
          <circle cx="279" cy="58" r="28" fill={`url(#${uid}-moon)`} opacity=".86" />
          <path d="M104 116Q133 83 159 94Q178 101 191 89Q186 105 170 111Q154 116 138 108Q126 108 116 123Z" fill="#e9e4d7" stroke="#29333a" strokeWidth="2" />
          <path d="M128 107Q132 77 157 67Q151 91 161 101Q144 95 128 107Z" fill="#f6f1e3" stroke="#29333a" strokeWidth="1.5" />
          <path d="M159 97Q176 72 197 76Q185 88 174 106" fill="#c9d0c9" stroke="#29333a" strokeWidth="1.5" />
          <path d="M190 90Q204 84 214 88L198 94Z" fill="#b64d3e" />
          <path d="M137 113L120 127M148 114L137 130" stroke="#a94b40" strokeWidth="1.4" />
          <circle cx="185" cy="91" r="1.5" fill="#161a20" />
          <path d="M80 172Q139 166 201 173" stroke="#9daf9f" strokeOpacity=".33" />
        </g>
      )}

      {id === 'koi' && (
        <g>
          <ellipse cx="215" cy="133" rx="74" ry="24" fill="none" stroke="#afc1aa" strokeOpacity=".27" />
          <path d="M149 132Q180 94 234 109Q257 114 272 96L268 132L278 159Q253 147 234 153Q181 170 149 132Z" fill={`url(#${uid}-fish)`} stroke="#51282c" strokeWidth="2" />
          <path d="M153 132Q128 108 115 111Q125 130 115 151Q134 155 153 132Z" fill="#d88f51" stroke="#733532" strokeWidth="1.5" />
          <path d="M193 109Q208 113 216 132Q197 131 193 109ZM227 112Q240 120 243 137Q227 134 227 112Z" fill="#f2dfbd" opacity=".92" />
          <path d="M169 123q5-7 10 0m-5 7q5-7 10 0m-5 7q5-7 10 0m38-18q5-6 10 0" fill="none" stroke="#f4d59d" strokeOpacity=".62" strokeWidth="1.5" />
          <circle cx="253" cy="124" r="2" fill="#21191a" />
          <path d="M177 163q18 8 39 4" fill="none" stroke="#b9c7b4" strokeOpacity=".45" />
        </g>
      )}

      {id === 'rabbit' && (
        <g>
          <circle cx="271" cy="62" r="26" fill={`url(#${uid}-moon)`} opacity=".84" />
          <ellipse cx="224" cy="151" rx="34" ry="23" fill="#d8d8ca" stroke="#4b4b47" strokeWidth="2" />
          <circle cx="250" cy="131" r="17" fill="#e5e2d7" stroke="#4b4b47" strokeWidth="2" />
          <path d="M242 118Q230 77 246 86Q254 94 252 116ZM258 116Q258 78 270 87Q278 98 266 121Z" fill="#e6e0d4" stroke="#4b4b47" strokeWidth="2" />
          <path d="M242 101Q240 89 245 90M261 102Q263 91 268 92" fill="none" stroke="#bf8790" strokeWidth="3" />
          <circle cx="256" cy="130" r="2" fill="#352b2b" />
          <circle cx="266" cy="137" r="2.2" fill="#bf7180" />
          <path d="M199 170l-13-2m27 4l-9-4m47 6l11-3" stroke="#9cad8e" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {id === 'lotus' && (
        <g>
          <ellipse cx="214" cy="164" rx="77" ry="15" fill="#1d3332" stroke="#65847a" strokeOpacity=".6" />
          <path d="M213 164Q176 136 162 145Q178 177 213 164ZM213 164Q246 129 270 140Q258 174 213 164ZM213 164Q200 131 212 116Q231 139 213 164Z" fill="#42684e" stroke="#81967a" strokeWidth="1.5" />
          <path d="M212 159Q182 143 186 121Q205 132 212 159ZM212 159Q242 143 239 119Q220 132 212 159ZM212 159Q194 120 212 99Q229 126 212 159ZM212 159Q224 124 243 128Q236 149 212 159Z" fill="url(#petal)" stroke="#c2848b" strokeWidth="1.2" />
          <circle cx="212" cy="151" r="5" fill="#dbbb75" />
          <path d="M157 181Q202 176 249 181" stroke="#adbea5" strokeOpacity=".38" />
        </g>
      )}

      {id === 'pine' && (
        <g>
          <circle cx="273" cy="60" r="27" fill={`url(#${uid}-moon)`} opacity=".84" />
          <path d="M98 187V72M98 88L64 123H84L54 149H81L49 177H144L116 148H137L111 123H130Z" fill="#172b29" stroke="#667d6d" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M98 82L77 112H89L67 137H87L62 164H129L106 138H124L105 112H117Z" fill="#274238" />
          <path d="M98 73V178" stroke="#70533d" strokeWidth="3" />
          <path d="M149 174Q188 161 230 175T322 169" fill="none" stroke="#809389" strokeOpacity=".36" />
        </g>
      )}

      {id === 'tea' && (
        <g>
          <path d="M119 169H302" stroke="#5e4130" strokeWidth="7" />
          <path d="M141 176L135 211M282 176L290 211" stroke="#382b24" strokeWidth="5" />
          <path d="M164 128Q184 112 216 123Q234 132 227 160Q221 175 190 175Q159 171 156 151Q155 138 164 128Z" fill="#42685e" stroke="#c4a26c" strokeWidth="2" />
          <path d="M224 137Q253 126 250 146Q246 159 228 157" fill="none" stroke="#c4a26c" strokeWidth="5" />
          <path d="M155 139Q136 130 129 140Q126 148 155 152Z" fill="#42685e" stroke="#c4a26c" strokeWidth="2" />
          <path d="M172 121Q190 105 210 121Z" fill="#33594f" stroke="#c4a26c" strokeWidth="1.5" />
          <circle cx="192" cy="111" r="4" fill="#c9a66b" />
          <path d="M178 103Q169 94 178 85M196 101Q205 89 198 78" fill="none" stroke="#d8d4c2" strokeOpacity=".54" strokeWidth="2" strokeLinecap="round" />
          <path d="M255 151H282L278 169H259Z" fill="#eee1c7" stroke="#b69764" strokeWidth="1.4" />
          <path d="M255 153Q268 159 282 153" fill="none" stroke="#b76640" strokeWidth="2" />
        </g>
      )}

      <rect width="360" height="220" filter={`url(#${uid}-grain)`} opacity=".34" />
      <rect x="0.75" y="0.75" width="358.5" height="218.5" rx="3" fill="none" stroke="#c9af7d" strokeOpacity=".56" />
    </svg>
  );
}
