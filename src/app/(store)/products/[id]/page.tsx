import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailsView } from "@/features/catalog/product-details-view";
import { productService } from "@/services/product.service";
import { isDemoMode } from "@/lib/demo-mode";
import { hasCapturedCatalog } from "@/lib/demo/catalog";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function getProduct(id: number) {
  try {
    const res = await productService.getById(id);
    if (!res.Success || !res.Item) return null;
    return res.Item;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isFinite(productId)) return { title: "محصول یافت نشد" };

  const product = await getProduct(productId);
  if (!product) return { title: "محصول یافت نشد" };

  return {
    title: product.ProductName,
    description:
      product.Introduction || product.ProductDescription || "مشاهده جزئیات محصول",
    openGraph: {
      title: product.ProductName,
      description: product.Introduction || product.ProductDescription || undefined,
    },
  };
}

export default async function ProductDetailsPage({ params }: ProductPageProps) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isFinite(productId) || productId <= 0) notFound();

  if (isDemoMode() || hasCapturedCatalog()) {
    return <ProductDetailsView productId={productId} />;
  }

  const product = await getProduct(productId);
  if (!product) notFound();

  return <ProductDetailsView productId={productId} />;
}
