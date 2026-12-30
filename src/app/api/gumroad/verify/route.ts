import { NextResponse } from 'next/server';
import { verifyGumroadLicense } from '@/lib/gumroadVerify';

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

  const bundleProductId = process.env.GUMROAD_BUNDLE_PRODUCT_ID?.trim();
  const result = await verifyGumroadLicense(body.licenseKey ?? '', {
    productId: process.env.GUMROAD_PRO_PRODUCT_ID,
    extraProductIds: bundleProductId ? [bundleProductId] : [],
    previewKey: process.env.PRO_PREVIEW_KEY,
    incrementUsesCount: true,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    uses: result.uses,
    preview: result.preview ?? false,
    verifiedAt: result.verifiedAt,
    grantsGuide: Boolean(
      bundleProductId && result.matchedProductId === bundleProductId
    ),
  });
}
