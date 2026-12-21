<script setup lang="ts">
import {useData} from 'vitepress';
import {computed} from 'vue';
import {breadcrumbs} from './breadcrumbs';

const {page, theme} = useData();
const trail = computed(() =>
  breadcrumbs(page.value.relativePath, page.value.title, theme.value.sidebar),
);
</script>

<template>
  <nav aria-label="Breadcrumb" class="breadcrumbs">
    <ol itemscope itemtype="https://schema.org/BreadcrumbList">
      <li
        v-for="(item, index) in trail"
        :key="item.link"
        itemprop="itemListElement"
        itemscope
        itemtype="https://schema.org/ListItem"
      >
        <a v-if="item.link" itemprop="item" :href="item.link">
          <span itemprop="name">{{ item.text }}</span>
        </a>
        <span v-else aria-current="page" itemprop="name">{{ item.text }}</span>
        <meta itemprop="position" :content="String(index + 1)" />
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumbs {
  margin-bottom: 18px;
  font-size: 14px;
  color: var(--vp-c-text-2);

  ol {
    display: flex;
    flex-wrap: wrap;
    gap: 0 10px;
  }
  li + li::before {
    content: '';
    display: inline-block;
    width: 6px;
    height: 6px;
    margin: 0 12px 2px 0;
    border: solid var(--vp-c-text-3);
    border-width: 1px 1px 0 0;
    transform: rotate(45deg);
  }
  a {
    color: var(--vp-c-brand-1);
    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
