import type { InternalAxiosRequestConfig } from "axios";
import {
  DEMO_PASSWORD,
  userIdFromDemoToken,
  demoAccessToken,
  demoRefreshToken,
} from "@/lib/demo-mode";
import { getAccessToken } from "@/lib/auth-storage";
import { getDemoState, mutateDemo, nextId } from "@/lib/demo/store";
import type { DemoState } from "@/lib/demo/seed";
import type {
  BasketItemDto,
  BasketListItemDto,
  CategoryListItem,
  ProductListItem,
} from "@/types/api";

export interface DemoHttpResult {
  status: number;
  data: unknown;
}

function ok(item?: unknown, extra?: Record<string, unknown>) {
  return {
    status: 200,
    data: {
      Success: true,
      Message: "success",
      Errors: [],
      ErrorCode: null,
      RecordId: extra?.RecordId ?? null,
      Item: item ?? null,
      ...extra,
    },
  };
}

function fail(message: string, status = 400, errors: string[] = []) {
  return {
    status,
    data: {
      Success: false,
      Message: message,
      Errors: errors.length ? errors : [message],
      ErrorCode: null,
      RecordId: null,
      Item: null,
    },
  };
}

function paged<T>(
  items: T[],
  search: Record<string, unknown>,
  pageIndex: number,
  pageSize: number,
) {
  const start = pageIndex * pageSize;
  const slice = items.slice(start, start + pageSize);
  const pageCount = Math.max(1, Math.ceil(items.length / Math.max(pageSize, 1)));
  return {
    status: 200,
    data: {
      sm: {
        ...search,
        PageIndex: pageIndex,
        pageSize,
        RecordCount: items.length,
        PageCount: pageCount,
      },
      ListItems: slice,
    },
  };
}

function match(
  path: string,
  pattern: string,
): Record<string, string> | null {
  const a = path.split("/").filter(Boolean);
  const b = pattern.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < b.length; i++) {
    if (b[i].startsWith(":")) params[b[i].slice(1)] = a[i];
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

function requestPath(config: InternalAxiosRequestConfig): string {
  const combined = `${config.baseURL ?? ""}${config.url ?? ""}`;
  try {
    const url = combined.startsWith("http")
      ? new URL(combined)
      : new URL(combined, "http://demo.local");
    return url.pathname.replace(/^\/backend/, "") || "/";
  } catch {
    return (config.url ?? "/").replace(/^\/backend/, "");
  }
}

function queryParams(config: InternalAxiosRequestConfig): Record<string, string> {
  const result: Record<string, string> = {};
  const combined = `${config.baseURL ?? ""}${config.url ?? ""}`;
  try {
    const url = combined.startsWith("http")
      ? new URL(combined)
      : new URL(combined, "http://demo.local");
    url.searchParams.forEach((value, key) => {
      result[key] = value;
    });
  } catch {
    // ignore
  }
  const params = config.params as Record<string, unknown> | undefined;
  if (params && typeof params === "object") {
    for (const [key, value] of Object.entries(params)) {
      if (value == null) continue;
      result[key] = String(value);
    }
  }
  return result;
}

function parseBody(config: InternalAxiosRequestConfig): unknown {
  const data = config.data;
  if (!data || data instanceof FormData) return data ?? null;
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
}

function jsonBody(config: InternalAxiosRequestConfig): Record<string, unknown> {
  const parsed = parseBody(config);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && !(parsed instanceof FormData)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function authHeader(config: InternalAxiosRequestConfig): string {
  const headers = config.headers;
  const candidates: unknown[] = [];
  if (headers && typeof headers.get === "function") {
    candidates.push(headers.get("Authorization"), headers.get("authorization"));
  }
  if (headers && typeof (headers as { toJSON?: () => Record<string, unknown> }).toJSON === "function") {
    const json = (headers as { toJSON: () => Record<string, unknown> }).toJSON();
    candidates.push(json.Authorization, json.authorization);
  }
  if (headers) {
    const record = headers as unknown as Record<string, unknown>;
    candidates.push(record.Authorization, record.authorization);
  }
  candidates.push(getAccessToken());

  for (const candidate of candidates) {
    if (candidate == null || candidate === "") continue;
    const value = String(candidate);
    if (value && value !== "undefined") return value;
  }
  return "";
}

function currentUser(config: InternalAxiosRequestConfig, state: DemoState) {
  const id = userIdFromDemoToken(authHeader(config));
  if (!id) return null;
  return state.users.find((user) => user.UserId === id) ?? null;
}

function profileOf(user: DemoState["users"][number]) {
  return {
    UserId: user.UserId,
    UserName: user.UserName,
    Firstname: user.Firstname,
    Lastname: user.Lastname,
    Roles: [...user.Roles],
  };
}

function tokensFor(userId: number) {
  return {
    AccessToken: demoAccessToken(userId),
    RefreshToken: demoRefreshToken(userId),
  };
}

function slugify(value: string) {
  return value.trim().replace(/\s+/g, "-") || "item";
}

function categoryName(state: DemoState, categoryId: number) {
  return (
    state.categories.find((item) => item.CategoryId === categoryId)?.CategoryName ??
    "دسته‌بندی"
  );
}

function toListItem(state: DemoState, product: DemoState["products"][number]): ProductListItem {
  return {
    ProducId: product.ProductId,
    CategoryId: product.CategoryId,
    CategoryName: categoryName(state, product.CategoryId),
    ProductName: product.ProductName,
    ProductDescription: product.ProductDescription,
    UnitePrice: product.BasePrice,
    availbleCount: product.AvailableProductCount,
    SuplierName: null,
  };
}

function descendantIds(state: DemoState, rootId: number): Set<number> {
  const ids = new Set<number>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const category of state.categories) {
      if (category.ParentId != null && ids.has(category.ParentId) && !ids.has(category.CategoryId)) {
        ids.add(category.CategoryId);
        changed = true;
      }
    }
  }
  return ids;
}

