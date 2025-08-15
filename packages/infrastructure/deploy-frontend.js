#!/usr/bin/env node

const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

async function deployFrontend() {
  try {
    console.log('📦 Deploying frontend to S3...');

    // Read SST outputs to get bucket name
    const outputsPath = path.join(__dirname, '.sst', 'outputs.json');

    if (!fs.existsSync(outputsPath)) {
      throw new Error('SST outputs not found. Make sure SST deploy completed successfully.');
    }

    const outputs = JSON.parse(fs.readFileSync(outputsPath, 'utf8'));

    // Find the stack that contains FrontendBucket
    let bucketName = null;
    for (const [stackName, stackOutputs] of Object.entries(outputs)) {
      if (stackOutputs.FrontendBucket) {
        bucketName = stackOutputs.FrontendBucket;
        break;
      }
    }

    if (!bucketName) {
      throw new Error('Frontend bucket name not found in SST outputs');
    }

    console.log(`🪣 Target bucket: ${bucketName}`);

    // Check if frontend dist exists
    const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
    if (!fs.existsSync(frontendDistPath)) {
      throw new Error('Frontend dist folder not found. Make sure build completed successfully.');
    }

    // Sync files to S3
    console.log('⬆️  Uploading files to S3...');
    const syncCommand = `aws s3 sync "${frontendDistPath}" s3://${bucketName} --delete --acl public-read`;

    execSync(syncCommand, {
      stdio: 'inherit',
      cwd: __dirname
    });

    // Get the website URL
    const websiteUrl = `http://${bucketName}.s3-website-us-east-1.amazonaws.com`;

    console.log('✅ Frontend deployment completed!');
    console.log(`🌐 Frontend URL: ${websiteUrl}`);
    console.log('');

  } catch (error) {
    console.error('❌ Frontend deployment failed:', error.message);
    process.exit(1);
  }
}

deployFrontend();
