import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'**/*.spec.js',timeout:35_000,expect:{timeout:7000},fullyParallel:true,
  workers:process.env.CI?3:4,snapshotPathTemplate:'{testDir}/../docs/reference/{arg}{ext}',reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL:'http://127.0.0.1:4760/mha-start/',viewport:{width:1280,height:800},trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects:[
    {name:'webkit',use:{...devices['Desktop Safari'],viewport:{width:1280,height:800}}},
    {name:'chromium',use:{...devices['Desktop Chrome'],viewport:{width:1280,height:800}}},
    {name:'firefox',use:{...devices['Desktop Firefox'],viewport:{width:1280,height:800}}},
  ],
  webServer:{command:'npm run dev',url:'http://127.0.0.1:4760/mha-start/',reuseExistingServer:!process.env.CI,timeout:30_000},
});
