import type {
  CategoryFeatureModel,
  CategoryUpdateModel,
  FeatureModel,
  OrderResultDto,
  ProductFeaturesModel,
  ProductMediaModel,
  ProductModel,
  UpdateRoleDto,
  UserProfileDto,
} from "@/types/api";
import snapshot from "@/lib/demo/snapshot.json";

export interface DemoUser extends UserProfileDto {
  Password: string;
}

export interface DemoState {
  categories: CategoryUpdateModel[];
  products: ProductModel[];
  features: FeatureModel[];
  categoryFeatures: CategoryFeatureModel[];
  productFeatures: ProductFeaturesModel[];
  media: ProductMediaModel[];
  users: DemoUser[];
  roles: UpdateRoleDto[];
  orders: OrderResultDto[];
  nextIds: {
    category: number;
    product: number;
    feature: number;
    categoryFeature: number;
    productFeature: number;
    media: number;
    user: number;
    role: number;
    order: number;
  };
}

function category(
  id: number,
  name: string,
  description: string,
  parentId: number | null,
  depth: number,
  lineage: string,
): CategoryUpdateModel {
  return {
    CategoryId: id,
    CategoryName: name,
    CategoryDescription: description,
    ParentId: parentId,
    Depth: depth,
    LineAge: lineage,
    Slug: name.replace(/\s+/g, "-"),
  };
}

function applyLiveSnapshot(base: DemoState): DemoState {
  const live = snapshot as unknown as Partial<DemoState> & { capturedAt?: string };
  if (!live.products?.length) return base;

  const products = live.products;
  const media = live.media ?? [];
  const first = products[0];
  const firstImage =
    media.find((item) => item.ProductId === first.ProductId && item.MediaTypeId === 1)?.Url ??
    "/placeholder-product.svg";

  return {
    ...base,
    categories: live.categories?.length ? live.categories : base.categories,
    products,
    features: live.features?.length ? live.features : base.features,
    categoryFeatures: live.categoryFeatures ?? [],
    productFeatures: live.productFeatures ?? [],
    media,
    orders: [
      {
        OrderId: 1001,
        UserId: 2,
        Status: "Confirmed",
        OrderDate: new Date(Date.now() - 86400000 * 2).toISOString(),
        Summery: {
          TotalPrice: first.BasePrice,
          totalProductQuantity: 1,
        },
        Items: [
          {
            ProductId: first.ProductId,
            ProductName: first.ProductName,
            UnitPrice: first.BasePrice,
            Quantity: 1,
            LineTotal: first.BasePrice,
            AvailableProductCount: first.AvailableProductCount,
            ImageUrl: firstImage,
            IsAvailable: first.AvailableProductCount > 0,
          },
        ],
      },
    ],
    nextIds: {
      ...base.nextIds,
      ...(live.nextIds ?? {}),
      user: base.nextIds.user,
      role: base.nextIds.role,
      order: 1002,
    },
  };
}

