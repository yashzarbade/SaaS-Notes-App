import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

// GET /api/notes - List all notes for current tenant
export const GET = requireAuth(async (request: NextRequest, { auth }: any) => {
  try {
    const notes = await prisma.note.findMany({
      where: { tenantId: auth.tenant.id },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ notes })
  } catch (error) {
    console.error('Get notes error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// POST /api/notes - Create a note
export const POST = requireAuth(async (request: NextRequest, { auth }: any) => {
  try {
    const { title, content } = await request.json()

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    // Check note limit for FREE plan
    if (auth.tenant.plan === 'FREE') {
      const noteCount = await prisma.note.count({
        where: { tenantId: auth.tenant.id },
      })

      if (noteCount >= 3) {
        return NextResponse.json(
          { error: 'Note limit reached. Upgrade to Pro plan for unlimited notes.' },
          { status: 403 }
        )
      }
    }

    const note = await prisma.note.create({
      data: {
        title,
        content: content || '',
        userId: auth.user.id,
        tenantId: auth.tenant.id,
      },
      include: { user: { select: { email: true } } },
    })

    return NextResponse.json({ note }, { status: 201 })
  } catch (error) {
    console.error('Create note error:', error)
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}