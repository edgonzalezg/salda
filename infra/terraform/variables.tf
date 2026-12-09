variable "region" {
  type        = string
  default     = "us-east-1"
  description = "AWS region for Salda artifacts (us-east-1 keeps CloudFront + ACM simplest)."
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Environment tag (prod | staging | dev)."

  validation {
    condition     = contains(["prod", "staging", "dev"], var.environment)
    error_message = "environment must be prod, staging, or dev."
  }
}

variable "bucket_name" {
  type        = string
  description = "Globally unique S3 bucket for non-PII ledger snapshots and public CDN assets."

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$", var.bucket_name))
    error_message = "bucket_name must be a valid S3 bucket name."
  }
}

variable "snapshot_retention_days" {
  type        = number
  default     = 30
  description = "Expiration for ledger/ prefix objects."

  validation {
    condition     = var.snapshot_retention_days >= 1 && var.snapshot_retention_days <= 365
    error_message = "snapshot_retention_days must be between 1 and 365."
  }
}

variable "cloudfront_price_class" {
  type        = string
  default     = "PriceClass_100"
  description = "CloudFront price class. PriceClass_100 covers North America (incl. México edges via US) at lowest cost."

  validation {
    condition     = contains(["PriceClass_100", "PriceClass_200", "PriceClass_All"], var.cloudfront_price_class)
    error_message = "cloudfront_price_class must be PriceClass_100, PriceClass_200, or PriceClass_All."
  }
}

variable "cloudfront_aliases" {
  type        = list(string)
  default     = []
  description = "Optional custom CNAMEs (requires acm_certificate_arn in us-east-1)."
}

variable "acm_certificate_arn" {
  type        = string
  default     = null
  nullable    = true
  description = "ACM cert ARN in us-east-1 when cloudfront_aliases is non-empty."
}

variable "enable_cloudfront_logging" {
  type        = bool
  default     = false
  description = "Create a dedicated logs bucket and enable standard CloudFront access logs."
}

variable "public_asset_cache_ttl_seconds" {
  type        = number
  default     = 86400
  description = "Default TTL hint for public/* via CachingOptimized (managed policy owns exact TTLs)."
}
