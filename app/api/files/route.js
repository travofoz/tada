import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { fileDb } from '@/lib/database/db';
import { uuidv7 } from 'uuidv7';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

/**
 * POST /api/files
 * Upload a file and attach to todo/project
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const todoId = formData.get('todoId');
    const projectId = formData.get('projectId');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'uploads');
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const fileId = uuidv7();
    const extension = path.extname(file.name);
    const filename = `${fileId}${extension}`;
    const filepath = path.join(uploadsDir, filename);

    // Write file to disk
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));

    // Create file record in database
    fileDb.create({
      id: fileId,
      filename,
      originalFilename: file.name,
      mimeType: file.type,
      fileSize: file.size,
      filePath: filepath,
      uploadedBy: session.user.id,
      todoId: todoId || null,
      projectId: projectId || null
    });

    // Get created file record
    const fileRecord = fileDb.getById(fileId);

    return NextResponse.json({
      file: fileRecord,
      message: 'File uploaded successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * GET /api/files
 * Get files for todo/project
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const todoId = searchParams.get('todoId');
    const projectId = searchParams.get('projectId');

    let files = [];
    if (todoId) {
      files = fileDb.getByTodo(todoId);
    } else if (projectId) {
      files = fileDb.getByProject(projectId);
    }

    return NextResponse.json({ files });
  } catch (error) {
    console.error('Files GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}