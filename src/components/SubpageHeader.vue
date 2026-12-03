<script setup>
defineProps({
  current: { type: String, required: true },
  light: { type: Boolean, default: false },
})

defineEmits(['toggle-theme'])

const links = [
  { key: 'home', label: '首页', href: './index.html' },
  { key: 'blog', label: 'BLOGS', href: './blog.html' },
  { key: 'works', label: 'WORKS', href: './works.html' },
  { key: 'knowledge', label: 'KNOWLEDGE', href: './knowledge.html' },
]
</script>

<template>
  <header class="subpage-header" :class="{ 'subpage-header--light': light }">
    <div class="subpage-header__inner">
      <a class="subpage-header__brand" href="./index.html" aria-label="Goldstone，返回小站首页">
        <span class="subpage-header__mark" aria-hidden="true">G</span>
        <span class="subpage-header__wordmark">GOLDSTONE<span class="subpage-header__tagline">每个像素都有自己的可能</span></span>
      </a>
      <nav class="subpage-header__nav" aria-label="网站导航">
        <a v-for="link in links" :key="link.key" class="subpage-header__link" :href="link.href" :aria-current="current === link.key ? 'page' : undefined">{{ link.label }}</a>
      </nav>
      <div class="subpage-header__actions">
        <slot name="actions" />
        <button class="subpage-header__theme" type="button" :aria-label="light ? '切换深色主题' : '切换浅色主题'" @click="$emit('toggle-theme')">{{ light ? '☾' : '☼' }}</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
:global(:root) {
  --subpage-header-height: 80px;
}

:global(body) {
  padding-top: var(--subpage-header-height);
}

:global(html:root) {
  scroll-padding-top: calc(var(--subpage-header-height) + 24px);
}

.subpage-header {
  --header-bg: #11191b;
  --header-panel: #172022;
  --header-line: #2b3935;
  --header-text: #dce2d7;
  --header-muted: #91a098;
  --header-accent: #b8da86;
  position: fixed;
  inset: 0 0 auto;
  z-index: 30;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: var(--subpage-header-height);
  min-height: var(--subpage-header-height);
  max-height: var(--subpage-header-height);
  margin: 0;
  padding: 0 28px;
  border: 0;
  border-bottom: 1px solid var(--header-line);
  background: var(--header-bg);
  color: var(--header-text);
  font: 400 14px/1.5 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif;
  isolation: isolate;
}

.subpage-header--light {
  --header-bg: #f1efe5;
  --header-panel: #e7e8dc;
  --header-line: #c5cbbc;
  --header-text: #263a32;
  --header-muted: #576b5c;
  --header-accent: #476736;
}

.subpage-header__inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 28px;
  box-sizing: border-box;
  width: 100%;
  max-width: 1280px;
  height: 100%;
  margin: 0 auto;
  padding: 0;
  border: 0;
}

.subpage-header__brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  justify-self: start;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--header-text);
  background: none;
  text-decoration: none;
  white-space: nowrap;
}

.subpage-header__mark {
  display: grid;
  place-items: center;
  flex: 0 0 37px;
  box-sizing: border-box;
  width: 37px;
  height: 37px;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--header-accent);
  color: var(--header-bg);
  font: 700 26px/1 Consolas, 'Courier New', monospace;
  letter-spacing: 0;
  clip-path: polygon(5px 0, calc(100% - 5px) 0, calc(100% - 5px) 5px, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 5px calc(100% - 5px), 0 calc(100% - 5px), 0 5px, 5px 5px);
}

.subpage-header__wordmark {
  display: block;
  margin: 0;
  padding: 0;
  font: 700 17px/1 Consolas, 'Courier New', monospace;
  letter-spacing: 1.6px;
}

.subpage-header__tagline {
  display: block;
  margin: 6px 0 0;
  padding: 0;
  color: var(--header-muted);
  font: 400 9px/1.25 'Microsoft YaHei', 'PingFang SC', sans-serif;
  letter-spacing: 2px;
}

.subpage-header__nav {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;
  justify-self: end;
  gap: 28px;
  min-width: 0;
  width: auto;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--header-muted);
  font: 400 12px/1 Consolas, 'Microsoft YaHei', monospace;
  letter-spacing: 0;
}

.subpage-header__link {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: auto;
  height: 44px;
  margin: 0;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--header-muted);
  font: 400 12px/1 Consolas, 'Microsoft YaHei', monospace;
  letter-spacing: 0;
  white-space: nowrap;
  text-decoration: none;
}

.subpage-header__link[aria-current='page'] {
  border-bottom-color: var(--header-accent);
  color: var(--header-accent);
}

.subpage-header__link:hover {
  color: var(--header-accent);
}

.subpage-header__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: auto;
  height: 34px;
  margin: 0;
  padding: 0;
  border: 0;
}

.subpage-header__theme,
.subpage-header__actions :slotted(.mobile-directory) {
  box-sizing: border-box;
  flex: 0 0 34px;
  width: 34px;
  min-width: 34px;
  height: 34px;
  min-height: 34px;
  margin: 0;
  padding: 0;
  border: 1px solid var(--header-line);
  border-radius: 0;
  background: var(--header-panel);
  color: var(--header-accent);
  font: 400 22px/1 Consolas, 'Courier New', monospace;
  letter-spacing: 0;
  cursor: pointer;
}

.subpage-header__theme {
  display: grid;
  place-items: center;
}

.subpage-header__theme:hover {
  border-color: var(--header-accent);
}

.subpage-header__brand:focus-visible,
.subpage-header__link:focus-visible,
.subpage-header__theme:focus-visible,
.subpage-header__actions :slotted(.mobile-directory:focus-visible) {
  outline: 2px solid var(--header-accent);
  outline-offset: 4px;
}

@media (max-width: 720px) {
  :global(:root) {
    --subpage-header-height: 108px;
  }

  .subpage-header {
    padding: 0 18px;
  }

  .subpage-header__inner {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: 60px 47px;
    column-gap: 12px;
    row-gap: 0;
  }

  .subpage-header__brand {
    grid-column: 1;
    grid-row: 1;
    gap: 9px;
  }

  .subpage-header__mark {
    flex-basis: 30px;
    width: 30px;
    height: 30px;
    font-size: 23px;
  }

  .subpage-header__wordmark {
    font-size: 14px;
    letter-spacing: 1px;
  }

  .subpage-header__tagline {
    margin-top: 5px;
    font-size: 8px;
    letter-spacing: 1px;
  }

  .subpage-header__actions {
    grid-column: 2;
    grid-row: 1;
  }

  .subpage-header__nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-column: 1 / -1;
    grid-row: 2;
    justify-self: stretch;
    gap: 0;
    width: 100%;
    height: 47px;
  }

  .subpage-header__link {
    width: 100%;
    height: 47px;
    font-size: 11px;
  }
}

@media (max-width: 360px) {
  .subpage-header {
    padding-right: 12px;
    padding-left: 12px;
  }
}
</style>

