/** يعمل مرة واحدة عند إقلاع الخادم: ترحيل قاعدة البيانات وإنشاء المنتج الأول إن لزم */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureMigrated } = await import("./lib/db");
    await ensureMigrated();
    const { ensureSeedProduct } = await import("./lib/products");
    await ensureSeedProduct();
  }
}
