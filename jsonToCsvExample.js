const JsonToCsvConverter = require('./jsonToCsv');
const GoogleDrive = require('./GoogleDrive');

/**
 * Example demonstrating JsonToCsvConverter usage
 */
async function jsonToCsvExample() {
    // Example 1: Basic JSON to CSV conversion
    console.log('--- Example 1: Basic JSON to CSV conversion ---');
    const simpleData = [
        { id: 1, name: 'John Doe', age: 30, city: 'New York' },
        { id: 2, name: 'Jane Smith', age: 25, city: 'Los Angeles' },
        { id: 3, name: 'Bob Johnson', age: 35, city: 'Chicago' }
    ];
    
    const simpleCsv = JsonToCsvConverter.convertToJson(simpleData);
    console.log('Simple CSV:');
    console.log(simpleCsv);
    
    // Example 2: JSON with nested objects
    console.log('\n--- Example 2: JSON with nested objects ---');
    const nestedData = [
        { 
            id: 1, 
            name: 'John Doe', 
            contact: { 
                email: 'john@example.com', 
                phone: '123-456-7890' 
            },
            address: {
                street: '123 Main St',
                city: 'New York',
                zip: '10001'
            }
        },
        { 
            id: 2, 
            name: 'Jane Smith', 
            contact: { 
                email: 'jane@example.com', 
                phone: '098-765-4321' 
            },
            address: {
                street: '456 Oak Ave',
                city: 'Los Angeles',
                zip: '90001'
            }
        }
    ];
    
    const nestedCsv = JsonToCsvConverter.convertToJson(nestedData);
    console.log('Nested CSV:');
    console.log(nestedCsv);
    
    // Example 3: JSON with arrays
    console.log('\n--- Example 3: JSON with arrays ---');
    const arrayData = [
        { 
            id: 1, 
            name: 'John Doe', 
            hobbies: ['reading', 'swimming', 'coding'],
            skills: ['JavaScript', 'Python', 'SQL']
        },
        { 
            id: 2, 
            name: 'Jane Smith', 
            hobbies: ['painting', 'hiking'],
            skills: ['Java', 'C++', 'HTML']
        }
    ];
    
    const arrayCsv = JsonToCsvConverter.convertToJson(arrayData);
    console.log('Array CSV:');
    console.log(arrayCsv);
    
    // Example 4: Custom options
    console.log('\n--- Example 4: Custom options ---');
    const customCsv = JsonToCsvConverter.convertToJson(simpleData, {
        delimiter: ';',
        includeHeaders: false
    });
    console.log('Custom CSV (semicolon delimiter, no headers):');
    console.log(customCsv);
    
    // Example 5: Save to file
    console.log('\n--- Example 5: Save to file ---');
    await JsonToCsvConverter.convertToJsonFile(simpleData, './output/simple-data.csv');
    await JsonToCsvConverter.convertToJsonFile(nestedData, './output/nested-data.csv');
    await JsonToCsvConverter.convertToJsonFile(arrayData, './output/array-data.csv');
    
    // Example 6: CSV back to JSON
    console.log('\n--- Example 6: CSV back to JSON ---');
    const backToJson = JsonToCsvConverter.csvToJson(simpleCsv);
    console.log('Converted back to JSON:');
    console.log(JSON.stringify(backToJson, null, 2));
}

/**
 * Example using JsonToCsvConverter with GoogleDrive
 */
async function googleDriveCsvExample() {
    console.log('\n--- Google Drive CSV Example ---');
    
    const gd = new GoogleDrive();
    await gd.authenticate();
    
    try {
        // Get files from Google Drive
        const files = await gd.getAllFiles({ pageSize: 10 });
        
        // Convert to CSV
        const csvData = JsonToCsvConverter.convertToJson(files, {
            delimiter: ',',
            flattenNestedObjects: true
        });
        
        // Save to local file
        await JsonToCsvConverter.convertToJsonFile(files, './output/google-drive-files.csv');
        
        // Upload CSV to Google Drive
        const csvFilePath = './output/google-drive-files.csv';
        const uploadedFile = await gd.uploadFile(csvFilePath, {
            name: 'Google Drive Files.csv'
        });
        
        console.log(`CSV uploaded to Google Drive: ${uploadedFile.name} (ID: ${uploadedFile.id})`);
    } catch (error) {
        console.error('Error in Google Drive CSV example:', error);
    }
}

/**
 * Example with complex nested data
 */
async function complexDataExample() {
    console.log('\n--- Complex Data Example ---');
    
    const complexData = [
        {
            id: 1,
            user: {
                name: 'John Doe',
                email: 'john@example.com',
                profile: {
                    age: 30,
                    preferences: {
                        theme: 'dark',
                        notifications: true
                    }
                }
            },
            orders: [
                { id: 'ORD001', amount: 99.99, items: ['Item A', 'Item B'] },
                { id: 'ORD002', amount: 49.99, items: ['Item C'] }
            ],
            tags: ['premium', 'active']
        },
        {
            id: 2,
            user: {
                name: 'Jane Smith',
                email: 'jane@example.com',
                profile: {
                    age: 25,
                    preferences: {
                        theme: 'light',
                        notifications: false
                    }
                }
            },
            orders: [
                { id: 'ORD003', amount: 149.99, items: ['Item D', 'Item E', 'Item F'] }
            ],
            tags: ['standard', 'new']
        }
    ];
    
    const complexCsv = JsonToCsvConverter.convertToJson(complexData, {
        nestedDelimiter: '_',
        arrayDelimiter: '|'
    });
    
    console.log('Complex CSV:');
    console.log(complexCsv);
    
    // Save to file
    await JsonToCsvConverter.convertToJsonFile(complexData, './output/complex-data.csv', {
        nestedDelimiter: '_',
        arrayDelimiter: '|'
    });
}

// Run all examples
async function runAllExamples() {
    try {
        await jsonToCsvExample();
        await googleDriveCsvExample();
        await complexDataExample();
        console.log('\nAll examples completed successfully!');
    } catch (error) {
        console.error('Error running examples:', error);
    }
}

runAllExamples();