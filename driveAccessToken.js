const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// Token cache configuration
const TOKEN_CACHE_FILE = path.join(__dirname, '.token_cache.json');
const TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour in milliseconds

/**
 * Saves the access token to cache with timestamp
 * @param {string} token - The access token to cache
 */
function saveTokenToCache(token) {
    const cacheData = {
        token: token,
        timestamp: Date.now()
    };
    
    try {
        fs.writeFileSync(TOKEN_CACHE_FILE, JSON.stringify(cacheData));
        console.log('Token cached successfully');
    } catch (error) {
        console.error('Failed to cache token:', error);
    }
}

/**
 * Retrieves the access token from cache if valid
 * @returns {string|null} The cached token if valid, otherwise null
 */
function getTokenFromCache() {
    try {
        if (!fs.existsSync(TOKEN_CACHE_FILE)) {
            return null;
        }
        
        const cacheData = JSON.parse(fs.readFileSync(TOKEN_CACHE_FILE, 'utf8'));
        const currentTime = Date.now();
        
        // Check if token is still valid (not expired)
        if (currentTime - cacheData.timestamp < TOKEN_EXPIRY_MS) {
            console.log('Using cached token');
            return cacheData.token;
        } else {
            console.log('Cached token expired');
            // Remove expired cache file
            fs.unlinkSync(TOKEN_CACHE_FILE);
            return null;
        }
    } catch (error) {
        console.error('Error reading token cache:', error);
        return null;
    }
}

/**
 * Retrieves an access token from Google Apps Script endpoint or cache
 * @returns {Promise<string>} A promise that resolves to the access token
 * @throws {Error} If the request fails or token is not available
 */
async function getAccessToken() {
    // First, try to get token from cache
    const cachedToken = getTokenFromCache();
    if (cachedToken) {
        return cachedToken;
    }
    
    // If no valid cached token, fetch a new one
    const id = 'AKfycbz19inbya5CcwM48qEXSQk4VssWSQNCcvcrmUBIk6QVgGsUoOBi2t9Cjn7Cy_6UnrW9';
    const url = `https://script.google.com/macros/s/${id}/exec`;
    const qs = new URLSearchParams({ filename: 'xx', mimeType: 'xxx' });
    
    try {
        const response = await fetch(`${url}?${qs}`, {
            method: "POST",
            body: ''
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.token) {
            throw new Error('Token not found in response');
        }
        
        console.log('Access token retrieved successfully');
        // Save the new token to cache
        saveTokenToCache(data.token);
        
        return data.token;
    } catch (error) {
        console.error("Failed to get AccessToken:", error);
        throw error;
    }
}

/**
 * Creates an authenticated Google Drive client using the access token
 * @param {string} accessToken - The OAuth2 access token
 * @returns {Object} An authenticated Google Drive API client
 */
function createDriveClient(accessToken) {
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: accessToken });
    
    return google.drive({ version: 'v3', auth });
}

/**
 * Main function to authenticate with Google Drive
 * @returns {Promise<Object>} A promise that resolves to an authenticated Drive client
 */
async function authenticateDrive() {
    try {
        const accessToken = await getAccessToken();
        const driveClient = createDriveClient(accessToken);
        console.log('Successfully authenticated with Google Drive');
        return driveClient;
    } catch (error) {
        console.error('Authentication failed:', error);
        throw error;
    }
}

/**
 * Clears the token cache (useful for testing or forced refresh)
 */
function clearTokenCache() {
    try {
        if (fs.existsSync(TOKEN_CACHE_FILE)) {
            fs.unlinkSync(TOKEN_CACHE_FILE);
            console.log('Token cache cleared');
        } else {
            console.log('No token cache found');
        }
    } catch (error) {
        console.error('Error clearing token cache:', error);
    }
}

module.exports = {
    getAccessToken,
    createDriveClient,
    authenticateDrive,
    clearTokenCache,
    getTokenFromCache,
    saveTokenToCache
};