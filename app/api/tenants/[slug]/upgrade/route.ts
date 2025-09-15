import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireRole } from '@/lib/auth'

// POST /api/tenants/:slug/upgrade - Upgrade tenant subscription
export const POST = requireRole('ADMIN')(async (
  request: NextRequest,
  { params, auth }: any
) => {
  try {
    const { slug } = params

    // Verify the tenant matches the authenticated user's tenant
    if (auth.tenant.slug !== slug) {
      return NextResponse.json(
        { error: 'Unauthorized - Cannot upgrade different tenant' },
        { status: 403 }
      )
    }

    // Update tenant plan to PRO
    const updatedTenant = await prisma.tenant.update({
      where: { slug },
      data: { plan: 'PRO' },
    })

    return NextResponse.json({
      message: 'Tenant upgraded successfully',
      tenant: {
        id: updatedTenant.id,
        slug: updatedTenant.slug,
        name: updatedTenant.name,
        plan: updatedTenant.plan,
      },
    })
  } catch (error) {
    console.error('Tenant upgrade error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}