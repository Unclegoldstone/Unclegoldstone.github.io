<script setup>
defineProps({name:String})
const paths = {
  shutter:'M12 5a8 8 0 1 0 0 16 8 8 0 1 0 0-16zM10 2h4M12 5V2m6 5 2-2m-8 4v4l3 2',
  aperture:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM14.3 8 20 17.9M9.7 8h11.45M7.38 12l5.74-9.94M9.69 16 3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94',
  iso:'M4 19v-4m4 4v-7m4 7V9m4 10V6m4 13V3',
  reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
  compare:'M4 5h16v14H4zM12 2v20M8 10l-2 2 2 2m8-4 2 2-2 2',
  bulb:'M9 18h6m-5 3h4M9 15c0-3-3.5-3-3.5-7a6.5 6.5 0 1 1 13 0c0 4-3.5 4-3.5 7z',
  freeze:'M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10M9 4l3 3 3-3m0 16-3-3-3 3M3.6 10.6l4.1-1.1-1.1-4.1m10.8 13.2-1.1-4.1 4.1-1.1M6.6 18.6l1.1-4.1-4.1-1.1m16.8-2.8-4.1-1.1 1.1-4.1',
  spin:'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3',
  scenery:'M2 18 9 6l7 12H2Zm11-5 3-4 6 9h-6M18 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z',
  grain:'M4 5h.4M9 5h.4M14 5h.4M19 5h.4M6.5 10h.4M11.5 10h.4M16.5 10h.4M4 15h.4M9 15h.4M14 15h.4M19 15h.4M6.5 20h.4M11.5 20h.4M16.5 20h.4',
  arrows:'M9 6l-6 6 6 6m6-12 6 6-6 6',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM12 9a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  close:'M5 5l14 14M5 19 19 5',
}
</script>
<template>
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" :stroke-width="name==='grain'?2.8:1.7" aria-hidden="true"><path :d="paths[name]" /></svg>
</template>
