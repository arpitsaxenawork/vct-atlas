import { NextResponse } from 'next/server';
import { getLiveEcosystem } from '@/lib/data';

export async function GET() {
  const eco = await getLiveEcosystem();
  return NextResponse.json(eco, {
    status: eco.error ? 502 : 200,
  });
}
