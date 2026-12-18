<script setup>
import { useId } from 'vue'
import PortalRunes from './PortalRunes.vue'
import portalUrl from '../assets/transitions/playground-portal.webp'

defineProps({ light: { type: Number, default: 0 } })
const gateId = useId()
</script>

<template>
  <svg viewBox="0 0 512 512" aria-hidden="true">
    <!-- Recessed stone slab on an 8px grid. The sky fades over it as the runes light up. -->
    <g v-if="light < 1" transform="scale(8)">
      <rect x="18.5" y="18" width="27" height="33" fill="#482c21" />
      <path fill="#674f47" d="M20 50V28h1v-3h1v-2h2v-2h3v-1h10v1h3v2h2v2h1v3h1v22Z" />
      <path fill="#be9e94" d="M21 48V28h1v-3h2v-2h3v-1h10v1h2v2h2v3h1v20Z" />
      <path fill="#a5847b" d="M22 48V29h1v-3h2v-2h3v-1h9v1h2v2h2v2h1v20Z" />
      <path fill="#86675f" d="M21 48h19v-3h1V29h2v20H21Z M21 42h2v2h2v1h-4Z M37 23h2v2h-2Z" />
      <!-- Small chips and stepped hairline cracks along the edges. -->
      <path fill="#75574e" d="M21 32h4v1h2v2h1v2h-1v-1h-1v-2h-2v-1h-3Z M33 49v-4h2v-2h1v-2h2v1h-1v2h-1v2h-2v3Z" />
      <path fill="#947269" d="M29 26h2v1h-2Z M36 31h2v2h-2Z M34 34h1v1h-1Z M26 40h2v1h-2Z M29 42h1v1h-1Z" />
      <path fill="#be9e94" d="M25 28h2v1h-2Z M36 33h2v1h-2Z M22 33h2v1h-2Z M31 38h2v1h-2Z M36 44h1v2h-1Z" />
    </g>
    <!-- The WebP includes the sky. Mask the entire stepped opening, including the fixed stars. -->
    <mask :id="gateId">
      <rect width="512" height="512" fill="white" />
      <path fill="black" :opacity="1 - light"
        d="M211 149H301V157H315V164H325V171H333V178H340V187H347V201H353V218H361V236H353V289H361V361H353V368H347V375H342V406H171V375H165V368H159V361H152V289H159V236H152V218H159V201H165V187H173V178H179V171H187V164H197V157H211Z" />
    </mask>
    <g :mask="`url(#${gateId})`">
      <image :href="portalUrl" width="512" height="512" />
      <svg v-if="light > 0" viewBox="0 0 100 100">
        <clipPath id="vortex"><circle cx="50" cy="58" r="19" /></clipPath>
        <g clip-path="url(#vortex)">
          <image :href="portalUrl" width="100" height="100">
            <animateTransform attributeName="transform" type="rotate" from="0 50 58" to="360 50 58" dur="3s" repeatCount="indefinite" />
          </image>
          <circle cx="50" cy="58" r="19" fill="#c7e7c9" :opacity="light * 0.35" />
        </g>
      </svg>
    </g>
    <PortalRunes v-if="light > 0" :opacity="light" />
  </svg>
</template>
