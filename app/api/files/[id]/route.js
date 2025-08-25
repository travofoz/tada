import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { filesService } from '@/lib/services/files';
import { unlink, readFile } from 'fs/promises';
import path from 'path';

/**
 * @tool downloadFile
 * @description Download/serve a file by ID
 * @param {string} id - File ID
 * @param {string} [teamId] - Team ID for team files
 * @param {string} [orgId] - Organization ID for org files
 * @returns {File} File content with appropriate headers
 */
export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const file = await filesService.getFile(session.user.id, id, options);

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Construct file path (files are stored with their ID as filename)
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const filePath = path.join(uploadsDir, `${id}${path.extname(file.original_filename)}`);

    // Read file from disk
    const fileBuffer = await readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': file.mime_type,
        'Content-Disposition': `attachment; filename="${file.original_filename}"`
      }
    });

  } catch (error) {
    console.error('File download error:', error);
    
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'File not found on disk' }, { status: 404 });
    }
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool deleteFile
 * @description Delete a file by ID
 * @param {string} id - File ID
 * @param {string} [teamId] - Team ID for team files
 * @param {string} [orgId] - Organization ID for org files
 * @returns {Object} { message: string }
 */
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const { searchParams } = new URL(request.url);
    const options = {
      teamId: searchParams.get('teamId'),
      orgId: searchParams.get('orgId')
    };

    const result = await filesService.deleteFile(session.user.id, id, options);

    if (!result.deleted) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Delete file from disk using the returned file path
    try {
      const uploadsDir = path.join(process.cwd(), 'uploads');
      const filePath = path.join(uploadsDir, `${result.filePath}${path.extname(result.original_filename)}`);
      await unlink(filePath);
    } catch (fsError) {
      console.warn('File system delete failed:', fsError);
      // Continue - database record is already deleted
    }

    return NextResponse.json({
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('File delete error:', error);
    
    if (error.message.includes('not found')) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    
    if (error.message.includes('Access denied')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}