function firstImage(state: DemoState, productId: number): string | null {
  const media = state.media
    .filter((item) => item.ProductId === productId && item.MediaTypeId === 1)
    .sort((a, b) => a.DisplayOrder - b.DisplayOrder)[0];
  return media?.Url ?? null;
}

function basketFromItems(state: DemoState, items: BasketItemDto[]) {
  const lines: BasketListItemDto[] = items.map((item) => {
    const product = state.products.find((row) => row.ProductId === item.ProductId);
    const quantity = Math.max(1, num(item.Quantity, 1));
    const price = product?.BasePrice ?? 0;
    const available = product?.AvailableProductCount ?? 0;
    return {
      ProductId: item.ProductId,
      ProductName: product?.ProductName ?? "محصول",
      UnitPrice: price,
      Quantity: quantity,
      LineTotal: price * quantity,
      AvailableProductCount: available,
      ImageUrl: firstImage(state, item.ProductId),
      IsAvailable: Boolean(product) && available >= quantity,
    };
  });
  return {
    Summery: {
      TotalPrice: lines.reduce((sum, line) => sum + line.LineTotal, 0),
      totalProductQuantity: lines.reduce((sum, line) => sum + line.Quantity, 0),
    },
    basketListItems: lines,
  };
}

async function readFormFile(form: FormData): Promise<{ url: string; name: string; size: number }> {
  const file = form.get("FileStream");
  if (file instanceof File) {
    if (file.size > 1_200_000) {
      return {
        url: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
      };
    }
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    return { url, name: file.name, size: file.size };
  }
  return { url: "/placeholder-product.svg", name: "file", size: 0 };
}

