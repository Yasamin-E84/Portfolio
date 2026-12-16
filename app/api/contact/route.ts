import {wakeOwner} from "@/lib/owner-push";
import { handleContact } from "@/lib/contact";
import { getDatabaseServices, getTrustedOrigin } from "@/lib/db";

export const runtime = "nodejs";
const publicOrigin = (origin:string|null):origin is string => origin==="https://yasamin-e84.github.io" || origin==="https://yasamin-soraghi.pages.dev";
export async function OPTIONS(request: Request) {
  const origin=request.headers.get("origin");
  return new Response(null,{status:204,headers:publicOrigin(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST","Access-Control-Allow-Headers":"Content-Type, Accept-Language","Vary":"Origin"}:{}});
}
export async function POST(request: Request) {
  const origin=request.headers.get("origin");
  const ownOrigin=new URL(request.url).origin;
  const trusted=publicOrigin(origin)||origin===ownOrigin?origin:await getTrustedOrigin();
  const response=await handleContact(request, getDatabaseServices, trusted||undefined);
  if(publicOrigin(origin)){response.headers.set("Access-Control-Allow-Origin",origin);response.headers.set("Vary","Origin");}
  if(response.ok) await wakeOwner();
  return response;
}
