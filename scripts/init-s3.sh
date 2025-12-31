#!/bin/bash
echo "Creating S3 bucket..."
awslocal s3 mb s3://cloudstore-files
awslocal s3api put-bucket-cors --bucket cloudstore-files --cors-configuration '{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
      "AllowedOrigins": ["http://localhost:3000"],
      "ExposeHeaders": ["ETag"]
    }
  ]
}'
echo "S3 bucket created successfully!"