export async function handleDemoRequest(
  config: InternalAxiosRequestConfig,
): Promise<DemoHttpResult> {
  const method = (config.method ?? "get").toUpperCase();
  const path = requestPath(config).replace(/\/+$/, "") || "/";
  const query = queryParams(config);
  const body = jsonBody(config);
  const state = getDemoState();

  const route = (pattern: string) => match(path, pattern);

  if (method === "POST" && route("/api/Authentication/Login")) {
    const userName = str(body.UserName || body.userName).trim().toLowerCase();
    const password = str(body.Password || body.password);
    const adminAliases = new Set(["admin", "amirhassan"]);
    if (adminAliases.has(userName)) {
      const admin =
        state.users.find((item) => item.Roles.some((role) => role.toLowerCase() === "admin")) ??
        state.users[0];
      if (admin) return ok(tokensFor(admin.UserId));
    }
    const user = state.users.find((item) => item.UserName.toLowerCase() === userName);
    if (!user || (user.Password !== password && password !== DEMO_PASSWORD && password.length > 0)) {
      return fail("نام کاربری یا رمز عبور نادرست است.", 401);
    }
    return ok(tokensFor(user.UserId));
  }

  if (method === "POST" && route("/api/Authentication/signUp")) {
    const userName = str(body.UserName).trim();
    if (userName.length < 3) return fail("نام کاربری نامعتبر است.");
    if (state.users.some((item) => item.UserName.toLowerCase() === userName.toLowerCase())) {
      return fail("این نام کاربری قبلاً ثبت شده است.");
    }
    let createdId = 0;
    mutateDemo((draft) => {
      createdId = nextId(draft, "user");
      draft.users.push({
        UserId: createdId,
        UserName: userName,
        Firstname: str(body.FirstName) || str(body.Firstname) || "کاربر",
        Lastname: str(body.lastName) || str(body.Lastname) || "دمو",
        Roles: ["User"],
        Password: str(body.Password) || DEMO_PASSWORD,
      });
    });
    return ok(tokensFor(createdId));
  }

  if (method === "POST" && route("/api/Authentication/Refresh")) {
    const refresh = str(body.RefreshToken);
    const userId = Number(/^demo-refresh-(\d+)$/.exec(refresh)?.[1]);
    const user = state.users.find((item) => item.UserId === userId);
    if (!user) return fail("نشست نامعتبر است.", 401);
    return ok(tokensFor(user.UserId));
  }

  if (method === "GET" && route("/UserManagement/me")) {
    const user = currentUser(config, state);
    if (!user) return { status: 401, data: { Message: "Unauthorized" } };
    return { status: 200, data: profileOf(user) };
  }

  if (method === "PUT" && route("/UserManagement/UpdateMyProfile")) {
    const user = currentUser(config, state);
    if (!user) return fail("نشست نامعتبر است.", 401);
    mutateDemo((draft) => {
      const target = draft.users.find((item) => item.UserId === user.UserId);
      if (!target) return;
      target.UserName = str(body.UserName, target.UserName);
      target.Firstname = str(body.Firstname, target.Firstname);
      target.Lastname = str(body.Lastname, target.Lastname);
      const nextPassword = str(body.NewPassword);
      if (nextPassword) target.Password = nextPassword;
    });
    return ok();
  }

  if (method === "GET" && route("/UserManagement/getAll")) {
    return ok(state.users.map(profileOf));
  }

  const deleteUser = route("/UserManagement/:id");
  if (method === "DELETE" && deleteUser) {
    const id = num(deleteUser.id);
    if (id === 1) return fail("کاربر ادمین دمو قابل حذف نیست.");
    mutateDemo((draft) => {
      draft.users = draft.users.filter((item) => item.UserId !== id);
    });
    return ok();
  }

  if (method === "GET" && route("/RoleManager/roles")) {
    return ok(state.roles);
  }

  if (method === "POST" && route("/RoleManager/roles")) {
    let recordId = 0;
    mutateDemo((draft) => {
      recordId = nextId(draft, "role");
      draft.roles.push({
        RoleId: recordId,
        RoleName: str(body.RoleName),
        Description: str(body.Description),
      });
    });
    return ok(null, { RecordId: recordId });
  }

  const updateRole = route("/RoleManager/roles/:id");
  if (method === "PUT" && updateRole) {
    const id = num(updateRole.id);
    mutateDemo((draft) => {
      const role = draft.roles.find((item) => item.RoleId === id);
      if (!role) return;
      role.RoleName = str(body.RoleName, role.RoleName);
      role.Description = str(body.Description, role.Description);
    });
    return ok();
  }

  if (method === "DELETE" && updateRole) {
    const id = num(updateRole.id);
    if (id === 1 || id === 2) return fail("نقش‌های پیش‌فرض دمو قابل حذف نیستند.");
    mutateDemo((draft) => {
      draft.roles = draft.roles.filter((item) => item.RoleId !== id);
    });
    return ok();
  }

  if (method === "POST" && route("/api/UserRoles")) {
    const userId = num(body.UserId);
    const roleId = num(body.RoleId);
    mutateDemo((draft) => {
      const user = draft.users.find((item) => item.UserId === userId);
      const role = draft.roles.find((item) => item.RoleId === roleId);
      if (!user || !role) return;
      if (!user.Roles.includes(role.RoleName)) user.Roles.push(role.RoleName);
    });
    return ok();
  }

  const removeUserRole = route("/api/UserRoles/:userId/:roleId");
  if (method === "DELETE" && removeUserRole) {
    mutateDemo((draft) => {
      const user = draft.users.find((item) => item.UserId === num(removeUserRole.userId));
      const role = draft.roles.find((item) => item.RoleId === num(removeUserRole.roleId));
      if (!user || !role) return;
      user.Roles = user.Roles.filter((name) => name !== role.RoleName);
    });
    return ok();
  }

  const catBase = "/api/admin/CategoryAdminManagement";

  if (method === "GET" && route(`${catBase}/GetLevel1Category`)) {
    return ok(state.categories.filter((item) => item.ParentId == null));
  }

  const getCategory = route(`${catBase}/GetCategory/:id`);
  if (method === "GET" && getCategory) {
    const category = state.categories.find((item) => item.CategoryId === num(getCategory.id));
    if (!category) return fail("دسته‌بندی یافت نشد.");
    return ok([category]);
  }

  if (method === "GET" && route(`${catBase}/SearchCategory`)) {
    const parentId = query.ParentID != null && query.ParentID !== "" ? num(query.ParentID) : null;
    const phrase = str(query.SeachPhrase).trim().toLowerCase();
    let list = state.categories;
    if (parentId != null) list = list.filter((item) => item.ParentId === parentId);
    if (phrase) {
      list = list.filter((item) => item.CategoryName.toLowerCase().includes(phrase));
    }
    const items: CategoryListItem[] = list.map((item) => ({
      CategoryID: item.CategoryId,
      CategoryName: item.CategoryName,
      ProductCount: state.products.filter((product) => product.CategoryId === item.CategoryId).length,
    }));
    return paged(items, { ParentID: parentId, SeachPhrase: phrase || null }, num(query.PageIndex), num(query.pageSize, 10));
  }

  const getCatFeatures = route(`${catBase}/GetFeatures/:id`);
  if (method === "GET" && getCatFeatures) {
    const categoryId = num(getCatFeatures.id);
    return ok(state.categoryFeatures.filter((item) => item.CategoryId === categoryId));
  }

  if (method === "POST" && route(`${catBase}/AddNewCategory`)) {
    const parentId = body.ParentId == null || body.ParentId === "" ? null : num(body.ParentId);
    const parent = parentId == null ? null : state.categories.find((item) => item.CategoryId === parentId);
    let recordId = 0;
    mutateDemo((draft) => {
      recordId = nextId(draft, "category");
      const depth = (parent?.Depth ?? 0) + 1;
      const lineage = parent ? `${parent.LineAge},${recordId}` : String(recordId);
      draft.categories.push({
        CategoryId: recordId,
        CategoryName: str(body.CategoryName),
        CategoryDescription: str(body.CategoryDescription),
        ParentId: parentId,
        Depth: depth,
        LineAge: lineage,
        Slug: str(body.Slug) || slugify(str(body.CategoryName)),
      });
    });
    return ok(null, { RecordId: recordId });
  }

  if (method === "PUT" && route(`${catBase}/UpdateCategory`)) {
    mutateDemo((draft) => {
      const category = draft.categories.find((item) => item.CategoryId === num(body.CategoryId));
      if (!category) return;
      category.CategoryName = str(body.CategoryName, category.CategoryName);
      category.CategoryDescription = str(body.CategoryDescription, category.CategoryDescription);
      category.Slug = str(body.Slug, category.Slug);
      if (body.ParentId !== undefined) {
        category.ParentId = body.ParentId == null ? null : num(body.ParentId);
      }
    });
    return ok();
  }

  if (method === "DELETE" && route(`${catBase}/RemoveCategory`)) {
    const categoryId = num(query.CategoryId);
    const hasChild = state.categories.some((item) => item.ParentId === categoryId);
    if (hasChild) return fail("این دسته‌بندی زیردسته دارد و تا وقتی زیردسته‌ها حذف نشوند قابل حذف نیست.");
    const hasProduct = state.products.some((item) => item.CategoryId === categoryId);
    if (hasProduct) {
      return fail("این دسته‌بندی محصول دارد و تا وقتی محصولات جابه‌جا/حذف نشوند قابل حذف نیست.");
    }
    mutateDemo((draft) => {
      draft.categories = draft.categories.filter((item) => item.CategoryId !== categoryId);
      draft.categoryFeatures = draft.categoryFeatures.filter((item) => item.CategoryId !== categoryId);
    });
    return ok();
  }

  if (method === "POST" && route(`${catBase}/AssignFeatureToCategory`)) {
    const categoryId = num(query.CategoryId);
    const featureId = num(query.FeatureId);
    mutateDemo((draft) => {
      const exists = draft.categoryFeatures.some(
        (item) => item.CategoryId === categoryId && item.FeatureId === featureId,
      );
      if (exists) return;
      draft.categoryFeatures.push({
        CategoryFeatureId: nextId(draft, "categoryFeature"),
        CategoryId: categoryId,
        FeatureId: featureId,
      });
    });
    return ok();
  }

  const removeCatFeature = route(`${catBase}/RemoveFeatureFromCategory/:featureId/:categoryId`);
  if (method === "DELETE" && removeCatFeature) {
    mutateDemo((draft) => {
      draft.categoryFeatures = draft.categoryFeatures.filter(
        (item) =>
          !(
            item.FeatureId === num(removeCatFeature.featureId) &&
            item.CategoryId === num(removeCatFeature.categoryId)
          ),
      );
    });
    return ok();
  }

  if (method === "GET" && route("/api/Product/SearchProduct")) {
    const phrase = str(query.Phrase).trim().toLowerCase();
    const fromPrice = query.FromUnitePrice ? num(query.FromUnitePrice) : null;
    const toPrice = query.ToUnitePrice ? num(query.ToUnitePrice) : null;
    const level1 = query.Level1CategoryId ? num(query.Level1CategoryId) : null;
    const level2 = query.Level2CategoryId ? num(query.Level2CategoryId) : null;
    const level3 = query.Level3CategoryId ? num(query.Level3CategoryId) : null;
    const filterId = level3 ?? level2 ?? level1;
    const allowed = filterId ? descendantIds(state, filterId) : null;

    let products = [...state.products];
    if (phrase) {
      products = products.filter((item) =>
        `${item.ProductName} ${item.ProductDescription}`.toLowerCase().includes(phrase),
      );
    }
    if (fromPrice != null) products = products.filter((item) => item.BasePrice >= fromPrice);
    if (toPrice != null) products = products.filter((item) => item.BasePrice <= toPrice);
    if (allowed) products = products.filter((item) => allowed.has(item.CategoryId));

    return paged(
      products.map((item) => toListItem(state, item)),
      {
        Phrase: phrase || null,
        Level1CategoryId: level1,
        Level2CategoryId: level2,
        Level3CategoryId: level3,
        FromUnitePrice: fromPrice,
        ToUnitePrice: toPrice,
      },
      num(query.PageIndex),
      num(query.pageSize, 10),
    );
  }

  if (method === "GET" && route("/api/Product/GetProductFeatures")) {
    const id = num(query.id);
    return ok(
      state.productFeatures.filter((item) => item.ProductId === id),
    );
  }

  if (method === "POST" && route("/api/Product/AddProduct")) {
    let recordId = 0;
    mutateDemo((draft) => {
      recordId = nextId(draft, "product");
      draft.products.push({
        ProductId: recordId,
        CategoryId: num(body.CategoryId),
        ProductName: str(body.ProductName),
        ProductDescription: str(body.ProductDescription),
        BasePrice: num(body.BasePrice),
        Introduction: str(body.Introduction),
        ExtraData: "",
        BodyExtraData: "",
        Slug: slugify(str(body.ProductName)),
        PageTitle: str(body.ProductName),
        MetaTag: "",
        MetaDescription: str(body.ProductDescription),
        AvailableProductCount: num(body.AvailableProductCount),
      });
    });
    return ok(null, { RecordId: recordId });
  }

  if (method === "PUT" && route("/api/Product/Update")) {
    mutateDemo((draft) => {
      const product = draft.products.find((item) => item.ProductId === num(body.ProductId));
      if (!product) return;
      product.CategoryId = num(body.CategoryId, product.CategoryId);
      product.ProductName = str(body.ProductName, product.ProductName);
      product.ProductDescription = str(body.ProductDescription, product.ProductDescription);
      product.BasePrice = num(body.BasePrice, product.BasePrice);
      product.Introduction = str(body.Introduction, product.Introduction);
      product.ExtraData = str(body.ExtraData, product.ExtraData ?? "");
      product.BodyExtraData = str(body.BodyExtraData, product.BodyExtraData ?? "");
      product.Slug = str(body.Slug, product.Slug ?? "");
      product.PageTitle = str(body.PageTitle, product.PageTitle ?? "");
      product.MetaTag = str(body.MetaTag, product.MetaTag ?? "");
      product.MetaDescription = str(body.MetaDescription, product.MetaDescription ?? "");
      product.AvailableProductCount = num(body.AvailableProductCount, product.AvailableProductCount);
    });
    return ok();
  }

  if (method === "PUT" && route("/api/Product/SetSeoModel")) {
    mutateDemo((draft) => {
      const product = draft.products.find((item) => item.ProductId === num(body.ProductId));
      if (!product) return;
      product.ExtraData = str(body.ExtraData, product.ExtraData ?? "");
      product.BodyExtraData = str(body.BodyExtraData, product.BodyExtraData ?? "");
      product.Slug = str(body.Slug, product.Slug ?? "");
      product.PageTitle = str(body.PageTitle, product.PageTitle ?? "");
      product.MetaTag = str(body.MetaTag, product.MetaTag ?? "");
      product.MetaDescription = str(body.MetaDescription, product.MetaDescription ?? "");
    });
    return ok();
  }

  const assignProductFeature = route("/api/Product/assigneFeatureToProduct/:productId/:featureId");
  if (method === "POST" && assignProductFeature) {
    mutateDemo((draft) => {
      const productId = num(assignProductFeature.productId);
      const featureId = num(assignProductFeature.featureId);
      const exists = draft.productFeatures.some(
        (item) => item.ProductId === productId && item.FeatureId === featureId,
      );
      if (exists) return;
      const feature = draft.features.find((item) => item.FeatureId === featureId);
      draft.productFeatures.push({
        ProductFeatureId: nextId(draft, "productFeature"),
        FeatureId: featureId,
        ProductId: productId,
        FeatureName: feature?.FeatureName ?? "ویژگی",
        Value: "",
      });
    });
    return ok();
  }

  const removeProductFeature = route("/api/Product/RemoveFeatureFromProduct/:productId/:featureId");
  if (method === "DELETE" && removeProductFeature) {
    mutateDemo((draft) => {
      draft.productFeatures = draft.productFeatures.filter(
        (item) =>
          !(
            item.ProductId === num(removeProductFeature.productId) &&
            item.FeatureId === num(removeProductFeature.featureId)
          ),
      );
    });
    return ok();
  }

  if (method === "PUT" && route("/api/Product/SetFeaturesValue")) {
    mutateDemo((draft) => {
      const row = draft.productFeatures.find(
        (item) =>
          item.ProductId === num(body.ProductId) && item.FeatureId === num(body.FeatureId),
      );
      if (row) row.Value = str(body.FeaureValue);
    });
    return ok();
  }

  const getProduct = route("/api/Product/:id");
  if (method === "GET" && getProduct) {
    const product = state.products.find((item) => item.ProductId === num(getProduct.id));
    if (!product) return fail("محصول یافت نشد.", 404);
    return ok(product);
  }

  if (method === "DELETE" && getProduct) {
    const id = num(getProduct.id);
    mutateDemo((draft) => {
      draft.products = draft.products.filter((item) => item.ProductId !== id);
      draft.productFeatures = draft.productFeatures.filter((item) => item.ProductId !== id);
      draft.media = draft.media.filter((item) => item.ProductId !== id);
    });
    return ok();
  }

  if (method === "GET" && route("/api/Feature/Search")) {
    const phrase = str(query.SearchPhrase).trim().toLowerCase();
    let list = state.features;
    if (phrase) {
      list = list.filter((item) =>
        `${item.FeatureName} ${item.FeatureDescription}`.toLowerCase().includes(phrase),
      );
    }
    return paged(
      list.map((item) => ({
        FeatureId: item.FeatureId,
        FeatureName: item.FeatureName,
        Description: item.FeatureDescription,
      })),
      { SearchPhrase: phrase || null },
      num(query.PageIndex),
      num(query.pageSize, 10),
    );
  }

  if (method === "POST" && route("/api/Feature/add")) {
    let recordId = 0;
    mutateDemo((draft) => {
      recordId = nextId(draft, "feature");
      draft.features.push({
        FeatureId: recordId,
        FeatureName: str(body.FeatureName),
        FeatureDescription: str(body.FeatureDescription),
      });
    });
    return ok(null, { RecordId: recordId });
  }

  if (method === "PUT" && route("/api/Feature/UpdateFeature")) {
    mutateDemo((draft) => {
      const feature = draft.features.find((item) => item.FeatureId === num(body.FeatureId));
      if (!feature) return;
      feature.FeatureName = str(body.FeatureName, feature.FeatureName);
      feature.FeatureDescription = str(body.FeatureDescription, feature.FeatureDescription);
    });
    return ok();
  }

  const featureById = route("/api/Feature/:id");
  if (method === "GET" && featureById) {
    const feature = state.features.find((item) => item.FeatureId === num(featureById.id));
    if (!feature) return fail("ویژگی یافت نشد.");
    return ok(feature);
  }

  if (method === "DELETE" && featureById) {
    const id = num(featureById.id);
    mutateDemo((draft) => {
      draft.features = draft.features.filter((item) => item.FeatureId !== id);
      draft.categoryFeatures = draft.categoryFeatures.filter((item) => item.FeatureId !== id);
      draft.productFeatures = draft.productFeatures.filter((item) => item.FeatureId !== id);
    });
    return ok();
  }

  const allMedia = route("/api/ProductMedia/GetAllProductMediaByproductId/:id");
  if (method === "GET" && allMedia) {
    return ok(state.media.filter((item) => item.ProductId === num(allMedia.id)));
  }

  const images = route("/api/ProductMedia/GetImagesByProductId/:id");
  if (method === "GET" && images) {
    return ok(
      state.media.filter((item) => item.ProductId === num(images.id) && item.MediaTypeId === 1),
    );
  }

  const videos = route("/api/ProductMedia/GetVideosByProductId/:id");
  if (method === "GET" && videos) {
    return ok(
      state.media.filter((item) => item.ProductId === num(videos.id) && item.MediaTypeId === 2),
    );
  }

  if (method === "POST" && route("/api/ProductMedia/AddNewMedia")) {
    const form = config.data instanceof FormData ? config.data : null;
    if (!form) return fail("فایل ارسال نشد.");
    const productId = num(form.get("ProductId"));
    const mediaTypeId = num(form.get("MediaTypeId"), 1);
    const file = await readFormFile(form);
    mutateDemo((draft) => {
      const order =
        draft.media.filter((item) => item.ProductId === productId && item.MediaTypeId === mediaTypeId)
          .length + 1;
      draft.media.push({
        ProductMediaId: nextId(draft, "media"),
        ProductId: productId,
        DisplayOrder: order,
        MediaTypeId: mediaTypeId,
        Url: file.url,
        fileSize: file.size,
        UploadingUserName: "admin",
        IsConfirmed: true,
        ConfirmByUserName: "admin",
        FileName: file.name,
      });
    });
    return ok();
  }

  const deleteMedia = route("/api/ProductMedia/:id");
  if (method === "DELETE" && deleteMedia) {
    mutateDemo((draft) => {
      draft.media = draft.media.filter((item) => item.ProductMediaId !== num(deleteMedia.id));
    });
    return ok();
  }

  if (method === "POST" && route("/api/Order/basket")) {
    const parsed = parseBody(config);
    const items = Array.isArray(parsed) ? (parsed as BasketItemDto[]) : [];
    return ok(basketFromItems(state, items));
  }

  if (method === "GET" && route("/api/Order/check-quantity")) {
    const productId = num(query.productId);
    const quantity = num(query.quantity);
    const product = state.products.find((item) => item.ProductId === productId);
    if (!product) return fail("product not found");
    if (quantity > product.AvailableProductCount) return fail("not enough stock");
    return ok();
  }

  if (method === "POST" && route("/api/Order/register")) {
    const user = currentUser(config, getDemoState());
    const items = (body.basketItem as BasketItemDto[]) ?? [];
    const basket = basketFromItems(getDemoState(), items);
    const unavailable = basket.basketListItems.find((item) => !item.IsAvailable);
    if (unavailable) return fail("not enough stock");
    let orderId = 0;
    mutateDemo((draft) => {
      orderId = nextId(draft, "order");
      for (const line of basket.basketListItems) {
        const product = draft.products.find((item) => item.ProductId === line.ProductId);
        if (product) product.AvailableProductCount -= line.Quantity;
      }
      draft.orders.unshift({
        OrderId: orderId,
        UserId: user?.UserId ?? null,
        Status: "Confirmed",
        OrderDate: new Date().toISOString(),
        Summery: basket.Summery,
        Items: basket.basketListItems,
      });
    });
    const created = getDemoState().orders.find((item) => item.OrderId === orderId);
    return ok(created, { RecordId: orderId });
  }

  if (method === "GET" && route("/api/Order/my-orders")) {
    const user = currentUser(config, state);
    if (!user) return fail("نشست نامعتبر است.", 401);
    const mine = state.orders
      .filter((item) => item.UserId === user.UserId)
      .map((item) => ({
        OrderId: item.OrderId,
        CustomerName: `${user.Firstname} ${user.Lastname}`,
        Status: item.Status,
        OrderDate: item.OrderDate,
        TotalAmount: item.Summery.TotalPrice,
      }));
    return ok(mine);
  }

  const cancelOrder = route("/api/Order/:id/cancel");
  if (method === "POST" && cancelOrder) {
    const orderId = num(cancelOrder.id);
    mutateDemo((draft) => {
      const order = draft.orders.find((item) => item.OrderId === orderId);
      if (!order || order.Status === "Cancelled") return;
      order.Status = "Cancelled";
      for (const line of order.Items) {
        const product = draft.products.find((item) => item.ProductId === line.ProductId);
        if (product) product.AvailableProductCount += line.Quantity;
      }
    });
    return ok();
  }

  const getOrder = route("/api/Order/:id");
  if (method === "GET" && getOrder) {
    const order = state.orders.find((item) => item.OrderId === num(getOrder.id));
    if (!order) return fail("سفارش یافت نشد.");
    return ok(order);
  }

  return fail(`مسیر دمو پیاده‌سازی نشده: ${method} ${path}`, 404);
}
