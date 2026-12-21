<script setup lang="ts">
import {onMounted, onUnmounted, ref} from 'vue';
import {showcaseStep} from './showcase';
const steps = [
  {
    title: 'Prepare',
    text: 'A new feature turns v0.13.0 into v0.14.0. relwolf opens a release request and updates it as more commits arrive.',
  },
  {
    title: 'Review',
    text: 'Check the changelog and version changes together. Edit the release title and introduction in the request before merging.',
  },
  {
    title: 'Release',
    text: 'Merge when you’re ready. On the next run, relwolf tags the merge commit and publishes the release with its notes.',
  },
];
const current = ref(0);
const interactive = ref(false);
const track = ref<HTMLElement>();
const panel = ref<HTMLElement>();
let observer: ResizeObserver;

function updateStep() {
  const outer = track.value!.getBoundingClientRect();
  const inner = panel.value!.getBoundingClientRect();
  const travel = outer.height - inner.height;
  if (travel > 0) {
    current.value = showcaseStep(inner.top - outer.top, travel, steps.length);
  }
}

function selectStep(index: number) {
  const outer = track.value!.getBoundingClientRect();
  const travel = outer.height - panel.value!.getBoundingClientRect().height;
  if (travel <= 0) {
    current.value = index;
    return;
  }
  const top = parseFloat(getComputedStyle(panel.value!).top);
  window.scrollBy(0, outer.top - top + (travel * (index + 0.5)) / steps.length);
}

onMounted(() => {
  interactive.value = true;
  observer = new ResizeObserver(() => {
    panel.value!.style.setProperty(
      '--panel-height',
      panel.value!.offsetHeight + 'px',
    );
    updateStep();
  });
  observer.observe(panel.value!);
  observer.observe(track.value!);
  window.addEventListener('scroll', updateStep);
});
onUnmounted(() => {
  observer.disconnect();
  window.removeEventListener('scroll', updateStep);
});
</script>

<template>
  <div id="how-it-works" ref="track" class="showcase" :class="{interactive}">
    <section class="frame" ref="panel">
      <div class="eyebrow">How it works</div>
      <h2>We release relwolf with relwolf.</h2>
      <p>
        See how we shipped Changesets support in v0.14.0. Our
        <a
          href="https://github.com/lupiq/relwolf/blob/main/relwolf.yaml"
          target="_blank"
          rel="noopener noreferrer"
          >relwolf.yaml</a
        >
        shows which files we update with each release.
      </p>
      <div class="sequence">
        <div
          v-for="(step, i) in steps"
          :key="step.title"
          class="stage"
          :class="{selected: current === i}"
        >
          <button
            :aria-pressed="current === i"
            :aria-controls="'sample-' + i"
            @click="selectStep(i)"
          >
            <span class="number">0{{ i + 1 }}</span>
            <span
              ><strong>{{ step.title }}</strong
              >{{ step.text }}</span
            >
          </button>
          <h3>
            <span class="number">0{{ i + 1 }}</span
            >{{ step.title }}
          </h3>
          <p>{{ step.text }}</p>
          <div class="preview" :id="'sample-' + i">
            <div class="render">
              <template v-if="i === 0">
                <div class="bar">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <circle cx="6" cy="5" r="2.5" />
                    <circle cx="6" cy="19" r="2.5" />
                    <circle cx="18" cy="19" r="2.5" />
                    <path d="M6 8v8m12 0v-5a6 6 0 0 0-6-6m3-3-3 3 3 3" />
                  </svg>
                  Release request <span class="badge">Open</span>
                </div>
                <div class="sheet">
                  <b>Create release v0.14.0</b>
                  <div class="branch">
                    <code>relwolf/main</code> → <code>main</code>
                  </div>
                  <div class="version">
                    v0.13.0 <span>→</span> <strong>v0.14.0</strong>
                    <small>Minor</small>
                  </div>
                  <div class="feature">Add support for Changesets</div>
                </div>
                <div class="meta">
                  <img src="/logo.svg" width="24" height="24" alt="" /> relwolf
                  <span>4 files changed</span>
                </div>
              </template>
              <template v-else-if="i === 1">
                <div class="bar">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M5 2h10l5 5v15H5zM9 10h7m-3.5-3.5v7M9 17h7" />
                  </svg>
                  4 files changed <span class="added">+13</span>
                  <span class="removed">−3</span>
                </div>
                <div class="diff">
                  <div>⌄ &nbsp;package.json</div>
                  <code class="removed">− &nbsp;"version": "0.13.0",</code>
                  <code class="added">+ &nbsp;"version": "0.14.0",</code>
                  <div>⌄ &nbsp;CHANGELOG.md</div>
                  <code class="added"
                    >+ &nbsp;## 0.14.0<br />+ &nbsp;### Features<br />+
                    &nbsp;Add support for Changesets</code
                  >
                  <div>› &nbsp;action.yml</div>
                  <div>› &nbsp;src/app-version.ts</div>
                </div>
              </template>
              <template v-else>
                <div class="bar">
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M3 3h10l9 9-10 10-9-9z" />
                    <circle cx="8" cy="8" r="1.5" />
                  </svg>
                  Release <span class="badge">Published</span>
                </div>
                <div class="sheet">
                  <b class="published">v0.14.0</b>
                  <time datetime="2026-11-13">13 November 2026</time>
                  <div class="notes">
                    <strong>Features</strong>
                    <div class="feature">Add support for Changesets</div>
                  </div>
                </div>
                <div class="meta">
                  <img src="/logo.svg" width="24" height="24" alt="" /> relwolf
                  <span>Commit <code>596b087</code></span>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
      <div class="sources">
        <a href="/guide/how-it-works">How the CI job works →</a>
        <a
          href="https://github.com/lupiq/relwolf/pull/33"
          target="_blank"
          rel="noopener noreferrer"
          >Original request #33 ↗</a
        >
        <a
          href="https://github.com/lupiq/relwolf/releases/tag/v0.14.0"
          target="_blank"
          rel="noopener noreferrer"
          >Release v0.14.0 ↗</a
        >
      </div>
    </section>
  </div>
</template>
