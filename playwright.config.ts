import {existsSync} from 'node:fs';
import {defineConfig} from '@playwright/test';

const fest='/opt/pw-browsers/chromium';
export default defineConfig({
  testDir:'tests/e2e',outputDir:'test-results',fullyParallel:true,reporter:'list',
  use:{baseURL:'http://localhost:4173',launchOptions:existsSync(fest)?{executablePath:fest}:{}},
  webServer:{command:'npm run build && npm run preview -- --port 4173 --strictPort',url:'http://localhost:4173',reuseExistingServer:true,timeout:60_000},
});
