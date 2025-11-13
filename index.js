const GoogleDrive = require('./GoogleDrive');
const JsonToCsvConverter = require('./jsonToCsv');
const fs = require('fs');
/**
 * Example function to demonstrate GoogleDrive class functionality
 */
async function main() {
    // Create a new GoogleDrive instance
    const gd = new GoogleDrive();
    
    try {
        // Authenticate with Google Drive
        console.log('Authenticating with Google Drive...');
        await gd.authenticate();
        

        // const firstPage = await gd.listFiles({ pageSize: 150 , folderId : '1F83UHZQ5owtOV_3q4Bvuiwj942Ok9DR2' });
        // console.log(`Found ${firstPage.files.length} files on first page:`);
        // fs.writeFileSync('./output/files.json', JSON.stringify(firstPage, null, 2));
        // JsonToCsvConverter.convertToJsonFile(firstPage.files,`./output/files_${Date.now()}.csv`);


        // gd.downloadFile("1QQiwOp9RqAmNmsu_38FPELZGoBztCrPv",`./output/DocumentUploadReducer_${Date.now()}.js`);

        // const renamedFolder = await gd.renameFolder("1F83UHZQ5owtOV_3q4Bvuiwj942Ok9DR2", 'FAIEZ_FOLDER');
        // console.log(`Folder renamed to: ${renamedFolder.name}`);

    //    await gd.uploadFile("./output/files_1762957052370.csv", {
    //         folderId : '1F83UHZQ5owtOV_3q4Bvuiwj942Ok9DR2',
    //         name : `files_1762957052370.csv`
    //     })
    //     console.log('File uploaded successfully');

    const images = await gd.searchFiles('mimeType contains "video/"' ,{
        pageSize: 100
    })
    fs.writeFileSync('./output/images.json', JSON.stringify(images, null, 2));
    console.log(`Found ${images.files.length} images`);
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

// Run the example
main();