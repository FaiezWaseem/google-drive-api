const { authenticateDrive } = require('./driveAccessToken');
const fs = require('fs');
const path = require('path');

/**
 * GoogleDrive class for handling CRUD operations with Google Drive API
 * Includes pagination support for listing files
 */
class GoogleDrive {
    constructor() {
        this.drive = null;
        this.authenticated = false;
    }

    /**
     * Authenticates with Google Drive API
     * @returns {Promise<void>}
     */
    async authenticate() {
        try {
            this.drive = await authenticateDrive();
            this.authenticated = true;
            console.log('GoogleDrive class authenticated successfully');
        } catch (error) {
            console.error('GoogleDrive authentication failed:', error);
            throw error;
        }
    }

    /**
     * Ensures the client is authenticated before making API calls
     * @private
     */
    _ensureAuthenticated() {
        if (!this.authenticated || !this.drive) {
            throw new Error('GoogleDrive is not authenticated. Call authenticate() first.');
        }
    }

    /**
     * Lists files from Google Drive with pagination support
     * @param {Object} options - Configuration options
     * @param {number} [options.pageSize=10] - Number of files to retrieve per page
     * @param {string} [options.pageToken] - Token for retrieving next page
     * @param {string} [options.query] - Search query to filter files
     * @param {string} [options.fields] - Fields to return for each file
     * @param {string} [options.folderId] - ID of folder to list files from (root if not specified)
     * @returns {Promise<Object>} Object containing files array and nextPageToken
     */
    async listFiles(options = {}) {
        this._ensureAuthenticated();
        
        const {
            pageSize = 10,
            pageToken,
            query,
            fields = 'nextPageToken, files(id, name, mimeType, size, createdTime, modifiedTime, parents)',
            folderId
        } = options;

        try {
            let q = '';
            if (folderId) {
                q = `'${folderId}' in parents`;
            }
            
            if (query) {
                q = q ? `(${q}) and (${query})` : query;
            }

            const params = {
                pageSize,
                fields,
                q
            };

            if (pageToken) {
                params.pageToken = pageToken;
            }

            const response = await this.drive.files.list(params);
            
            return {
                files: response.data.files || [],
                nextPageToken: response.data.nextPageToken
            };
        } catch (error) {
            console.error('Error listing files:', error);
            throw error;
        }
    }

    /**
     * Retrieves all files using pagination (handles multiple pages automatically)
     * @param {Object} options - Configuration options (same as listFiles)
     * @returns {Promise<Array>} Array of all files
     */
    async getAllFiles(options = {}) {
        this._ensureAuthenticated();
        
        const allFiles = [];
        let pageToken = null;
        
        do {
            const result = await this.listFiles({ ...options, pageToken });
            allFiles.push(...result.files);
            pageToken = result.nextPageToken;
        } while (pageToken);
        
        return allFiles;
    }

    /**
     * Gets file metadata by ID
     * @param {string} fileId - The ID of the file
     * @param {string} [fields] - Fields to return
     * @returns {Promise<Object>} File metadata
     */
    async getFile(fileId, fields = 'id, name, mimeType, size, createdTime, modifiedTime, parents') {
        this._ensureAuthenticated();
        
        try {
            const response = await this.drive.files.get({
                fileId,
                fields
            });
            
            return response.data;
        } catch (error) {
            console.error(`Error getting file ${fileId}:`, error);
            throw error;
        }
    }

