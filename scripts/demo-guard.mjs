// PUBLIC_CART_DEMO=1 makes every placeholder menu item orderable. It exists only for the cart e2e demo build.
// Honoured only from the command line, and then the build is redirected away from dist/, so it can never be deployed by accident.
export function resolveDemo({env,dotenv}){
 const fromCli=env.PUBLIC_CART_DEMO==='1';
 if(!fromCli&&dotenv.PUBLIC_CART_DEMO==='1')throw new Error('PUBLIC_CART_DEMO is a demo-only switch: set it on the command line for the cart e2e build, never in an .env file or the deploy environment.');
 return fromCli?{demo:true,outDir:'./dist-cart-demo'}:{demo:false,outDir:'./dist'};
}
