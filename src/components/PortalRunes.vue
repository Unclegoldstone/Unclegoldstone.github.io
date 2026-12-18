<template>
  <!-- Coordinates follow the 1254 × 1254 source drawing, independent of the spinning sky. -->
  <svg viewBox="0 0 1254 1254" class="portal-runes" aria-hidden="true">
    <defs>
      <filter id="portal-rune-glow" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="12" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#portal-rune-glow)" fill="none" stroke-width="18" stroke-linejoin="round">
      <!-- Keystone -->
      <path fill="#ffc144" d="M620 118h15v16h8v22h7v16h9v9h10v6h22v8h19v13h-19v8h-23v6h-17v15h-8v20h-8v26h-15v-26h-8v-20h-8v-15h-17v-6h-23v-8h-19v-13h19v-8h22v-6h10v-9h9v-16h7v-22h8z" />
      <path fill="#fff6b4" d="M628 145l14 43 43 14-43 14-14 43-14-43-43-14 43-14z" />
      <!-- Sun, Venus, Jupiter -->
      <g stroke="#ae67fa">
        <circle cx="317" cy="421" r="28" />
        <path d="M317 359v34m0 56v30m-58-58h30m56 0h31" />
      </g>
      <g stroke="#ff5996">
        <circle cx="292" cy="658" r="29" />
        <path d="M292 687v49m-24-23h49" />
      </g>
      <path stroke="#ff9f32" d="M277 964a25 25 0 1 1 48 7q-5 20-26 31m-17 1h76m-29-18v44" />
      <!-- Moon, Mars, horned Mercury -->
      <path fill="#64baff" d="M945 377a46 46 0 1 0 0 87v-11a33 33 0 0 1 0-65z" />
      <g stroke="#e52832">
        <circle cx="947" cy="695" r="28" />
        <path d="M966 675l35-36m-31 0h31v28" />
      </g>
      <g stroke="#46db64">
        <circle cx="937" cy="994" r="31" />
        <path d="M899 936q12 31 38 31t37-31" />
      </g>
    </g>
  </svg>
</template>
