import type {Tier,TierConfig} from './capabilities';
import type {ScrollHandle} from './scroll';
import type {GLStage} from './gl/stage';
export interface Ctx {tier:Tier;cfg:TierConfig;stage:GLStage|null;scroll:ScrollHandle;locale:'en'|'ar';dir:'ltr'|'rtl';ready:Promise<void>}
export type Teardown=()=>void;
