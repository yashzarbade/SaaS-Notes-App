import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

// GET /api/notes/:id - Get specific note
export const GET = requireAuth(async (
  request: NextRequest, 
  { params, auth }: any
) => {
  try {
    const { id } = params

    const note = await prisma.note.findFirst({
      where: { 
        id, 
        tenantId: auth.tenant.id // Ensure tenant isolation
      },
      include: { user: { select: { email: true } } },
    })

    if (!note) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ note })
  } catch (error) {
    console.error('Get note error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// PUT /api/notes/:id - Update note
export const PUT = requireAuth(async (
  request: NextRequest, 
  { params, auth }: any
) => {
  try {
    const { id } = params
    const { title, content } = await request.json()

    // Find note and ensure it belongs to the current tenant
    const existingNote = await prisma.note.findFirst({
      where: { 
        id, 
        tenantId: auth.tenant.id // Ensure tenant isolation
      },
    })

    if (!existingNote) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    const note = await prisma.note.update({
      where: { id },
      data: {
        title: title ?? existingNote.title,
        content: content ?? existingNote.content,
      },
      include: { user: { select: { email: true } } },
    })

    return NextResponse.json({ note })
  } catch (error) {
    console.error('Update note error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})

// DELETE /api/notes/:id - Delete note
export const DELETE = requireAuth(async (
  request: NextRequest, 
  { params, auth }: any
) => {
  try {
    const { id } = params

    // Find note and ensure it belongs to the current tenant
    const existingNote = await prisma.note.findFirst({
      where: { 
        id, 
        tenantId: auth.tenant.id // Ensure tenant isolation
      },
    })

    if (!existingNote) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    await prisma.note.delete({
      where: { id },
    })

    return NextResponse.json({ message: 'Note deleted successfully' })
  } catch (error) {
    console.error('Delete note error:', error)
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
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}