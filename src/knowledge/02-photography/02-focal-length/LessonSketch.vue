<script setup>
defineProps({ kind: { type: String, required: true } })
</script>

<template>
  <svg class="sketch" viewBox="0 0 268 146" role="img" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <template v-if="kind === 'focal'">
      <!-- A thin lens focused at infinity, seen from the side. -->
      <path class="glass" d="M102 27Q76 67 102 107Q128 67 102 27Z" />
      <path class="guide" d="M8 67H247M102 27V132M225 103V132" />
      <path class="sensor" d="M225 32H232V102H225Z" />
      <g class="accent">
        <path d="M10 41H102L225 67 102 93H10M47 37L54 41 47 45M47 89L54 93 47 97" />
        <circle cx="102" cy="67" r="3.3" fill="currentColor" />
        <circle cx="225" cy="67" r="3.3" fill="currentColor" />
        <path d="M102 126H141M109 122L102 126 109 130M186 126H225M218 122L225 126 218 130" />
        <text x="163.5" y="131">焦距</text>
      </g>
      <text x="33" y="18">平行光</text>
      <text x="102" y="18">后主点</text>
      <text x="228" y="18">传感器</text>
    </template>

    <template v-else>
      <g v-for="(label, i) in (kind === 'focus' ? ['对焦灯塔', '对焦远山'] : ['原位 50 mm', '后退 100 mm'])"
        :key="label" :transform="'translate(' + (6 + i * 134) + ' 9)'">
        <rect class="frame" width="122" height="98" rx="5" />
        <svg width="122" height="98" viewBox="0 0 122 98" overflow="hidden">
          <!-- Same 600 m separation as Seascape: 2 × (100 + 600) / (200 + 600). -->
          <g class="mountains" :class="{ blur: kind === 'focus' && i === 0 }"
            :transform="kind === 'perspective' && i === 1 ? 'translate(61 69) scale(1.75) translate(-61 -69)' : null">
            <path d="M25 69L51 47 59 54 76 35 95 56 101 51 121 69" />
            <path d="M46 59L51 55 55 58M65 48L72 46 76 51 80 45 87 47M59 54L51 63" />
          </g>
          <path class="sea" d="M1 69H121M68 77H81M87 77H97M55 85H70M77 90H93M102 83H111M15 88H28" />
          <g :class="{ blur: kind === 'focus' && i === 1 }">
            <path class="tower" d="M21 76L25 43H37L41 76ZM25 32H37V42H25Z" />
            <path class="stripe" d="M21 32L31 24 41 32ZM24 51L38 55 39 63 23 59Z" />
            <path d="M31 20V24M22 43H40M31 33V41M29 75V69Q31 66 33 69V75" />
            <path class="tower" d="M4 81L11 76 17 77 22 74H40L47 77 51 76 59 81Z" />
          </g>
          <path v-if="kind === 'focus'" class="accent bracket" :transform="i === 0 ? 'translate(31 36)' : 'translate(76 41)'"
            d="M-8-15H-15V-8M8-15H15V-8M15 8V15H8M-15 8V15H-8" />
        </svg>
        <text x="61" y="122">{{ label }}</text>
      </g>
    </template>
  </svg>
</template>

<style scoped>
.sketch {
  --water:#87c5d0;
  --paint:#f39d73;
  display:block;
  width:100%;
  max-width:330px;
  margin:10px auto;
  color:var(--ink);
}
.paper .sketch {--water:#346b79;--paint:#b54724}
text {fill:currentColor;stroke:none;text-anchor:middle;font-size:14px;font-weight:500}
.guide {stroke:var(--hint);stroke-width:1.1;stroke-dasharray:4 4}
.glass {stroke:var(--water);fill:var(--water);fill-opacity:.2}
.sensor {fill:var(--water);stroke:var(--water);fill-opacity:.55}
.accent {color:var(--leaf)}
.frame {fill:var(--surface);stroke:var(--rail);stroke-width:1.2}
.mountains,.sea {stroke:var(--water)}
.mountains path {vector-effect:non-scaling-stroke}
.sea {opacity:.78;stroke-width:1.3}
.tower {fill:var(--surface)}
.stripe {fill:var(--paint);stroke:var(--paint)}
.blur {filter:blur(1.7px);opacity:.75}
.bracket {stroke-width:2.5}
</style>
