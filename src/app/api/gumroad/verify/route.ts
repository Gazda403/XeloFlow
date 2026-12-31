import { NextResponse } from 'next/server';
import {
  DEFAULT_GUMROAD_PRO_PRODUCT_ID,
  verifyGumroadLicense,
} from '@/lib/gumroadVerify';

export async function POST(request: Request) {
  let body: { licenseKey?: string };
  try {
    body = (await request.json()) as { licenseKey?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid request payload.' },
      { status: 400 }
    );
  }

  const proProductId =
    process.env.GUMROAD_PRO_PRODUCT_ID?.trim() || DEFAULT_GUMROAD_PRO_PRODUCT_ID;
  const guideProductId = process.env.GUMROAD_GUIDE_PRODUCT_ID?.trim() || '';
  const bundleProductId = process.env.GUMROAD_BUNDLE_PRODUCT_ID?.trim() || '';

  const extraProductIds = [guideProductId, bundleProductId].filter(Boolean);

  const result = await verifyGumroadLicense(body.licenseKey ?? '', {
    productId: proProductId,
    extraProductIds,
    previewKey: process.env.PRO_PREVIEW_KEY,
    incrementUsesCount: true,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status }
    );
  }

  const matchedId = result.matchedProductId?.trim() || '';
  const grantsPro = Boolean(
    result.preview ||
      matchedId === proProductId ||
      (bundleProductId && matchedId === bundleProductId)
  );
  const grantsGuide = Boolean(
    (guideProductId && matchedId === guideProductId) ||
      (bundleProductId && matchedId === bundleProductId)
  );

  return NextResponse.json({
    ok: true,
    uses: result.uses,
    preview: result.preview ?? false,
    verifiedAt: result.verifiedAt,
    grantsPro,
    grantsGuide,
  });
}