export function createDemoSeed(): DemoState {
  const categories: CategoryUpdateModel[] = [
    category(1, "الکترونیک", "موبایل، لپ‌تاپ و لوازم دیجیتال", null, 1, "1"),
    category(11, "موبایل و تبلت", "گوشی و تبلت", 1, 2, "1,11"),
    category(111, "گوشی موبایل", "گوشی‌های هوشمند", 11, 3, "1,11,111"),
    category(112, "تبلت", "تبلت و لوازم آن", 11, 3, "1,11,112"),
    category(12, "لپ‌تاپ و کامپیوتر", "لپ‌تاپ و قطعات", 1, 2, "1,12"),
    category(121, "لپ‌تاپ", "نوت‌بوک و الترابوک", 12, 3, "1,12,121"),
    category(122, "لوازم جانبی", "هدفون، کیبورد و ماوس", 12, 3, "1,12,122"),
    category(2, "خانه و آشپزخانه", "لوازم خانگی و آشپزی", null, 1, "2"),
    category(21, "آشپزخانه", "ابزار و دستگاه آشپزخانه", 2, 2, "2,21"),
    category(211, "لوازم برقی", "اسپرسوساز، مخلوط‌کن و توستر", 21, 3, "2,21,211"),
    category(3, "مد و پوشاک", "کفش، کیف و لباس", null, 1, "3"),
    category(31, "کفش و کیف", "کفش ورزشی و روزمره", 3, 2, "3,31"),
    category(311, "کفش ورزشی", "رانینگ و لایف‌استایل", 31, 3, "3,31,311"),
    category(4, "ورزش و سفر", "تجهیزات سفر و فضای باز", null, 1, "4"),
    category(41, "سفر", "کوله و لوازم سفر", 4, 2, "4,41"),
    category(411, "کوله‌پشتی", "کوله شهری و طبیعت‌گردی", 41, 3, "4,41,411"),
  ];

  const products: ProductModel[] = [
    {
      ProductId: 1,
      CategoryId: 111,
      ProductName: "گوشی سامسونگ Galaxy S24",
      ProductDescription: "نمایشگر روشن، دوربین باکیفیت و عملکرد روان برای استفاده روزانه.",
      BasePrice: 42800000,
      Introduction: "پرچم‌دار سامسونگ با بدنه مقاوم و شارژ سریع.",
      ExtraData: "رنگ: مشکی | حافظه: ۲۵۶ گیگ",
      BodyExtraData: "",
      Slug: "samsung-galaxy-s24",
      PageTitle: "خرید Galaxy S24",
      MetaTag: "سامسونگ,گوشی",
      MetaDescription: "گوشی سامسونگ گلکسی S24",
      AvailableProductCount: 12,
    },
    {
      ProductId: 2,
      CategoryId: 111,
      ProductName: "آیفون ۱۵",
      ProductDescription: "دوربین ۴۸ مگاپیکسل، Dynamic Island و بدنه مقاوم.",
      BasePrice: 58900000,
      Introduction: "تجربه iOS با عملکرد پایدار و اکوسیستم اپل.",
      ExtraData: "رنگ: آبی | حافظه: ۱۲۸ گیگ",
      BodyExtraData: "",
      Slug: "iphone-15",
      PageTitle: "خرید آیفون ۱۵",
      MetaTag: "اپل,آیفون",
      MetaDescription: "آیفون ۱۵",
      AvailableProductCount: 7,
    },
    {
      ProductId: 3,
      CategoryId: 121,
      ProductName: "لپ‌تاپ MacBook Air M2",
      ProductDescription: "سبک، کم‌صدا و مناسب کار، تحصیل و طراحی.",
      BasePrice: 72500000,
      Introduction: "چیپ M2 با شارژدهی طولانی و نمایشگر Liquid Retina.",
      ExtraData: "۱۳ اینچ | ۸/۲۵۶",
      BodyExtraData: "",
      Slug: "macbook-air-m2",
      PageTitle: "خرید مک‌بوک ایر",
      MetaTag: "اپل,لپ تاپ",
      MetaDescription: "MacBook Air M2",
      AvailableProductCount: 5,
    },
    {
      ProductId: 4,
      CategoryId: 122,
      ProductName: "هدفون بی‌سیم Sony WH-1000XM5",
      ProductDescription: "نویز کنسلینگ قوی و صدای شفاف برای سفر و کار.",
      BasePrice: 18900000,
      Introduction: "تا ۳۰ ساعت پخش موسیقی با یک‌بار شارژ.",
      ExtraData: "رنگ: مشکی",
      BodyExtraData: "",
      Slug: "sony-wh-1000xm5",
      PageTitle: "خرید هدفون سونی",
      MetaTag: "سونی,هدفون",
      MetaDescription: "هدفون سونی XM5",
      AvailableProductCount: 18,
    },
    {
      ProductId: 5,
      CategoryId: 211,
      ProductName: "اسپرسوساز خانگی دلونگی",
      ProductDescription: "فشار ۱۵ بار، نازل بخار و طراحی جمع‌وجور برای آشپزخانه.",
      BasePrice: 12400000,
      Introduction: "قهوه فروشگاهی در خانه، مناسب تازه‌کارها و علاقه‌مندان قهوه.",
      ExtraData: "مخزن ۱.۱ لیتر",
      BodyExtraData: "",
      Slug: "delonghi-espresso",
      PageTitle: "خرید اسپرسوساز",
      MetaTag: "قهوه,اسپرسوساز",
      MetaDescription: "اسپرسوساز دلونگی",
      AvailableProductCount: 9,
    },
    {
      ProductId: 6,
      CategoryId: 311,
      ProductName: "کفش رانینگ نایک Pegasus",
      ProductDescription: "کفی نرم، رویه تنفس‌پذیر و مناسب دویدن روزانه.",
      BasePrice: 6200000,
      Introduction: "سبک و پایدار برای باشگاه و مسیرهای شهری.",
      ExtraData: "سایز ۴۰ تا ۴۵",
      BodyExtraData: "",
      Slug: "nike-pegasus",
      PageTitle: "خرید کفش نایک",
      MetaTag: "نایک,کفش",
      MetaDescription: "کفش نایک پگاسوس",
      AvailableProductCount: 21,
    },
    {
      ProductId: 7,
      CategoryId: 411,
      ProductName: "کوله‌پشتی سفر ۲۵ لیتری",
      ProductDescription: "جیب لپ‌تاپ، پارچه ضدآب و بندهای قابل تنظیم.",
      BasePrice: 1850000,
      Introduction: "برای دانشگاه، سفر کوتاه و استفاده روزانه.",
      ExtraData: "رنگ: خاکستری",
      BodyExtraData: "",
      Slug: "travel-backpack-25l",
      PageTitle: "خرید کوله‌پشتی",
      MetaTag: "کوله,سفر",
      MetaDescription: "کوله‌پشتی ۲۵ لیتری",
      AvailableProductCount: 30,
    },
    {
      ProductId: 8,
      CategoryId: 122,
      ProductName: "کیبورد مکانیکال RGB",
      ProductDescription: "سوییچ آبی، نورپردازی و بدنه آلومینیومی.",
      BasePrice: 3100000,
      Introduction: "مناسب تایپ طولانی و بازی.",
      ExtraData: "چیدمان فارسی/انگلیسی",
      BodyExtraData: "",
      Slug: "mechanical-keyboard-rgb",
      PageTitle: "خرید کیبورد مکانیکال",
      MetaTag: "کیبورد,گیمینگ",
      MetaDescription: "کیبورد مکانیکال RGB",
      AvailableProductCount: 14,
    },
  ];

  const features: FeatureModel[] = [
    { FeatureId: 1, FeatureName: "رنگ", FeatureDescription: "رنگ ظاهری محصول" },
    { FeatureId: 2, FeatureName: "حافظه داخلی", FeatureDescription: "ظرفیت ذخیره‌سازی" },
    { FeatureId: 3, FeatureName: "گارانتی", FeatureDescription: "مدت و نوع گارانتی" },
  ];

  const categoryFeatures: CategoryFeatureModel[] = [
    { CategoryFeatureId: 1, CategoryId: 111, FeatureId: 1 },
    { CategoryFeatureId: 2, CategoryId: 111, FeatureId: 2 },
    { CategoryFeatureId: 3, CategoryId: 111, FeatureId: 3 },
    { CategoryFeatureId: 4, CategoryId: 121, FeatureId: 2 },
    { CategoryFeatureId: 5, CategoryId: 122, FeatureId: 1 },
  ];

  const productFeatures: ProductFeaturesModel[] = [
    { ProductFeatureId: 1, FeatureId: 1, ProductId: 1, FeatureName: "رنگ", Value: "مشکی" },
    { ProductFeatureId: 2, FeatureId: 2, ProductId: 1, FeatureName: "حافظه داخلی", Value: "۲۵۶ گیگابایت" },
    { ProductFeatureId: 3, FeatureId: 3, ProductId: 1, FeatureName: "گارانتی", Value: "۱۸ ماه شرکتی" },
    { ProductFeatureId: 4, FeatureId: 1, ProductId: 2, FeatureName: "رنگ", Value: "آبی" },
    { ProductFeatureId: 5, FeatureId: 2, ProductId: 2, FeatureName: "حافظه داخلی", Value: "۱۲۸ گیگابایت" },
    { ProductFeatureId: 6, FeatureId: 1, ProductId: 4, FeatureName: "رنگ", Value: "مشکی" },
  ];

  const media: ProductMediaModel[] = [
    img(1, 1, "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80", 1),
    img(2, 1, "https://images.unsplash.com/photo-1598327105666-5bdc57d4c6bc?auto=format&fit=crop&w=900&q=80", 2),
    img(3, 2, "https://images.unsplash.com/photo-1695048137070-c3961c47e458?auto=format&fit=crop&w=900&q=80", 1),
    img(4, 3, "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80", 1),
    img(5, 4, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80", 1),
    img(6, 5, "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80", 1),
    img(7, 6, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80", 1),
    img(8, 7, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80", 1),
    img(9, 8, "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?auto=format&fit=crop&w=900&q=80", 1),
  ];

  const users: DemoUser[] = [
    {
      UserId: 1,
      UserName: "admin",
      Firstname: "امیرحسن",
      Lastname: "مدیر دمو",
      Roles: ["admin"],
      Password: "demo",
    },
    {
      UserId: 2,
      UserName: "user",
      Firstname: "سارا",
      Lastname: "خریدار",
      Roles: ["User"],
      Password: "demo",
    },
  ];

  const roles: UpdateRoleDto[] = [
    { RoleId: 1, RoleName: "admin", Description: "دسترسی کامل به پنل مدیریت" },
    { RoleId: 2, RoleName: "User", Description: "خرید و پیگیری سفارش" },
  ];

  const orders: OrderResultDto[] = [
    {
      OrderId: 1001,
      UserId: 2,
      Status: "Confirmed",
      OrderDate: new Date(Date.now() - 86400000 * 2).toISOString(),
      Summery: { TotalPrice: 6200000, totalProductQuantity: 1 },
      Items: [
        {
          ProductId: 6,
          ProductName: "کفش رانینگ نایک Pegasus",
          UnitPrice: 6200000,
          Quantity: 1,
          LineTotal: 6200000,
          AvailableProductCount: 21,
          ImageUrl:
            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80",
          IsAvailable: true,
        },
      ],
    },
    {
      OrderId: 1002,
      UserId: 2,
      Status: "Cancelled",
      OrderDate: new Date(Date.now() - 86400000 * 6).toISOString(),
      Summery: { TotalPrice: 1850000, totalProductQuantity: 1 },
      Items: [
        {
          ProductId: 7,
          ProductName: "کوله‌پشتی سفر ۲۵ لیتری",
          UnitPrice: 1850000,
          Quantity: 1,
          LineTotal: 1850000,
          AvailableProductCount: 30,
          ImageUrl:
            "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80",
          IsAvailable: true,
        },
      ],
    },
  ];

  const seed: DemoState = {
    categories,
    products,
    features,
    categoryFeatures,
    productFeatures,
    media,
    users,
    roles,
    orders,
    nextIds: {
      category: 500,
      product: 20,
      feature: 10,
      categoryFeature: 10,
      productFeature: 20,
      media: 20,
      user: 10,
      role: 10,
      order: 1003,
    },
  };

  return applyLiveSnapshot(seed);
}

function img(
  id: number,
  productId: number,
  url: string,
  displayOrder: number,
): ProductMediaModel {
  return {
    ProductMediaId: id,
    ProductId: productId,
    DisplayOrder: displayOrder,
    MediaTypeId: 1,
    Url: url,
    fileSize: 240000,
    UploadingUserName: "admin",
    IsConfirmed: true,
    ConfirmByUserName: "admin",
    FileName: `product-${productId}.jpg`,
  };
}
