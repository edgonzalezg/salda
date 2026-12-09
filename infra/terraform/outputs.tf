output "bucket_name" {
  description = "Artifacts bucket id."
  value       = aws_s3_bucket.artifacts.id
}

output "bucket_arn" {
  description = "Artifacts bucket ARN."
  value       = aws_s3_bucket.artifacts.arn
}

output "bucket_regional_domain_name" {
  description = "Regional S3 endpoint (API / SDK)."
  value       = aws_s3_bucket.artifacts.bucket_regional_domain_name
}

output "region" {
  description = "AWS region."
  value       = var.region
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution id."
  value       = aws_cloudfront_distribution.cdn.id
}

output "cloudfront_domain_name" {
  description = "CloudFront domain (*.cloudfront.net or alias)."
  value       = aws_cloudfront_distribution.cdn.domain_name
}

output "cloudfront_url" {
  description = "HTTPS base URL for public/* assets."
  value       = "https://${aws_cloudfront_distribution.cdn.domain_name}"
}

output "public_assets_url_prefix" {
  description = "CDN prefix for objects under public/."
  value       = "https://${aws_cloudfront_distribution.cdn.domain_name}/public"
}

output "ledger_prefix" {
  description = "S3 prefix for API ledger snapshots (not exposed via CloudFront policy)."
  value       = "s3://${aws_s3_bucket.artifacts.id}/ledger/"
}
