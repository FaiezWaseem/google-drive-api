# GoogleDrive Class Documentation

The `GoogleDrive` class provides a comprehensive interface for interacting with Google Drive API, including CRUD operations, pagination support, and file management capabilities.

## Table of Contents

1. [Installation](#installation)
2. [Initialization](#initialization)
3. [Authentication](#authentication)
4. [Methods](#methods)
   - [File Operations](#file-operations)
   - [Folder Operations](#folder-operations)
   - [Search and Pagination](#search-and-pagination)
5. [Usage Examples](#usage-examples)
6. [Error Handling](#error-handling)
7. [Troubleshooting](#troubleshooting)

## Installation

Make sure you have the required dependencies installed:

```bash
npm install googleapis google-auth-library
```

## Initialization

```javascript
const GoogleDrive = require('./GoogleDrive');

// Create a new instance
const gd = new GoogleDrive();
```

## Authentication

Before using any methods, you must authenticate with Google Drive:

```javascript
try {
    await gd.authenticate();
    console.log('Successfully authenticated with Google Drive');
} catch (error) {
    console.error('Authentication failed:', error);
}
```

The authentication uses the token caching system from `driveAccessToken.js`, which stores tokens for 1 hour to reduce API calls.

## Methods

### File Operations

#### `uploadFile(filePath, options)`

Uploads a file to Google Drive.

**Parameters:**
- `filePath` (string): Local path of the file to upload
- `options` (object, optional):
  - `folderId` (string): ID of the folder to upload to (root if not specified)
  - `name` (string): Custom name for the file (uses original filename if not specified)

**Returns:** Promise<Object> - Uploaded file metadata

**Example:**
```javascript
// Upload to root folder
const uploadedFile = await gd.uploadFile('./document.pdf');

// Upload to specific folder with custom name
const uploadedFile = await gd.uploadFile('./document.pdf', {
    folderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
    name: 'My Document.pdf'
});
```

#### `downloadFile(fileId, destinationPath)`

Downloads a file from Google Drive.

**Parameters:**
- `fileId` (string): The ID of the file to download
- `destinationPath` (string, optional): Local path to save the file

**Returns:** Promise<Buffer|string> - File content as buffer or saved path

**Example:**
```javascript
// Download to memory (buffer)
const fileBuffer = await gd.downloadFile('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');

// Download to file
const savedPath = await gd.downloadFile('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', './downloads/myfile.pdf');
```

#### `getFile(fileId, fields)`

Retrieves file metadata by ID.

**Parameters:**
- `fileId` (string): The ID of the file
- `fields` (string, optional): Fields to return (default: 'id, name, mimeType, size, createdTime, modifiedTime, parents')

**Returns:** Promise<Object> - File metadata

**Example:**
```javascript
const fileDetails = await gd.getFile('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
console.log(`File name: ${fileDetails.name}, Size: ${fileDetails.size} bytes`);
```

#### `updateFile(fileId, metadata)`

Updates file metadata.

**Parameters:**
- `fileId` (string): The ID of the file to update
- `metadata` (object): Metadata to update

**Returns:** Promise<Object> - Updated file metadata

**Example:**
```javascript
const updatedFile = await gd.updateFile('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', {
    name: 'New Document Name.pdf',
    description: 'Updated document'
});
```

#### `deleteFile(fileId)`

Deletes a file from Google Drive.

**Parameters:**
- `fileId` (string): The ID of the file to delete

**Returns:** Promise<void>

**Example:**
```javascript
await gd.deleteFile('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
console.log('File deleted successfully');
```

### Folder Operations

#### `createFolder(name, parentFolderId)`

Creates a folder in Google Drive.

**Parameters:**
- `name` (string): Name of the folder
- `parentFolderId` (string, optional): ID of parent folder (root if not specified)

**Returns:** Promise<Object> - Created folder metadata

**Example:**
```javascript
// Create in root
const newFolder = await gd.createFolder('My New Folder');

// Create in specific folder
const subFolder = await gd.createFolder('Sub Folder', '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
```

#### `renameFolder(folderId, newName)`

Renames an existing folder in Google Drive.

**Parameters:**
- `folderId` (string): The ID of the folder to rename
- `newName` (string): The new name for the folder

**Returns:** Promise<Object> - Updated folder metadata

**Example:**
```javascript
// Rename a folder
const renamedFolder = await gd.renameFolder('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', 'New Folder Name');
console.log(`Folder renamed to: ${renamedFolder.name}`);
```

### Search and Pagination

#### `listFiles(options)`

Lists files from Google Drive with pagination support.

**Parameters:**
- `options` (object, optional):
  - `pageSize` (number): Number of files to retrieve per page (default: 10)
  - `pageToken` (string): Token for retrieving next page
  - `query` (string): Search query to filter files
  - `fields` (string): Fields to return for each file
  - `folderId` (string): ID of folder to list files from (root if not specified)

**Returns:** Promise<Object> - Object containing files array and nextPageToken

**Example:**
```javascript
// List first page of files
const firstPage = await gd.listFiles({ pageSize: 5 });

// List files from specific folder
const folderFiles = await gd.listFiles({
    folderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
    pageSize: 20
});

// Get next page
if (firstPage.nextPageToken) {
    const secondPage = await gd.listFiles({
        pageSize: 5,
        pageToken: firstPage.nextPageToken
    });
}
```

#### `getAllFiles(options)`

Retrieves all files using pagination (handles multiple pages automatically).

**Parameters:**
- `options` (object, optional): Same options as listFiles

**Returns:** Promise<Array> - Array of all files

**Example:**
```javascript
// Get all files (handles pagination automatically)
const allFiles = await gd.getAllFiles({ pageSize: 50 });
console.log(`Total files: ${allFiles.length}`);
```

#### `searchFiles(query, options)`

Searches for files by name or other criteria.

**Parameters:**
- `query` (string): Search query
- `options` (object, optional): Same options as listFiles

**Returns:** Promise<Object> - Object containing files array and nextPageToken

**Example:**
```javascript
// Search for PDF files
const pdfFiles = await gd.searchFiles('mimeType contains "application/pdf"');

// Search for files with specific name
const namedFiles = await gd.searchFiles('name contains "report"');

// Search in specific folder
const folderSearch = await gd.searchFiles('name contains "image"', {
    folderId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'
});
```

## Usage Examples

### Basic Workflow

```javascript
const GoogleDrive = require('./GoogleDrive');

async function example() {
    // Initialize and authenticate
    const gd = new GoogleDrive();
    await gd.authenticate();
    
    // List files
    const files = await gd.listFiles({ pageSize: 10 });
    console.log('Files:', files.files);
    
    // Upload a file
    const uploadedFile = await gd.uploadFile('./local-file.txt', {
        name: 'My Uploaded File.txt'
    });
    
    // Download the uploaded file
    await gd.downloadFile(uploadedFile.id, './downloaded-file.txt');
    
    // Delete the file
    await gd.deleteFile(uploadedFile.id);
}

example().catch(console.error);
```

### Working with Folders

```javascript
async function folderExample() {
    const gd = new GoogleDrive();
    await gd.authenticate();
    
    // Create a folder
    const folder = await gd.createFolder('My Project Files');
    
    // Upload files to the folder
    await gd.uploadFile('./doc1.pdf', { folderId: folder.id });
    await gd.uploadFile('./doc2.pdf', { folderId: folder.id });
    
    // List files in the folder
    const folderFiles = await gd.listFiles({ folderId: folder.id });
    console.log('Files in folder:', folderFiles.files);
    
    // Rename the folder
    const renamedFolder = await gd.renameFolder(folder.id, 'Renamed Project Files');
    console.log(`Folder renamed to: ${renamedFolder.name}`);
}
```

### Pagination Example

```javascript
async function paginationExample() {
    const gd = new GoogleDrive();
    await gd.authenticate();
    
    // Manual pagination
    let pageToken = null;
    let allFiles = [];
    
    do {
        const result = await gd.listFiles({ 
            pageSize: 10, 
            pageToken 
        });
        
        allFiles.push(...result.files);
        pageToken = result.nextPageToken;
        
        console.log(`Retrieved ${result.files.length} files`);
    } while (pageToken);
    
    console.log(`Total files retrieved: ${allFiles.length}`);
    
    // Or use the automatic pagination method
    const allFilesAuto = await gd.getAllFiles({ pageSize: 10 });
    console.log(`Total files (auto): ${allFilesAuto.length}`);
}
```

### Search Examples

```javascript
async function searchExample() {
    const gd = new GoogleDrive();
    await gd.authenticate();
    
    // Search by file type
    const images = await gd.searchFiles('mimeType contains "image/"');
    console.log(`Found ${images.files.length} images`);
    
    // Search by name
    const reports = await gd.searchFiles('name contains "report"');
    console.log(`Found ${reports.files.length} reports`);
    
    // Search by date modified
    const recentFiles = await gd.searchFiles('modifiedTime > "2023-01-01"');
    console.log(`Found ${recentFiles.files.length} recent files`);
    
    // Complex search
    const complexSearch = await gd.searchFiles(
        'name contains "invoice" and mimeType contains "application/pdf"'
    );
    console.log(`Found ${complexSearch.files.length} PDF invoices`);
}
```

## Error Handling

All methods throw errors that should be caught and handled:

```javascript
try {
    const files = await gd.listFiles();
    // Process files
} catch (error) {
    if (error.message.includes('not authenticated')) {
        console.error('Please authenticate first');
    } else if (error.message.includes('File not found')) {
        console.error('The requested file does not exist');
    } else {
        console.error('An error occurred:', error.message);
    }
}
```

Common error types:
- Authentication errors: Occur when not authenticated or token expired
- File not found: When trying to access a non-existent file
- Permission denied: When trying to access files without proper permissions
- Network errors: Connection issues with Google Drive API

## Troubleshooting

### Authentication Issues

1. **Token not working**: Clear the token cache
   ```javascript
   const { clearTokenCache } = require('./driveAccessToken');
   clearTokenCache();
   ```

2. **Permission errors**: Ensure your Google Apps Script has the correct scopes and your Google account has access to the files.

### File Upload Issues

1. **File not found**: Verify the file path is correct
   ```javascript
   const fs = require('fs');
   if (!fs.existsSync(filePath)) {
       console.error('File does not exist:', filePath);
   }
   ```

2. **Large files**: For very large files, consider implementing resumable uploads

### Performance Tips

1. **Use pagination**: For large numbers of files, use pagination instead of retrieving all at once
2. **Specify fields**: Only request the fields you need to reduce response size
   ```javascript
   const files = await gd.listFiles({
       fields: 'files(id, name)' // Only get ID and name
   });
   ```

3. **Reuse instance**: Create one GoogleDrive instance and reuse it for multiple operations

### Google Workspace Files

Google Workspace files (Docs, Sheets, Slides) are handled differently:
- They are exported to standard formats when downloaded
- Supported export formats:
  - Docs → PDF
  - Sheets → Excel (.xlsx)
  - Slides → PowerPoint (.pptx)

```javascript
// Download a Google Doc as PDF
const docBuffer = await gd.downloadFile('doc-id', './exported-doc.pdf');
```