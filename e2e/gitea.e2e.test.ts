import {GiteaSandbox} from './gitea-sandbox.js';
import {defineReleaseScenarios} from './scenarios.js';

const sandbox = GiteaSandbox.fromEnv(process.env);

defineReleaseScenarios(
  sandbox.flavor === 'forgejo' ? 'Forgejo' : 'Gitea',
  sandbox,
);
