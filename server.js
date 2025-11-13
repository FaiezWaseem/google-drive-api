const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const GoogleDrive = require('./GoogleDrive');

/**
 * Express server for Google Drive API operations
 * Provides RESTful endpoints for file management
 */
const app = express();
const PORT = process.env.PORT || 8000;

// Configure multer for file uploads
const upload = multer({ 
    dest: 'uploads/',
    limits: {
        fileSize: 25 * 1024 * 1024 // 25MB limit
    }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Google Drive instance
const gd = new GoogleDrive();

/**
 * Authentication middleware
 * Ensures Google Drive is authenticated before processing requests
 */
async function authenticate(req, res, next) {
    try {
        if (!gd.authenticated) {
            await gd.authenticate();
        }
        next();
    } catch (error) {
        console.error('Authentication error:', error);
        res.status(401).json({ error: 'Authentication failed', details: error.message });
    }
}

// Apply authentication middleware to all routes
app.use(authenticate);

/**
 * GET /api/files
 * Lists files from Google Drive
 * Query parameters:
 * - pageSize: Number of files to return (default: 10)
 * - pageToken: Token for pagination
 * - query: Search query for filtering files
 */
app.get('/api/files', async (req, res) => {
    try {
        const { pageSize = 10, pageToken, query } = req.query;
        
        let files;
        if (query) {
            files = await gd.searchFiles(query, { 
                pageSize: parseInt(pageSize), 
                pageToken 
            });
        } else {
            files = await gd.listFiles({ 
                pageSize: parseInt(pageSize), 
                pageToken 
            });
        }
        
        res.json({
            success: true,
            data: files,
            nextPageToken: files.nextPageToken
        });
    } catch (error) {
        console.error('Error listing files:', error);
        res.status(500).json({ error: 'Failed to list files', details: error.message });
    }
});

/**
 * GET /api/files/:fileId
 * Gets file metadata by ID
 */
app.get('/api/files/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;
        const file = await gd.getFile(fileId);
        
        res.json({
            success: true,
            data: file
        });
    } catch (error) {
        console.error('Error getting file:', error);
        res.status(500).json({ error: 'Failed to get file', details: error.message });
    }
});

/**
 * GET /api/files/:fileId/download
 * Downloads a file from Google Drive
 */
app.get('/api/files/:fileId/download', async (req, res) => {
    try {
        const { fileId } = req.params;
        const file = await gd.getFile(fileId);
        
        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }
        
        const filePath = await gd.downloadFile(fileId, './downloads');
        
        res.download(filePath, file.name, (err) => {
            if (err) {
                console.error('Error downloading file:', err);
                res.status(500).json({ error: 'Failed to download file', details: err.message });
            }
        });
    } catch (error) {
        console.error('Error downloading file:', error);
        res.status(500).json({ error: 'Failed to download file', details: error.message });
    }
});

/**
 * POST /api/files/upload
 * Uploads a file to Google Drive
 * Form data:
 * - file: File to upload
 * - folderId: (optional) ID of the folder to upload to
 * - description: (optional) Description for the file
 */
app.post('/api/files/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        const { folderId, description } = req.body;
        const filePath = req.file.path;
        
        // Upload file to Google Drive
        const uploadedFile = await gd.uploadFile(filePath, {
            folderId,
            description: description || `Uploaded via API on ${new Date().toISOString()}`
        });
        
        // Clean up temporary file
        fs.unlinkSync(filePath);
        
        res.json({
            success: true,
            data: uploadedFile
        });
    } catch (error) {
        console.error('Error uploading file:', error);
        
        // Clean up temporary file if it exists
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        
        res.status(500).json({ error: 'Failed to upload file', details: error.message });
    }
});

/**
 * DELETE /api/files/:fileId
 * Deletes a file from Google Drive
 */
app.delete('/api/files/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;
        await gd.deleteFile(fileId);
        
        res.json({
            success: true,
            message: 'File deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting file:', error);
        res.status(500).json({ error: 'Failed to delete file', details: error.message });
    }
});

/**
 * POST /api/folders
 * Creates a new folder in Google Drive
 * Request body:
 * - name: Folder name
 * - parentFolderId: (optional) ID of the parent folder
 */
app.post('/api/folders', async (req, res) => {
    try {
        const { name, parentFolderId } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Folder name is required' });
        }
        
        const folder = await gd.createFolder(name, parentFolderId);
        
        res.json({
            success: true,
            data: folder
        });
    } catch (error) {
        console.error('Error creating folder:', error);
        res.status(500).json({ error: 'Failed to create folder', details: error.message });
    }
});

/**
 * PUT /api/folders/:folderId/rename
 * Renames a folder in Google Drive
 * Request body:
 * - newName: New folder name
 */
app.put('/api/folders/:folderId/rename', async (req, res) => {
    try {
        const { folderId } = req.params;
        const { newName } = req.body;
        
        if (!newName) {
            return res.status(400).json({ error: 'New folder name is required' });
        }
        
        const updatedFolder = await gd.renameFolder(folderId, newName);
        
        res.json({
            success: true,
            data: updatedFolder
        });
    } catch (error) {
        console.error('Error renaming folder:', error);
        res.status(500).json({ error: 'Failed to rename folder', details: error.message });
    }
});

/**
 * GET /api/search
 * Searches for files in Google Drive
 * Query parameters:
 * - q: Search query
 * - pageSize: Number of results to return (default: 10)
 * - pageToken: Token for pagination
 */
app.get('/api/search', async (req, res) => {
    try {
        const { q, pageSize = 10, pageToken } = req.query;
        
        if (!q) {
            return res.status(400).json({ error: 'Search query is required' });
        }
        
        const results = await gd.searchFiles(q, { 
            pageSize: parseInt(pageSize), 
            pageToken 
        });
        
        res.json({
            success: true,
            data: results,
            nextPageToken: results.nextPageToken
        });
    } catch (error) {
        console.error('Error searching files:', error);
        res.status(500).json({ error: 'Failed to search files', details: error.message });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error', details: err.message });
});

// Start server
app.listen(PORT, () => {
    console.log(`Google Drive API server running on port ${PORT}`);
    console.log(`Available endpoints:`);
    console.log(`  GET    /api/files - List files`);
    console.log(`  GET    /api/files/:fileId - Get file metadata`);
    console.log(`  GET    /api/files/:fileId/download - Download file`);
    console.log(`  POST   /api/files/upload - Upload file`);
    console.log(`  DELETE /api/files/:fileId - Delete file`);
    console.log(`  POST   /api/folders - Create folder`);
    console.log(`  PUT    /api/folders/:folderId/rename - Rename folder`);
    console.log(`  GET    /api/search - Search files`);
});

