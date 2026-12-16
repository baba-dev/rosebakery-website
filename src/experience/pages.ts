export type PageId='home'|'visit';
export const pageModules:Record<PageId,readonly string[]>={home:['hero','chapters','collection','finale','fab'],visit:['visit','fab']};
export function pageOf(main:{dataset:{experiencePage?:string}}):PageId{
 const id=main.dataset.experiencePage;
 return id==='visit'?'visit':'home';
}
