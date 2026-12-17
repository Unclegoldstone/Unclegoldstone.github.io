<script setup>
const props = defineProps({
  mm: { type: Number, required: true },
  distance: { type: Number, required: true },
})

// The drawing is calibrated at 50 mm, 100 m from the tower, with the
// optical axis at (0, 0). Project each plane at its own depth using f / Z.
function scaleAt(behindTower) {
  return props.mm / 50 * (100 + behindTower) / (props.distance + behindTower)
}
</script>

<template>
  <svg viewBox="-450 -300 900 600" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fl-sky" x2="0" y2="1">
        <stop stop-color="#175488"/><stop offset=".58" stop-color="#59b9db"/>
        <stop offset=".86" stop-color="#b2e5e5"/><stop offset="1" stop-color="#ffe2aa"/>
      </linearGradient>
      <linearGradient id="fl-sea" x2=".14" y2="1">
        <stop stop-color="#63c3c5"/><stop offset=".25" stop-color="#188eaa"/>
        <stop offset=".54" stop-color="#096a89"/><stop offset="1" stop-color="#123c60"/>
      </linearGradient>
      <linearGradient id="fl-tower">
        <stop stop-color="#ffe6af"/><stop offset=".42" stop-color="#fff6de"/>
        <stop offset=".57" stop-color="#fff8e1"/><stop offset=".58" stop-color="#c0dada"/>
        <stop offset="1" stop-color="#84a8bc"/>
      </linearGradient>
      <linearGradient id="fl-red">
        <stop stop-color="#ff7841"/><stop offset=".57" stop-color="#ef452d"/>
        <stop offset=".58" stop-color="#b32d27"/><stop offset="1" stop-color="#812a35"/>
      </linearGradient>
      <pattern id="fl-wave" patternUnits="userSpaceOnUse" width="310" height="125">
        <path fill="#b7f5e9" opacity=".48" d="M4 18h69l-19 3H16zm65 7h21l-10 2H65zm72 37h94l-68 3zm105 38h54l-42 2zM8 103h79l-61 3zM220 3h28l-15 2z"/>
        <path fill="#0e4e71" opacity=".37" d="M20 71l135-3-58 4zm83-32h93l-65 3zm-13 72h137l-56 4zm128-79h62l-47 3z"/>
      </pattern>
      <path id="fl-cloud" fill="#fff9dc" d="M0 0q9-19 47-15 16-38 61-26 33-91 111-52 17 7 31 41 40-14 61 17 44-7 54 21 70 1 94 14z"/>
      <path id="fl-bird" fill="#1e4b65" d="M-23-10Q-11-11 0-3 13-16 24-13 10-10 0 3-12-7-23-10"/>
      <path id="fl-tree" fill="currentColor" d="M0-100l-10 33 5-2-13 26 8-3-14 24 10-2L-29 0H27L13-27l9 3L9-49l7 3-12-25 6 3z"/>
      <g id="fl-pines">
        <use href="#fl-tree" x="-43" y="1"/><use href="#fl-tree" transform="translate(-11 2) scale(.61 .82)"/>
        <use href="#fl-tree" transform="translate(22 2) scale(1 1.31)"/><use href="#fl-tree" transform="translate(58 3) scale(.7)"/>
      </g>
      <g id="fl-boat">
        <path d="M-68 6h127L21 11h-65z" fill="#073c56" opacity=".7"/>
        <path d="M-48-10h97L36 2h-68z" fill="#183c50"/>
        <path d="M-46-10h90L40-6h-80z" fill="#fd682e"/>
        <path d="M0-110V-10" stroke="#233954" stroke-width="2"/>
        <path d="M-3-102l-40 83 40 3zM3-97l4 81h34z" fill="#fff1cb"/>
        <path d="M-3-102l-7 78-33 5 40 3zM3-97l11 77 27 4H7z" fill="#c6dadd"/>
        <path d="M0-110l22 4-22 5z" fill="#f65a32"/>
        <path d="M-104 2H-9l-52 3zm115 0h51L22 5zm-44 12h40l-20 2z" fill="#d9fbec"/>
      </g>

      <g id="fl-horizon">
        <path fill="url(#fl-sky)" d="M-1300-850h2600V1h-2600z"/>
        <circle cx="-236" cy="-168" r="72" fill="#fff5bb" opacity=".23"/>
        <circle cx="-236" cy="-168" r="57" fill="#fff1b1"/>
        <g fill="#fff9dc" opacity=".9">
          <use href="#fl-cloud" transform="translate(-692 -112) scale(1.19 .83)"/>
          <use href="#fl-cloud" transform="translate(209 -188) scale(.88 .75)"/>
          <use href="#fl-cloud" transform="translate(-1270 -265) scale(1.55)"/>
          <use href="#fl-cloud" transform="translate(535 -298) scale(1.65 1.35)"/>
          <use href="#fl-cloud" transform="translate(-500 -426) scale(.82 .5)"/>
          <use href="#fl-cloud" transform="translate(44 -598) scale(.6 .33)"/>
          <path d="M-480-87h333l-152 10zm463-91h198l-134 6zM-140-64H51l-95 5z"/>
        </g>
        <path fill="url(#fl-sea)" d="M-1300 0h2600v850h-2600z"/>
        <path fill="url(#fl-wave)" d="M-1300 0h2600v850h-2600z"/>
        <path fill="#ffe9a6" opacity=".8" d="M-325 70h188l-105 5zm39 22h140l-71 4zm-27 7h65l-15 4zm46 36h94l-73 3zm-53 26h137l-60 4zm57 17h65l-37 4zm-21 69h100l-75 3z"/>
      </g>

      <g id="fl-summits" transform="scale(1 .84)">
        <path fill="#89afc0" d="M-1220 24l120-36 49-40 93 3 167-83 180 104 72-37 131 45 103-58 86 37 68-14 49 27 78-61 29 12 48-33 21 2 43-41 42 32 24 3 56 56 55-11 101 52 138-60 59 12 162-59 153 83 201 66z"/>
        <path fill="#517da3" d="M-124 22l81-61 33 3 61-55 22 3 43-61 45 47 23 1 91 79 69-17 105 61z"/>
        <path fill="#7096b7" d="M116-149L85-68l16-5-33 41-82 36-55 3L51-91l22 3zM116-149l22 67 27 28 41 8-32-31 59 29-49-53-23-1z"/>
        <path fill="#ffedd4" d="M-24-36L51-91l22 3 43-61 45 47 23 1 26 27-39-15 10 13-28-13-14-22 2 22-25-41-23 43-18 13 3-9-43 37 12-27z"/>
        <path fill="#c6e0e3" d="M116-149l23 38 2 22-25-41-5 21-19 30 6-23zM154-101l30 0 26 27-39-15 10 13z"/>
        <path fill="#316589" d="M-902 26l210-78 68 12 123-54 70 53 49-12 134 67 112-36 54 9 35-9 61 26 61-12 107-40 43 13 102-48 239 61 65-23 232 72z"/>
        <path fill="#eaeddb" d="M-903 26h1714v2H-903z"/>
      </g>

      <g id="fl-shore">
        <path fill="#285d71" d="M-1250 60l310-150 102 9 134 66 176-79 126 93 96-13 43 36 84 10 89 28zM85 60l98-23 21-19 78-2 23-19 102 6 168-97 71 22 114-40 400 172z"/>
        <path fill="#164a5b" d="M-1000 60l244-98 171 22 124 48 116-10 110 38zM198 60l103-24 93-3 125-43 279 70z"/>
        <g color="#285d71">
          <use href="#fl-pines" transform="translate(-342 0) scale(.31)"/>
          <use href="#fl-pines" transform="translate(-259 29) scale(.24)"/>
          <use href="#fl-pines" transform="translate(228 26) scale(.18)"/>
          <use href="#fl-pines" transform="translate(318 8) scale(.23)"/>
        </g>
        <path fill="#fff2ce" d="M-560 60h451l-132 4zm658 0h542l-376 4z"/>
        <use href="#fl-boat" transform="translate(333 82) scale(.43)"/>
        <use href="#fl-boat" transform="translate(-588 92) scale(.5)"/>
        <use href="#fl-bird" transform="translate(-121 -129) rotate(12) scale(.84)"/>
        <use href="#fl-bird" transform="translate(-71 -146) rotate(-14) scale(.52)"/>
        <use href="#fl-bird" transform="translate(-64 -108) scale(.36)"/>
      </g>

      <g id="fl-island">
        <path fill="#0b576a" d="M-225 169h474l-147 10-53-3-62 6-96-8z"/>
        <path fill="#203d4b" d="M-222 166l45-10 23-27 44-3 38-26 53-12 101 6 30 16 42 5 20 28 26 1 30 23z"/>
        <path fill="#4e6970" d="M-154 129l36-6 26 8-21 12-13 23-45-1zm86-26l96-7-22 24-30 3-18 30-38 3 20-34-45 5zm149 8l44 7-27 18 2 15-38 6 24-28z"/>
        <path fill="#e3a15e" d="M-177 156l23-27 32-4-17 10-12 19zm67-30 38-26 75-9-24 19-38 9 4-9zm119 18 27-25 41-5-28 18-26 7z"/>
        <g color="#173e45">
          <use href="#fl-pines" transform="translate(108 111) scale(.51 .52)"/>
          <use href="#fl-pines" transform="translate(146 126) scale(.36 .32)"/>
          <use href="#fl-pines" transform="translate(-82 111) scale(.39 .31)"/>
        </g>
        <path fill="#678e43" d="M-164 135l64-29 69-21 116 7 70 27-66-5-41-9-56 3-36-6-41 16z"/>
        <path fill="#ced366" d="M-114 116l71-28 71 3 53 13-70-6-26 5-31-6z"/>
        <g transform="translate(39 94)">
          <path fill="#ffdf9b" d="M0 0v-27l15-14 42 14V0z"/>
          <path fill="#82a0a5" d="M26-28h31V0H26z"/>
          <path fill="#c53924" d="M-5-24l18-20h37l13 20H26L13-39-1-24z"/>
          <path fill="#273f49" d="M10 0v-17h7V0zm22-17h6v9h-6zm12 0h6v9h-6z"/>
          <path d="M38-41v-9h5v9" fill="#fff6d8"/>
        </g>
        <!-- The beacon and its base span 192 drawing units, about 10 m. -->
        <path fill="url(#fl-tower)" d="M-18-38h36L29 93h-58z"/>
        <path fill="url(#fl-red)" d="M-19-24h38L22 8h-44zm-6 64h50l2 27h-54z"/>
        <path fill="#234959" opacity=".55" d="M-18-35h36l1 12-20 4z"/>
        <path fill="#223e4c" d="M-32 97v-6h64v6zM-29-46h58v5l-11 7h-36l-11-7z"/>
        <path fill="#ff973a" d="M-16-71h32v25h-32z"/>
        <path d="M-10-68H9v20h-19z" fill="#ffec81"/>
        <circle cy="-57" r="6" fill="#fffef1"/>
        <path d="M-16-46v-25h32v25M-8-71v25M8-71v25" fill="none" stroke="#153b48" stroke-width="2.7"/>
        <path fill="url(#fl-red)" d="M-20-72Q-18-80 0-87q18 7 20 15z"/>
        <path d="M-21-71h42M0-86v-10M-30-46h60" stroke="#193d4b" stroke-width="3"/>
        <path d="M-27-45v-11h54v11m-47-11v11m8-11v11m8-11v11m8-11v11m8-11v11m8-11v11" fill="none" stroke="#153545" stroke-width="1.4"/>
        <path fill="#173d4b" d="M-6-9h7v12h-7zm0 27h7v12h-7zm0 30h7v12h-7zm-5 43V77a7 7 0 0 1 14 0v14z"/>
        <path fill="#fff4d4" d="M-9 2H3v2H-9zm0 27H3v2H-9zm0 30H3v2H-9z"/>
        <path d="M-11 96l-22 4 39 4-48 8 13 5" stroke="#fce4ae" stroke-width="3.5" fill="none"/>
        <path fill="#ecf8d9" d="M-252 167l80-3 32 3 27-6 22 6 77 1-87 5zm281 0 42-4 19 3 7-7 20 6 150 2-144 5zm-130 14H14l-42 3zm153 4h72l-33 3z"/>
      </g>
      <g id="fl-near">
        <use href="#fl-boat" transform="translate(-277 231) scale(1.48)"/>
        <use href="#fl-boat" transform="translate(719 202) scale(1.7)"/>
        <path fill="#133d49" d="M-1500 157l359-128 260 186 160 70 120 183 266 86 180 346h-1345zM1500 74L864 305 727 457l-187 48-176 192-365 203h1501z"/>
        <g color="#133d49">
          <use href="#fl-pines" transform="translate(-874 348) scale(4.1)"/>
          <use href="#fl-pines" transform="translate(1170 386) scale(4.6)"/>
          <use href="#fl-pines" transform="translate(809 526) scale(2.1)"/>
        </g>
        <path fill="#478269" d="M-1400 277l278 155 293-22 263 108 162 23 234 310h-1230zM1480 270L820 493l-130 91-100-2-290 290h1180z"/>
        <path fill="#e4c75b" d="M-1340 572l248-17 179 68 326-33 292 161 80 124h-1125zM1430 451L870 632 610 752l-174 133h994z"/>
      </g>
    </defs>

    <use href="#fl-horizon" :transform="`scale(${mm / 50})`" />
    <use href="#fl-summits" :transform="`scale(${scaleAt(600)})`" />
    <use href="#fl-shore" :transform="`scale(${scaleAt(180)})`" />
    <use href="#fl-island" :transform="`scale(${scaleAt(0)})`" />
    <use href="#fl-near" :transform="`scale(${scaleAt(-28)})`" />
  </svg>
</template>
