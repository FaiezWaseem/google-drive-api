const fs = require('fs');
const path = require('path');

/**
 * Utility class for converting JSON data to CSV format
 */
class JsonToCsvConverter {
    /**
     * Converts an array of JSON objects to CSV string
     * @param {Array} jsonData - Array of JSON objects to convert
     * @param {Object} options - Conversion options
     * @param {boolean} [options.includeHeaders=true] - Whether to include headers in the CSV
     * @param {string} [options.delimiter=','] - Delimiter to use in CSV
     * @param {boolean} [options.flattenNestedObjects=true] - Whether to flatten nested objects
     * @param {string} [options.nestedDelimiter='.'] - Delimiter for nested object keys
     * @param {string} [options.arrayDelimiter=';'] - Delimiter for array values
     * @returns {string} CSV string
     */
    static convertToJson(jsonData, options = {}) {
        const {
            includeHeaders = true,
            delimiter = ',',
            flattenNestedObjects = true,
            nestedDelimiter = '.',
            arrayDelimiter = ';'
        } = options;

        if (!Array.isArray(jsonData) || jsonData.length === 0) {
            return '';
        }

        // Process the data based on options
        const processedData = jsonData.map(item => {
            if (flattenNestedObjects) {
                return this._flattenObject(item, nestedDelimiter, arrayDelimiter);
            }
            return item;
        });

        // Get all unique keys from all objects
        const allKeys = this._getAllKeys(processedData);

        // Build CSV rows
        let csv = '';

        // Add headers if requested
        if (includeHeaders) {
            csv += allKeys.join(delimiter) + '\n';
        }

        // Add data rows
        processedData.forEach(item => {
            const row = allKeys.map(key => {
                const value = item[key];
                if (value === undefined || value === null) {
                    return '';
                }
                
                // Convert to string and escape if needed
                const stringValue = String(value);
                
                // Check if value contains delimiter, quotes, or newlines
                if (stringValue.includes(delimiter) || stringValue.includes('"') || stringValue.includes('\n')) {
                    // Escape quotes by doubling them and wrap in quotes
                    return `"${stringValue.replace(/"/g, '""')}"`;
                }
                
                return stringValue;
            });
            
            csv += row.join(delimiter) + '\n';
        });

        return csv;
    }

    /**
     * Converts JSON array to CSV and saves to file
     * @param {Array} jsonData - Array of JSON objects to convert
     * @param {string} filePath - Path to save the CSV file
     * @param {Object} options - Conversion options (same as convertToJson)
     * @returns {Promise<void>}
     */
    static async convertToJsonFile(jsonData, filePath, options = {}) {
        try {
            const csv = this.convertToJson(jsonData, options);
            
            // Ensure directory exists
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            
            await fs.promises.writeFile(filePath, csv, 'utf8');
            console.log(`CSV file saved to: ${filePath}`);
        } catch (error) {
            console.error(`Error saving CSV file: ${error.message}`);
            throw error;
        }
    }

    /**
     * Flattens a nested object into a single-level object
     * @private
     * @param {Object} obj - Object to flatten
     * @param {string} nestedDelimiter - Delimiter for nested keys
     * @param {string} arrayDelimiter - Delimiter for array values
     * @param {string} prefix - Prefix for nested keys (used internally)
     * @returns {Object} Flattened object
     */
    static _flattenObject(obj, nestedDelimiter = '.', arrayDelimiter = ';', prefix = '') {
        const flattened = {};

        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const newKey = prefix ? `${prefix}${nestedDelimiter}${key}` : key;
                const value = obj[key];

                if (value === null || value === undefined) {
                    flattened[newKey] = '';
                } else if (Array.isArray(value)) {
                    // Convert arrays to string with delimiter
                    flattened[newKey] = value.map(item => {
                        if (typeof item === 'object' && item !== null) {
                            return JSON.stringify(item);
                        }
                        return String(item);
                    }).join(arrayDelimiter);
                } else if (typeof value === 'object' && value.constructor === Object) {
                    // Recursively flatten nested objects
                    const nestedFlattened = this._flattenObject(value, nestedDelimiter, arrayDelimiter, newKey);
                    Object.assign(flattened, nestedFlattened);
                } else {
                    flattened[newKey] = value;
                }
            }
        }

        return flattened;
    }

    /**
     * Gets all unique keys from an array of objects
     * @private
     * @param {Array} objects - Array of objects
     * @returns {Array} Array of unique keys
     */
    static _getAllKeys(objects) {
        const keySet = new Set();
        
        objects.forEach(obj => {
            Object.keys(obj).forEach(key => {
                keySet.add(key);
            });
        });
        
        return Array.from(keySet);
    }

    /**
     * Converts a CSV string back to JSON array
     * @param {string} csvString - CSV string to convert
     * @param {Object} options - Conversion options
     * @param {boolean} [options.hasHeaders=true] - Whether the CSV has headers
     * @param {string} [options.delimiter=','] - Delimiter used in CSV
     * @returns {Array} Array of JSON objects
     */
    static csvToJson(csvString, options = {}) {
        const {
            hasHeaders = true,
            delimiter = ','
        } = options;

        if (!csvString || csvString.trim() === '') {
            return [];
        }

        // Split into lines and filter out empty lines
        const lines = csvString.split('\n').filter(line => line.trim() !== '');
        
        if (lines.length === 0) {
            return [];
        }

        let headers = [];
        let dataLines = lines;

        // Extract headers if present
        if (hasHeaders) {
            headers = this._parseCsvLine(lines[0], delimiter);
            dataLines = lines.slice(1);
        } else {
            // Generate generic headers if none exist
            const firstLine = this._parseCsvLine(lines[0], delimiter);
            headers = firstLine.map((_, index) => `column${index + 1}`);
        }

        // Parse data lines
        return dataLines.map(line => {
            const values = this._parseCsvLine(line, delimiter);
            const obj = {};
            
            headers.forEach((header, index) => {
                obj[header] = values[index] || '';
            });
            
            return obj;
        });
    }

    /**
     * Parses a CSV line handling quoted fields
     * @private
     * @param {string} line - CSV line to parse
     * @param {string} delimiter - Delimiter used in CSV
     * @returns {Array} Array of values
     */
    static _parseCsvLine(line, delimiter) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    // Escaped quote
                    current += '"';
                    i++; // Skip the next quote
                } else {
                    // Toggle quote state
                    inQuotes = !inQuotes;
                }
            } else if (char === delimiter && !inQuotes) {
                // Field delimiter
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        
        // Add the last field
        result.push(current);
        
        return result;
    }
}

module.exports = JsonToCsvConverter;