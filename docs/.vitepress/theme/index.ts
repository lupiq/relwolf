import '@fontsource-variable/hanken-grotesk';
import '@fontsource/questrial/latin-400.css';
import DefaultTheme from 'vitepress/theme-without-fonts';
import {h} from 'vue';
import './custom.css';
import SiteFooter from './SiteFooter.vue';

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {'layout-bottom': () => h(SiteFooter)}),
};
