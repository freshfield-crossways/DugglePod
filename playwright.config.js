import {defineConfig} from '@playwright/test';
const proxyAddress=process.env.APP_URL && (process.env.HTTPS_PROXY || process.env.HTTP_PROXY);
const proxyURL=proxyAddress?new URL(proxyAddress):null;
const proxy=proxyURL?{server:`${proxyURL.protocol}//${proxyURL.host}`,...(proxyURL.username?{username:decodeURIComponent(proxyURL.username),password:decodeURIComponent(proxyURL.password)}:{})}:undefined;
export default defineConfig({
 testDir:'tests/browser',workers:1,fullyParallel:false,timeout:60000,
 use:{proxy,baseURL:process.env.APP_URL || 'http://localhost:8787',viewport:{width:390,height:844},
 launchOptions:{proxy,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}},
 webServer:process.env.APP_URL?undefined:{command:'node scripts/test-server.mjs',url:'http://localhost:8787/api/health',timeout:120000,reuseExistingServer:false},
 reporter:'list'
});
