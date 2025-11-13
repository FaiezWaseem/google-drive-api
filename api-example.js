/**
 * Example usage of the Google Drive API endpoints
 * Demonstrates how to interact with the Express server
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Base URL for the API
const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Helper function to make API requests
 * @param {string} method - HTTP method
 * @param {string} endpoint - API endpoint
 * @param {Object} data - Request data
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} API response
 */
async function makeRequest(method, endpoint, data = null, params = null) {
    try {
        const config = {
            method,
            url: `${API_BASE_URL}${endpoint}`,
            params,
            data,
            headers: {}
        };

        // Handle file uploads
        if (data && data instanceof FormData) {
            config.headers = { ...config.headers, ...data.getHeaders() };
        }

        const response = await axios(config);
        return response.data;
    } catch (error) {
        if (error.response) {
            console.error(`Error ${error.response.status}:`, error.response.data);
            throw error.response.data;
        } else {
            console.error('Request error:', error.message);
            throw error;
        }
    }
}

/**
 * Example function to demonstrate API usage
 */
async function runApiExample() {
    try {
        console.log('=== Google Drive API Example ===\n');

        // 1. List files
        console.log('1. Listing files...');
        const filesResponse = await makeRequest('GET', '/files', null, { pageSize: 5 });
        console.log(`Found ${filesResponse.data.files.length} files:`);
        filesResponse.data.files.forEach((file, index) => {
            console.log(`${index + 1}. ${file.name} (${file.mimeType})`);
        });
        console.log('');

        // 2. Create a folder
        console.log('2. Creating a folder...');
        const folderResponse = await makeRequest('POST', '/folders', {
            name: 'API Test Folder',
            parentFolderId: null // Root folder
        });
        console.log(`Created folder: ${folderResponse.data.name} (ID: ${folderResponse.data.id})`);
        const folderId = folderResponse.data.id;
        console.log('');

        // 3. Rename the folder
        console.log('3. Renaming the folder...');
        const renameResponse = await makeRequest('PUT', `/folders/${folderId}/rename`, {
            newName: 'API Test Folder (Renamed)'
        });
        console.log(`Renamed folder to: ${renameResponse.data.name}`);
        console.log('');

        // 4. Search for files
        console.log('4. Searching for files...');
        const searchResponse = await makeRequest('GET', '/search', null, { 
            q: 'name contains ".txt"',
            pageSize: 5
        });
        console.log(`Found ${searchResponse.data.files.length} text files:`);
        searchResponse.data.files.forEach((file, index) => {
            console.log(`${index + 1}. ${file.name}`);
        });
        console.log('');

        // 5. Upload a file (create a test file first)
        console.log('5. Uploading a test file...');
        const testFilePath = path.join(__dirname, 'test-upload.txt');
        fs.writeFileSync(testFilePath, 'This is a test file uploaded via the API.');
        
        const form = new FormData();
        form.append('file', fs.createReadStream(testFilePath));
        form.append('folderId', folderId);
        form.append('description', 'Test file uploaded via API');

        const uploadResponse = await axios.post(`${API_BASE_URL}/files/upload`, form, {
            headers: form.getHeaders()
        });
        
        console.log(`Uploaded file: ${uploadResponse.data.data.name} (ID: ${uploadResponse.data.data.id})`);
        const uploadedFileId = uploadResponse.data.data.id;
        console.log('');

        // 6. Get file metadata
        console.log('6. Getting file metadata...');
        const fileMetadataResponse = await makeRequest('GET', `/files/${uploadedFileId}`);
        console.log(`File name: ${fileMetadataResponse.data.name}`);
        console.log(`File size: ${fileMetadataResponse.data.size} bytes`);
        console.log(`Created time: ${fileMetadataResponse.data.createdTime}`);
        console.log('');

        // 7. Download the file
        console.log('7. Downloading the file...');
        const downloadUrl = `${API_BASE_URL}/files/${uploadedFileId}/download`;
        const downloadResponse = await axios({
            method: 'GET',
            url: downloadUrl,
            responseType: 'stream'
        });

        const downloadPath = path.join(__dirname, 'downloads', 'downloaded-test.txt');
        
        // Ensure downloads directory exists
        if (!fs.existsSync(path.join(__dirname, 'downloads'))) {
            fs.mkdirSync(path.join(__dirname, 'downloads'));
        }

        const writer = fs.createWriteStream(downloadPath);
        downloadResponse.data.pipe(writer);

        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });

        console.log(`File downloaded to: ${downloadPath}`);
        console.log('');

        // 8. Delete the uploaded file
        console.log('8. Deleting the uploaded file...');
        await makeRequest('DELETE', `/files/${uploadedFileId}`);
        console.log('File deleted successfully');
        console.log('');

        // Clean up test files
        fs.unlinkSync(testFilePath);
        if (fs.existsSync(downloadPath)) {
            fs.unlinkSync(downloadPath);
        }

        console.log('=== API Example Completed Successfully ===');

    } catch (error) {
        console.error('Error in API example:', error);
    }
}

// Check if server is running before running the example
async function checkServerAndRunExample() {
    try {
        console.log('Checking if server is running...');
        await axios.get(`${API_BASE_URL}/files`, { params: { pageSize: 1 } });
        console.log('Server is running. Starting API example...\n');
        await runApiExample();
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            console.error('Server is not running. Please start the server with: node server.js');
        } else {
            console.error('Error checking server:', error.message);
        }
    }
}

// Run the example
checkServerAndRunExample();