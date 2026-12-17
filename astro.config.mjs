import {defineConfig} from 'astro/config';
import {loadEnv} from 'vite';
import {resolveDemo} from './scripts/demo-guard.mjs';
const {outDir}=resolveDemo({env:process.env,dotenv:loadEnv('production',process.cwd(),'PUBLIC_')});
export default defineConfig({site:'https://rosebakery.co',output:'static',outDir,integrations:[{name:'rose-dev-lab',hooks:{'astro:config:setup':({command,injectRoute})=>{if(command==='dev'){injectRoute({pattern:'/__design-system/',entrypoint:'./src/dev/DesignLaboratory.astro'});injectRoute({pattern:'/__media-review/',entrypoint:'./src/dev/MediaReview.astro'})}}}}]});
