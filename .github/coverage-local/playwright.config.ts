import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir:".", testMatch:"localhost.spec.ts", workers:1, outputDir:process.env.KATA_COVERAGE_DIR + "/playwright-results",
  use:{baseURL:"http://127.0.0.1:43871",launchOptions:{executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]}},
  webServer:{cwd:process.cwd(),command:"./node_modules/.bin/vite --config .github/coverage-local/vite.config.mjs --host 127.0.0.1 --strictPort --port 43871",url:"http://127.0.0.1:43871/src/index.dev.html",reuseExistingServer:false}
});
