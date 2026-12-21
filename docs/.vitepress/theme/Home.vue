<script setup lang="ts">
import {onMounted, onUnmounted, ref} from 'vue';
import Showcase from './Showcase.vue';
import '@fontsource/just-another-hand/latin-400.css';
import './home.css';

const film = ref<HTMLVideoElement>();
const playing = ref(false);
let motion: MediaQueryList;
function stop() {
  playing.value = false;
  film.value?.pause();
}
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)');
  const network = (
    navigator as Navigator & {
      connection?: {saveData?: boolean; effectiveType?: string};
    }
  ).connection;
  if (
    motion.matches ||
    network?.saveData ||
    network?.effectiveType?.includes('2g') ||
    !film.value
  )
    return;
  motion.addEventListener('change', stop);
  film.value.src = '/img/reveal.mp4';
  film.value.play().catch(stop);
});
onUnmounted(() => motion.removeEventListener('change', stop));
</script>

<template>
  <main class="rw">
    <header class="opening">
      <div class="frame">
        <div class="hero">
          <div class="intro" id="who-is-it-for">
            <div class="eyebrow">Open source / Release automation</div>
            <h1>Automate releases.<br /><em>Keep control.</em></h1>
            <p>
              relwolf automates releases on GitHub, GitLab, Gitea and Forgejo.
              Review the version bump and changelog before you merge.
            </p>
            <div class="actions">
              <a class="pill" href="/guide/getting-started"
                >Get started <span>→</span></a
              >
              <a
                class="play"
                href="https://lupiq.io/#demo"
                target="_blank"
                rel="noopener noreferrer"
                >Try the playground <span>↗</span></a
              >
            </div>
          </div>
          <div class="sculpture" aria-hidden="true">
            <img
              src="/img/wolf.webp"
              alt=""
              fetchpriority="high"
              width="1440"
              height="1080"
            />
            <video
              ref="film"
              :class="{playing}"
              muted
              playsinline
              preload="none"
              @playing="playing = true"
              @ended="stop"
              @error="stop"
            ></video>
          </div>
        </div>
        <nav
          class="platforms"
          id="quick-start"
          aria-label="Set up relwolf on your platform"
        >
          <span>Setup guides</span>
          <a href="/guide/github"><img src="/img/github.svg" alt="" />GitHub</a>
          <a href="/guide/gitlab"><img src="/img/gitlab.svg" alt="" />GitLab</a>
          <a href="/guide/gitea"><img src="/img/gitea.svg" alt="" />Gitea</a>
          <a href="/guide/gitea"
            ><img src="/img/forgejo.svg" alt="" />Forgejo</a
          >
        </nav>
      </div>
    </header>
    <Showcase />
    <section class="choices" id="configure-what-you-need">
      <div class="frame">
        <div class="eyebrow">Configuration</div>
        <h2>Your release process. Your rules.</h2>
        <div class="columns">
          <article>
            <h3>Choose what ships</h3>
            <p>
              Use <a href="/guide/version-rules">Conventional Commits</a> to
              calculate the next version, or let contributors describe changes
              in <a href="/configuration/changesets">Changesets</a>. In a
              monorepo, release packages independently or keep them on a shared
              version.
            </p>
            <a href="/configuration/monorepos">Plan monorepo releases →</a>
          </article>
          <article>
            <h3>Keep files in sync</h3>
            <p>
              Update manifests, lockfiles and version references in the same
              commit. Shape the
              <a href="/configuration/changelog">changelog with git-cliff</a>
              and add optional
              <a href="/configuration/ai-release-notes">AI release notes</a> for
              different audiences.
            </p>
            <a href="/configuration/updaters">Explore version updaters →</a>
          </article>
          <article id="good-to-know">
            <h3>Run one CI job</h3>
            <p>
              Run the GitHub Action or Docker image on pushes to your release
              branch. The request stores the release state, so you can review
              changes in your existing tools without hosting a separate service.
            </p>
            <a href="/reference/github-vs-gitlab"
              >Check platform requirements →</a
            >
          </article>
        </div>
        <article id="relwolf-and-release-please" class="comparison">
          <h3>An alternative to release-please</h3>
          <div>
            <p>
              If your team uses GitLab, you can review releases in a merge
              request. On GitHub, Gitea and Forgejo, you use a pull request.
              Compare how the two tools handle monorepos, changelog templates
              and version updates.
            </p>
            <a href="/guide/comparison">Compare relwolf and release-please →</a>
          </div>
        </article>
      </div>
    </section>
    <section class="closing" id="ready-for-your-first-release">
      <div class="frame">
        <div>
          <div class="eyebrow">Get started</div>
          <h2>Ready for your first release?</h2>
          <p>
            Choose a platform and add the CI job, or let your coding agent
            inspect the repository and propose a configuration for review.
          </p>
        </div>
        <div class="actions">
          <a class="pill" href="/guide/getting-started"
            >Read the setup guide <span>→</span></a
          >
          <a href="/guide/ai-setup">Set up with AI →</a>
        </div>
      </div>
    </section>
  </main>
</template>
