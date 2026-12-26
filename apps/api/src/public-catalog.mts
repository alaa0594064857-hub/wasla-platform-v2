import type { IncomingMessage, ServerResponse } from "node:http";
import { getDatabasePool } from "./database.js";

export const PUBLIC_PRODUCT_CATEGORIES = [
{slug:"electronics",ar:"الإلكترونيات",en:"Electronics",icon:"⚡"},{slug:"phones",ar:"الجوالات والهواتف",en:"Phones & mobiles",icon:"▣"},{slug:"computers",ar:"الحواسيب والملحقات",en:"Computers & accessories",icon:"⌘"},{slug:"home",ar:"المنزل والمطبخ",en:"Home & kitchen",icon:"⌂"},{slug:"fashion",ar:"الملابس والأزياء",en:"Fashion & clothing",icon:"✦"},{slug:"beauty",ar:"الجمال والعناية",en:"Beauty & care",icon:"✿"},{slug:"sports",ar:"الرياضة والأنشطة",en:"Sports & outdoors",icon:"◎"},{slug:"toys",ar:"الألعاب والأطفال",en:"Toys & kids",icon:"✧"},{slug:"books",ar:"الكتب والتعليم",en:"Books & learning",icon:"▤"},{slug:"software-tools",ar:"البرامج وأدوات الأعمال",en:"Software & business tools",icon:"◇"},{slug:"other",ar:"أقسام أخرى",en:"Other categories",icon:"▦"}
] as const;
const publicCategorySlugs = new Set(PUBLIC_PRODUCT_CATEGORIES.map(c=>c.slug));
/** Public marketplace: personal stores require an active owner with verified email; businesses require verified profiles. */
export async function handlePublicMarketplaceRequest(request: IncomingMessage,response: ServerResponse): Promise<void> {
 if(request.method!=="GET"){respond(response,405,{success:false,error:"Method not allowed"});return;}
 const url=new URL(request.url??"/api/public/catalog","http://localhost");
 const search=(url.searchParams.get("q")??"").trim().slice(0,100),category=(url.searchParams.get("category")??"").trim().toLowerCase(),sort=(url.searchParams.get("sort")??"newest").trim(),page=Number(url.searchParams.get("page")??"1");
 if(category&&!publicCategorySlugs.has(category as typeof PUBLIC_PRODUCT_CATEGORIES[number]["slug"])){respond(response,400,{success:false,error:"Invalid product category"});return;}
 const orders:Record<string,string>={newest:"p.created_at DESC,p.id DESC",price_asc:"p.price ASC,p.created_at DESC",price_desc:"p.price DESC,p.created_at DESC",name_asc:"p.title ASC,p.created_at DESC"};
 if(!Object.hasOwn(orders,sort)){respond(response,400,{success:false,error:"Invalid sort order"});return;}
 if(!Number.isSafeInteger(page)||page<1||page>10000){respond(response,400,{success:false,error:"Invalid page number"});return;}
 const size=24,offset=(page-1)*size;
 try{
  const filters=`FROM store_products p
   INNER JOIN stores s ON s.id=p.store_id AND s.status='active'
   INNER JOIN accounts a ON a.id=s.account_id
   LEFT JOIN business_profiles bp ON bp.account_id=a.id
   WHERE p.status='active' AND p.stock_quantity>0 AND (
    (a.account_type='individual' AND a.status IN ('pending_verification','active') AND EXISTS(
     SELECT 1 FROM account_members am
     INNER JOIN roles owner_role ON owner_role.id=am.role_id AND owner_role.scope_type=am.role_scope
     INNER JOIN users owner_user ON owner_user.id=am.user_id
     WHERE am.account_id=a.id AND am.status='active' AND owner_role.name='account_owner' AND owner_role.scope_type='account'
       AND owner_user.status='active' AND owner_user.email_verified=TRUE))
    OR (a.account_type<>'individual' AND a.status='active' AND bp.verification_status='verified'))
   AND ($1='' OR p.title ILIKE '%'||$1||'%' OR COALESCE(p.description,'') ILIKE '%'||$1||'%' OR s.name ILIKE '%'||$1||'%' OR a.display_name ILIKE '%'||$1||'%')
   AND ($2::text IS NULL OR p.category_slug=$2)`;
  const db=getDatabasePool(),count=await db.query(`SELECT COUNT(*)::int AS total ${filters}`,[search,category||null]);
  const result=await db.query(`SELECT p.id,p.title,p.description,p.price::text AS price,p.currency,p.image_url AS "imageUrl",p.category_slug AS "categorySlug",p.created_at AS "createdAt",s.name AS "storeName",s.slug AS "storeSlug",a.display_name AS "businessName" ${filters} ORDER BY ${orders[sort]} LIMIT $3 OFFSET $4`,[search,category||null,size,offset]);
  const total=Number(count.rows[0]?.total??0);
  respond(response,200,{success:true,products:result.rows,total,page,pageSize:size,totalPages:Math.ceil(total/size),categories:PUBLIC_PRODUCT_CATEGORIES});
 }catch(error){console.error("WASLA public marketplace catalog error:",error);respond(response,500,{success:false,error:"Could not load marketplace catalog"});}
}

