import { notFound, redirect } from "next/navigation";
const allowed=new Set(["electronics","phones","computers","home","fashion","beauty","sports","toys","books","software-tools"]);
export default async function MarketplaceCategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!allowed.has(slug))notFound();redirect(`/marketplace?category=${encodeURIComponent(slug)}`);}
