import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./e2e', workers:1, reporter:'list',
  use:{browserName:'chromium',headless:true,viewport:{width:390,height:844},launchOptions:{executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox']}}
});
