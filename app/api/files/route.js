import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { filesService } from '@/lib/services/files';
import { uuidv7 } from 'uuidv7';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

/**
 * @tool uploadFile
 * @description Upload a file and attach it to a resource
 * @param {File} file - The file to upload (required)
 * @param {string} [resourceType] - Resource type ('task' or 'project') 
 * @param {string} [resourceId] - Resource ID to attach file to
 * @param {string} [teamId] - Team ID for team files
 * @param {string} [orgId] - Organization ID for org files
 * @returns {Object} { file: Object, message: string }
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const resourceType = formData.get('resourceType') || formData.get('todoId') ? 'task' : formData.get('projectId') ? 'project' : null;
    const resourceId = formData.get('resourceId') || formData.get('todoId') || formData.get('projectId');
    const teamId = formData.get('teamId');
    const orgId = formData.get('orgId');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file upload
    const validation = filesService.validateFileUpload({
      file_size: file.size,
      mime_type: file.type,
      original_filename: file.name
    });
    
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors.join(', ') }, { status: 400 });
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
    const options = { teamId, orgId };
    const fileRecord = await filesService.createFile(
      session.user.id,
      resourceType,
      resourceId,
      {
        file_id: fileId, // Use same ID for filesystem and database
        original_filename: file.name,
        file_size: file.size,
        mime_type: file.type
      },
      options
    );

    return NextResponse.json({
      file: fileRecord,
      message: 'File uploaded successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('File upload error:', error);
    
    if (error.message.includes('required') || error.message.includes('must be')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * @tool getFiles
 * @description Get files for a resource or user
 * @param {string} [resourceType] - Resource type ('task' or 'project')
 * @param {string} [resourceId] - Resource ID to get files for
 * @param {string} [todoId] - Legacy support for task ID
 * @param {string} [projectId] - Legacy support for project ID
 * @param {string} [teamId] - Team ID for team files
 * @param {string} [orgId] - Organization ID for org files
 * @param {number} [limit] - Max results to return
 * @returns {Object} { files: Array, total: number }
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const resourceType = searchParams.get('resourceType') || (searchParams.get('todoId') ? 'task' : searchParams.get('projectId') ? 'project' : null);
    const resourceId = searchParams.get('resourceId') || searchParams.get('todoId') || searchParams.get('projectId');
    const teamId = searchParams.get('teamId');
    const orgId = searchParams.get('orgId');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')) : null;

    const options = { teamId, orgId, limit };
    let files;

    if (resourceType && resourceId) {
      // Get files for specific resource
      files = await filesService.getFiles(session.user.id, resourceType, resourceId, options);
    } else {
      // Get recent uploads for user
      files = await filesService.getRecentUploads(session.user.id, options);
    }

    return NextResponse.json({ files, total: files.length });
  } catch (error) {
    console.error('Files GET error:', error);
    
    if (error.message.includes('must be')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}