import type {Tier,TierConfig} from './capabilities';
import type {ScrollHandle} from './scroll';
export interface Ctx {tier:Tier;cfg:TierConfig;stage:null;scroll:ScrollHandle;locale:'en'|'ar';dir:'ltr'|'rtl'}
export type Teardown=()=>void;