function respond(response: ServerResponse, status: number, data: Record<string, unknown>): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(data));
}

/** Public, read-only catalog endpoints. Only active stores are exposed; individual stores require an active owner with verified email, while business stores require business verification. */
export async function handlePublicCatalogRequest(
  request: IncomingMessage,
  response: ServerResponse,
  storeSlug?: string,
  productId?: string,
): Promise<void> {
  if (request.method !== "GET") {
    respond(response, 405, { success: false, error: "Method not allowed" });
    return;
  }
  try {
    const db = getDatabasePool();
    if (productId) {
      if (!/^[0-9a-f-]{36}$/i.test(productId)) {
        respond(response, 404, { success: false, error: "Product not found" });
        return;
      }
      const result = await db.query(
        `SELECT p.id, p.title, p.description, p.price::text AS price,
                p.currency, p.image_url AS "imageUrl", p.video_url AS "videoUrl",
                p.seller_checkout_url AS "sellerCheckoutUrl",
                s.id AS "storeId", s.name AS "storeName", s.slug AS "storeSlug"
         FROM store_products p
         INNER JOIN stores s ON s.id = p.store_id AND s.status = 'active'
         INNER JOIN accounts a ON a.id = s.account_id
         LEFT JOIN business_profiles bp ON bp.account_id = a.id
         WHERE p.id = $1 AND p.status = 'active' AND p.stock_quantity > 0
           AND (
             (a.account_type = 'individual'
               AND a.status IN ('pending_verification', 'active')
               AND EXISTS (
                 SELECT 1 FROM account_members am
                 INNER JOIN roles owner_role ON owner_role.id = am.role_id AND owner_role.scope_type = am.role_scope
                 INNER JOIN users owner_user ON owner_user.id = am.user_id
                 WHERE am.account_id = a.id AND am.status = 'active'
                   AND owner_role.name = 'account_owner' AND owner_role.scope_type = 'account'
                   AND owner_user.status = 'active' AND owner_user.email_verified = TRUE
               ))
             OR (a.account_type <> 'individual' AND a.status = 'active'
               AND bp.verification_status = 'verified')
           )
         LIMIT 1`,
        [productId],
      );
      if (!result.rowCount) {
        respond(response, 404, { success: false, error: "Product not found" });
        return;
      }
      respond(response, 200, { success: true, product: result.rows[0] });
      return;
    }

    if (!storeSlug || storeSlug.length > 120) {
      respond(response, 404, { success: false, error: "Store not found" });
      return;
    }
    const store = await db.query(
      `SELECT s.id, s.name, s.slug, a.display_name AS "businessName",
              bp.description AS "businessDescription", bp.website, bp.logo_reference AS "logoReference"
       FROM stores s
       INNER JOIN accounts a ON a.id = s.account_id
       LEFT JOIN business_profiles bp ON bp.account_id = a.id
       WHERE s.slug = $1 AND s.status = 'active'
         AND (
           (a.account_type = 'individual'
             AND a.status IN ('pending_verification', 'active')
             AND EXISTS (
               SELECT 1 FROM account_members am
               INNER JOIN roles owner_role ON owner_role.id = am.role_id AND owner_role.scope_type = am.role_scope
               INNER JOIN users owner_user ON owner_user.id = am.user_id
               WHERE am.account_id = a.id AND am.status = 'active'
                 AND owner_role.name = 'account_owner' AND owner_role.scope_type = 'account'
                 AND owner_user.status = 'active' AND owner_user.email_verified = TRUE
             ))
           OR (a.account_type <> 'individual' AND a.status = 'active'
             AND bp.verification_status = 'verified')
         )
       LIMIT 1`,
      [storeSlug],
    );
    if (!store.rowCount) {
      respond(response, 404, { success: false, error: "Store not found" });
      return;
    }
    const products = await db.query(
      `SELECT id, title, description, price::text AS price, currency,
              image_url AS "imageUrl", created_at AS "createdAt"
       FROM store_products
       WHERE store_id = $1 AND status = 'active' AND stock_quantity > 0
       ORDER BY created_at DESC LIMIT 100`,
      [store.rows[0].id],
    );
    respond(response, 200, { success: true, store: store.rows[0], products: products.rows });
  } catch (error) {
    console.error("WASLA public catalog API error:", error);
    respond(response, 500, { success: false, error: "Could not load public catalog" });
  }
}

