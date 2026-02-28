const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage'); // Use this for better stream management

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  },
  forcePathStyle: true,
});

async function uploadToS3(key, body, mimeType) {
  // Using the Upload helper from @aws-sdk/lib-storage 
  // It handles multi-part uploads automatically for high performance
  const parallelUploads3 = new Upload({
    client: s3,
    params: {
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: body, // Can be a Buffer or a Stream
      ContentType: mimeType
    },
    queueSize: 4, // Number of concurrent parts
    partSize: 1024 * 1024 * 5, // 5MB parts
  });

  await parallelUploads3.done();
}

module.exports = { uploadToS3, s3 };