import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir: './tests',testMatch:'**/*.spec.ts',workers:1,timeout:20000,
  reporter:'list',retries:0,forbidOnly:true,
  use:{
    browserName:'chromium',headless:true,acceptDownloads:true,
    viewport:{width:1440,height:1024},contextOptions:{reducedMotion:'reduce'},
    launchOptions:{executablePath:process.env.CRISISROUTE_CHROMIUM || undefined},
    screenshot:'only-on-failure'
  }
})