/** Public directory of active, verified member stores. Search is bounded and exposes no internal supplier data. */
export async function handlePublicStoresDirectoryRequest(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (request.method !== "GET") {
    respond(response, 405, { success: false, error: "Method not allowed" });
    return;
  }
  const url = new URL(request.url ?? "/api/public/stores", "http://localhost");
  const search = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const country = (url.searchParams.get("country") ?? "").trim().toUpperCase();
  if (country && !/^[A-Z]{2}$/.test(country)) {
    respond(response, 400, { success: false, error: "Invalid country code" });
    return;
  }
  try {
    const result = await getDatabasePool().query(
      `SELECT s.id, s.name, s.slug, a.display_name AS "businessName",
              a.country_code AS "countryCode",
              bp.description AS "businessDescription", bp.website,
              bp.logo_reference AS "logoReference",
              COUNT(p.id)::int AS "activeProductCount"
       FROM stores s
       INNER JOIN accounts a ON a.id = s.account_id
       LEFT JOIN business_profiles bp ON bp.account_id = a.id
       LEFT JOIN store_products p ON p.store_id = s.id AND p.status = 'active' AND p.stock_quantity > 0
       WHERE s.status = 'active'
         AND (
           (a.account_type = 'individual'
             AND a.status IN ('pending_verification', 'active')
             AND EXISTS (
               SELECT 1 FROM account_members am
               INNER JOIN roles owner_role ON owner_role.id = am.role_id AND owner_role.scope_type = am.role_scope
               INNER JOIN users owner_user ON owner_user.id = am.user_id
               WHERE am.account_id = a.id AND am.status = 'active'
                 AND owner_role.name = 'account_owner' AND owner_role.scope_type = 'account'
                 AND owner_user.status = 'active' AND owner_user.email_verified = TRUE
             ))
           OR (a.account_type <> 'individual' AND a.status = 'active'
             AND bp.verification_status = 'verified')
         )
         AND ($1 = '' OR s.name ILIKE '%' || $1 || '%' OR a.display_name ILIKE '%' || $1 || '%')
         AND ($2 = '' OR a.country_code = $2)
       GROUP BY s.id, a.id, bp.description, bp.website, bp.logo_reference
       ORDER BY COUNT(p.id) DESC, s.created_at DESC
       LIMIT 50`,
      [search, country],
    );
    respond(response, 200, { success: true, stores: result.rows });
  } catch (error) {
    console.error("WASLA public stores directory error:", error);
    respond(response, 500, { success: false, error: "Could not load public stores" });
  }
}
