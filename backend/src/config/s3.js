const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const config = require('./index');

// Create S3 client configuration
const s3Config = {
    region: config.aws.region,
    credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
    },
};

// Use LocalStack endpoint in development
if (config.aws.useLocalstack && config.aws.localstackEndpoint) {
    s3Config.endpoint = config.aws.localstackEndpoint;
    s3Config.forcePathStyle = true; // Required for LocalStack
}

const s3Client = new S3Client(s3Config);

/**
 * Generate the S3 key (path) for a file
 * Format: {userId}/{year}/{month}/{filename}
 */
const generateS3Key = (userId, filename) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${userId}/${year}/${month}/${filename}`;
};

/**
 * Upload a file to S3
 */
const uploadFile = async (key, body, contentType) => {
    const command = new PutObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
    });

    await s3Client.send(command);
    return key;
};

/**
 * Generate a presigned URL for uploading
 */
const getPresignedUploadUrl = async (key, contentType, expiresIn = config.aws.presignedUrlExpire) => {
    const command = new PutObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
        ContentType: contentType,
    });

    return await getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Generate a presigned URL for downloading
 */
const getPresignedDownloadUrl = async (key, originalFilename, expiresIn = config.aws.presignedUrlExpire) => {
    const command = new GetObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${encodeURIComponent(originalFilename)}"`,
    });

    return await getSignedUrl(s3Client, command, { expiresIn });
};

/**
 * Delete a file from S3
 */
const deleteFile = async (key) => {
    const command = new DeleteObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
    });

    await s3Client.send(command);
    return true;
};

/**
 * Check if a file exists in S3
 */
const fileExists = async (key) => {
    try {
        const command = new HeadObjectCommand({
            Bucket: config.aws.s3Bucket,
            Key: key,
        });
        await s3Client.send(command);
        return true;
    } catch (error) {
        if (error.name === 'NotFound') {
            return false;
        }
        throw error;
    }
};

/**
 * Get file metadata from S3
 */
const getFileMetadata = async (key) => {
    const command = new HeadObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
    });

    const response = await s3Client.send(command);
    return {
        contentType: response.ContentType,
        contentLength: response.ContentLength,
        lastModified: response.LastModified,
        etag: response.ETag,
    };
};

/**
 * Copy a file within S3
 */
const copyFile = async (sourceKey, destinationKey) => {
    const { CopyObjectCommand } = require('@aws-sdk/client-s3');
    const command = new CopyObjectCommand({
        Bucket: config.aws.s3Bucket,
        CopySource: `${config.aws.s3Bucket}/${sourceKey}`,
        Key: destinationKey,
    });

    await s3Client.send(command);
    return destinationKey;
};

module.exports = {
    s3Client,
    generateS3Key,
    uploadFile,
    getPresignedUploadUrl,
    getPresignedDownloadUrl,
    deleteFile,
    fileExists,
    getFileMetadata,
    copyFile,
};
