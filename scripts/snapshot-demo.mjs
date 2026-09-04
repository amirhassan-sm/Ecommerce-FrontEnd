/**
 * Capture live catalogue data from the ASP.NET API into demo fixtures.
 *
 *   1. Start the backend (http://127.0.0.1:5250)
 *   2. npm run demo:snapshot
 *   3. Commit snapshot.json + public/demo and push
 */
import { mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiBase = (process.env.API_BASE_URL ?? "http://127.0.0.1:5250").replace(/\/$/, "");
const outJson = path.join(root, "src/lib/demo/snapshot.json");
const outImages = path.join(root, "public/demo");

function pick(obj, ...keys) {
  if (!obj || typeof obj !== "object") return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) return obj[key];
  }
  return undefined;
}

function unwrapItem(payload) {
  return pick(payload, "Item", "item") ?? payload;
}

function unwrapList(payload) {
  const item = unwrapItem(payload);
  return Array.isArray(item) ? item : [];
}

function unwrapPage(payload) {
  return pick(payload, "ListItems", "listItems") ?? [];
}

async function api(pathname) {
  const url = `${apiBase}${pathname}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText} — ${url}`);
  }
  return res.json();
}

async function waitForApi(timeoutMs = 15000) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeoutMs) {
    try {
      await api("/api/admin/CategoryAdminManagement/GetLevel1Category");
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }
  throw new Error(
    `API روی ${apiBase} در دسترس نیست. بک‌اند را روشن کنید و دوباره اجرا کنید.\n${lastError?.message ?? ""}`,
  );
}

function extFromUrl(url, contentType) {
  const fromPath = path.extname(new URL(url, "http://local").pathname).toLowerCase();
  if (fromPath && fromPath.length <= 5) return fromPath;
  if (contentType?.includes("png")) return ".png";
  if (contentType?.includes("webp")) return ".webp";
  if (contentType?.includes("gif")) return ".gif";
  if (contentType?.includes("mp4")) return ".mp4";
  if (contentType?.includes("webm")) return ".webm";
  return ".jpg";
}

function resolveMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${apiBase}${url.startsWith("/") ? url : `/${url}`}`;
}

async function downloadMedia(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status} ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  await writeFile(dest, buffer);
  return { size: buffer.length, type: res.headers.get("content-type") };
}

function normalizeCategory(row) {
  const id = Number(pick(row, "CategoryId", "categoryId", "CategoryID"));
  return {
    CategoryId: id,
    CategoryName: String(pick(row, "CategoryName", "categoryName") ?? ""),
    CategoryDescription: String(pick(row, "CategoryDescription", "categoryDescription") ?? ""),
    ParentId: pick(row, "ParentId", "parentId") ?? null,
    LineAge: pick(row, "LineAge", "lineAge") ?? null,
    Depth: pick(row, "Depth", "depth") ?? null,
    Slug: String(pick(row, "Slug", "slug") ?? ""),
  };
}

function normalizeProduct(row) {
  return {
    ProductId: Number(pick(row, "ProductId", "productId")),
    CategoryId: Number(pick(row, "CategoryId", "categoryId")),
    ProductName: String(pick(row, "ProductName", "productName") ?? ""),
    ProductDescription: String(pick(row, "ProductDescription", "productDescription") ?? ""),
    BasePrice: Number(pick(row, "BasePrice", "basePrice") ?? 0),
    Introduction: String(pick(row, "Introduction", "introduction") ?? ""),
    ExtraData: pick(row, "ExtraData", "extraData") ?? "",
    BodyExtraData: pick(row, "BodyExtraData", "bodyExtraData") ?? "",
    Slug: pick(row, "Slug", "slug") ?? "",
    PageTitle: pick(row, "PageTitle", "pageTitle") ?? "",
    MetaTag: pick(row, "MetaTag", "metaTag") ?? "",
    MetaDescription: pick(row, "MetaDescription", "metaDescription") ?? "",
    AvailableProductCount: Number(pick(row, "AvailableProductCount", "availableProductCount") ?? 0),
  };
}

function normalizeFeature(row) {
  return {
    FeatureId: Number(pick(row, "FeatureId", "featureId")),
    FeatureName: String(pick(row, "FeatureName", "featureName") ?? ""),
    FeatureDescription: String(
      pick(row, "FeatureDescription", "featureDescription", "Description", "description") ?? "",
    ),
  };
}

function normalizeProductFeature(row, fallbackName = "") {
  return {
    ProductFeatureId: Number(pick(row, "ProductFeatureId", "productFeatureId") ?? 0),
    FeatureId: Number(pick(row, "FeatureId", "featureId")),
    ProductId: Number(pick(row, "ProductId", "productId")),
    FeatureName: String(pick(row, "FeatureName", "featureName") ?? fallbackName),
    Value: pick(row, "Value", "value") ?? "",
  };
}

function normalizeMedia(row) {
  return {
    ProductMediaId: Number(pick(row, "ProductMediaId", "productMediaId")),
    ProductId: Number(pick(row, "ProductId", "productId")),
    DisplayOrder: Number(pick(row, "DisplayOrder", "displayOrder") ?? 1),
    MediaTypeId: Number(pick(row, "MediaTypeId", "mediaTypeId") ?? 1),
    Url: String(pick(row, "Url", "url") ?? ""),
    fileSize: Number(pick(row, "fileSize", "FileSize") ?? 0),
    UploadingUserName: pick(row, "UploadingUserName", "uploadingUserName") ?? "admin",
    IsConfirmed: Boolean(pick(row, "IsConfirmed", "isConfirmed") ?? true),
    ConfirmByUserName: pick(row, "ConfirmByUserName", "confirmByUserName") ?? "admin",
    FileName: pick(row, "FileName", "fileName") ?? null,
  };
}

async function collectCategories() {
  const categories = [];
  const categoryFeatures = [];
  const seen = new Set();
  const queue = unwrapList(await api("/api/admin/CategoryAdminManagement/GetLevel1Category"))
    .map((row) => Number(pick(row, "CategoryId", "categoryId")))
    .filter((id) => Number.isFinite(id) && id > 0);

  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);

    const detail = unwrapList(await api(`/api/admin/CategoryAdminManagement/GetCategory/${id}`))[0];
    if (detail) categories.push(normalizeCategory(detail));

    const assigned = unwrapList(await api(`/api/admin/CategoryAdminManagement/GetFeatures/${id}`));
    for (const row of assigned) {
      categoryFeatures.push({
        CategoryFeatureId: Number(pick(row, "CategoryFeatureId", "categoryFeatureId") ?? 0),
        CategoryId: Number(pick(row, "CategoryId", "categoryId") ?? id),
        FeatureId: Number(pick(row, "FeatureId", "featureId")),
      });
    }

    const children = unwrapPage(
      await api(
        `/api/admin/CategoryAdminManagement/SearchCategory?ParentID=${id}&PageIndex=0&pageSize=200`,
      ),
    );
    for (const child of children) {
      const childId = Number(pick(child, "CategoryID", "categoryID", "CategoryId"));
      if (childId) queue.push(childId);
    }
  }

  return { categories, categoryFeatures };
}

async function collectFeatures() {
  const page = await api("/api/Feature/Search?PageIndex=0&pageSize=200");
  const rows = unwrapPage(page);
  const features = [];
  for (const row of rows) {
    const id = Number(pick(row, "FeatureId", "featureId"));
    try {
      const detail = unwrapItem(await api(`/api/Feature/${id}`));
      features.push(normalizeFeature(detail ?? row));
    } catch {
      features.push(normalizeFeature(row));
    }
  }
  return features;
}

async function collectProducts(featureNames) {
  const products = [];
  const productFeatures = [];
  const media = [];
  let pageIndex = 0;
  const pageSize = 50;

  while (true) {
    const page = await api(`/api/Product/SearchProduct?PageIndex=${pageIndex}&pageSize=${pageSize}`);
    const rows = unwrapPage(page);
    if (!rows.length) break;

    for (const row of rows) {
      const id = Number(pick(row, "ProducId", "producId", "ProductId", "productId"));
      if (!id) continue;
      try {
        const detail = unwrapItem(await api(`/api/Product/${id}`));
        products.push(normalizeProduct(detail));
      } catch {
        continue;
      }

      try {
        const assigned = unwrapList(await api(`/api/Product/GetProductFeatures?id=${id}`));
        for (const item of assigned) {
          const featureId = Number(pick(item, "FeatureId", "featureId"));
          productFeatures.push(
            normalizeProductFeature(item, featureNames.get(featureId) ?? ""),
          );
        }
      } catch {
        // ignore
      }

      for (const endpoint of [
        `/api/ProductMedia/GetImagesByProductId/${id}`,
        `/api/ProductMedia/GetVideosByProductId/${id}`,
      ]) {
        try {
          const items = unwrapList(await api(endpoint));
          for (const item of items) media.push(normalizeMedia(item));
        } catch {
          // ignore
        }
      }
    }

    const sm = pick(page, "sm") ?? {};
    const pageCount = Number(pick(sm, "PageCount", "pageCount") ?? 1);
    pageIndex += 1;
    if (pageIndex >= pageCount || rows.length < pageSize) break;
  }

  return { products, productFeatures, media };
}

async function localizeMedia(media) {
  await rm(outImages, { recursive: true, force: true });
  await mkdir(outImages, { recursive: true });

  const localized = [];
  for (const item of media) {
    const remote = resolveMediaUrl(item.Url);
    if (!remote) continue;
    try {
      const tmpName = `tmp-${item.ProductMediaId}`;
      const tmpPath = path.join(outImages, tmpName);
      const { size, type } = await downloadMedia(remote, tmpPath);
      const ext = extFromUrl(item.Url, type);
      const fileName = `${item.ProductId}-${item.ProductMediaId}${ext}`;
      const finalPath = path.join(outImages, fileName);
      const { rename } = await import("node:fs/promises");
      await rename(tmpPath, finalPath);
      localized.push({
        ...item,
        Url: `/demo/${fileName}`,
        fileSize: size || item.fileSize,
        FileName: item.FileName || fileName,
      });
    } catch (error) {
      console.warn(`  تصویر محصول ${item.ProductId} دانلود نشد: ${error.message}`);
    }
  }
  return localized;
}

function nextAfter(values, fallback) {
  const max = values.filter((value) => Number.isFinite(value)).reduce((a, b) => Math.max(a, b), 0);
  return Math.max(max + 1, fallback);
}

async function main() {
  console.log(`خواندن کاتالوگ از ${apiBase} ...`);
  await waitForApi();

  const { categories, categoryFeatures } = await collectCategories();
  const features = await collectFeatures();
  const featureNames = new Map(features.map((item) => [item.FeatureId, item.FeatureName]));
  const { products, productFeatures, media } = await collectProducts(featureNames);
  const localMedia = await localizeMedia(media);

  const snapshot = {
    capturedAt: new Date().toISOString(),
    categories,
    products,
    features,
    categoryFeatures: categoryFeatures.map((item, index) => ({
      ...item,
      CategoryFeatureId: item.CategoryFeatureId || index + 1,
    })),
    productFeatures: productFeatures.map((item, index) => ({
      ...item,
      ProductFeatureId: item.ProductFeatureId || index + 1,
    })),
    media: localMedia,
    nextIds: {
      category: nextAfter(categories.map((item) => item.CategoryId), 500),
      product: nextAfter(products.map((item) => item.ProductId), 20),
      feature: nextAfter(features.map((item) => item.FeatureId), 10),
      categoryFeature: nextAfter(
        categoryFeatures.map((item) => item.CategoryFeatureId),
        10,
      ),
      productFeature: nextAfter(
        productFeatures.map((item) => item.ProductFeatureId),
        20,
      ),
      media: nextAfter(localMedia.map((item) => item.ProductMediaId), 20),
      user: 10,
      role: 10,
      order: 1002,
    },
  };

  await writeFile(outJson, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  console.log(
    `ذخیره شد: ${products.length} محصول، ${features.length} فیچر، ${categories.length} دسته، ${localMedia.length} رسانه.`,
  );
  console.log("حالا فرانت را پوش کنید تا Vercel همان داده را نشان دهد.");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
