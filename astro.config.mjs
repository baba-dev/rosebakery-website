import {defineConfig} from 'astro/config';
export default defineConfig({site:'https://rosebakery.co',output:'static',integrations:[{name:'rose-dev-lab',hooks:{'astro:config:setup':({command,injectRoute})=>{if(command==='dev')injectRoute({pattern:'/__design-system/',entrypoint:'./src/dev/DesignLaboratory.astro'})}}}]});