    /**
     * Downloads a file from Google Drive
     * @param {string} fileId - The ID of the file to download
     * @param {string} [destinationPath] - Local path to save the file (optional)
     * @returns {Promise<Buffer|string>} File content as buffer or saved path
     */
    async downloadFile(fileId, destinationPath) {
        this._ensureAuthenticated();
        
        try {
            // Get file metadata to determine filename
            const fileMetadata = await this.getFile(fileId, 'name, mimeType');
            
            // Handle Google Workspace files differently
            if (fileMetadata.mimeType.includes('google-apps')) {
                return await this._exportGoogleWorkspaceFile(fileId, fileMetadata, destinationPath);
            }
            
            // Download regular files
            const response = await this.drive.files.get({
                fileId,
                alt: 'media'
            }, {
                responseType: 'arraybuffer'
            });
            
            const buffer = Buffer.from(response.data);
            
            if (destinationPath) {
                // Ensure directory exists
                const dir = path.dirname(destinationPath);
                if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                }
                
                fs.writeFileSync(destinationPath, buffer);
                console.log(`File downloaded to: ${destinationPath}`);
                return destinationPath;
            }
            
            return buffer;
        } catch (error) {
            console.error(`Error downloading file ${fileId}:`, error);
            throw error;
        }
    }

    /**
     * Exports Google Workspace files (Docs, Sheets, Slides) to downloadable format
     * @private
     */
    async _exportGoogleWorkspaceFile(fileId, fileMetadata, destinationPath) {
        const mimeTypeMap = {
            'application/vnd.google-apps.document': 'application/pdf',
            'application/vnd.google-apps.spreadsheet': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.google-apps.presentation': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        };
        
        const exportMimeType = mimeTypeMap[fileMetadata.mimeType];
        if (!exportMimeType) {
            throw new Error(`Unsupported Google Workspace file type: ${fileMetadata.mimeType}`);
        }
        
        const response = await this.drive.files.export({
            fileId,
            mimeType: exportMimeType
        }, {
            responseType: 'arraybuffer'
        });
        
        const buffer = Buffer.from(response.data);
        
        if (destinationPath) {
            // Ensure directory exists
            const dir = path.dirname(destinationPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            
            fs.writeFileSync(destinationPath, buffer);
            console.log(`File exported to: ${destinationPath}`);
            return destinationPath;
        }
        
        return buffer;
    }

    /**
     * Uploads a file to Google Drive
     * @param {string} filePath - Local path of the file to upload
     * @param {Object} options - Upload options
     * @param {string} [options.folderId] - ID of folder to upload to (root if not specified)
     * @param {string} [options.name] - Custom name for the file (uses original filename if not specified)
     * @returns {Promise<Object>} Uploaded file metadata
     */
    async uploadFile(filePath, options = {}) {
        this._ensureAuthenticated();
        
        const { folderId, name } = options;
        
        try {
            if (!fs.existsSync(filePath)) {
                throw new Error(`File not found: ${filePath}`);
            }
            
            const fileName = name || path.basename(filePath);
            const fileMetadata = {
                name: fileName
            };
            
            if (folderId) {
                fileMetadata.parents = [folderId];
            }
            
            const media = {
                mimeType: 'application/octet-stream',
                body: fs.createReadStream(filePath)
            };
            
            const response = await this.drive.files.create({
                resource: fileMetadata,
                media: media,
                fields: 'id, name, mimeType, size, createdTime, modifiedTime, parents'
            });
            
            console.log(`File uploaded successfully: ${fileName} (ID: ${response.data.id})`);
            return response.data;
        } catch (error) {
            console.error(`Error uploading file ${filePath}:`, error);
            throw error;
        }
    }

    /**
     * Updates file metadata
     * @param {string} fileId - The ID of the file to update
     * @param {Object} metadata - Metadata to update
     * @returns {Promise<Object>} Updated file metadata
     */
    async updateFile(fileId, metadata) {
        this._ensureAuthenticated();
        
        try {
            const response = await this.drive.files.update({
                fileId,
                resource: metadata,
                fields: 'id, name, mimeType, size, createdTime, modifiedTime, parents'
            });
            
            console.log(`File updated successfully: ${fileId}`);
            return response.data;
        } catch (error) {
            console.error(`Error updating file ${fileId}:`, error);
            throw error;
        }
    }

    /**
     * Deletes a file from Google Drive
     * @param {string} fileId - The ID of the file to delete
     * @returns {Promise<void>}
     */
    async deleteFile(fileId) {
        this._ensureAuthenticated();
        
        try {
            await this.drive.files.delete({
                fileId
            });
            
            console.log(`File deleted successfully: ${fileId}`);
        } catch (error) {
            console.error(`Error deleting file ${fileId}:`, error);
            throw error;
        }
    }

    /**
     * Searches for files by name or other criteria
     * @param {string} query - Search query
     * @param {Object} options - Search options (same as listFiles)
     * @returns {Promise<Object>} Object containing files array and nextPageToken
     */
    async searchFiles(query, options = {}) {
        return this.listFiles({ ...options, query });
    }

    /**
     * Creates a folder in Google Drive
     * @param {string} name - Name of the folder
     * @param {string} [parentFolderId] - ID of parent folder (root if not specified)
     * @returns {Promise<Object>} Created folder metadata
     */
    async createFolder(name, parentFolderId) {
        this._ensureAuthenticated();
        
        try {
            const fileMetadata = {
                name: name,
                mimeType: 'application/vnd.google-apps.folder'
            };
            
            if (parentFolderId) {
                fileMetadata.parents = [parentFolderId];
            }
            
            const response = await this.drive.files.create({
                resource: fileMetadata,
                fields: 'id, name, mimeType, createdTime, parents'
            });
            
            console.log(`Folder created successfully: ${name} (ID: ${response.data.id})`);
            return response.data;
        } catch (error) {
            console.error(`Error creating folder ${name}:`, error);
            throw error;
        }
    }

    /**
     * Renames an existing folder in Google Drive
     * @param {string} folderId - The ID of the folder to rename
     * @param {string} newName - The new name for the folder
     * @returns {Promise<Object>} Updated folder metadata
     */
    async renameFolder(folderId, newName) {
        this._ensureAuthenticated();
        
        try {
            const response = await this.drive.files.update({
                fileId: folderId,
                resource: { name: newName },
                fields: 'id, name, mimeType, createdTime, modifiedTime, parents'
            });
            
            console.log(`Folder renamed successfully: ${newName} (ID: ${response.data.id})`);
            return response.data;
        } catch (error) {
            console.error(`Error renaming folder ${folderId}:`, error);
            throw error;
        }
    }
}

module.exports = GoogleDrive;