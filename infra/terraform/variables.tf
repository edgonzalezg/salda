variable "region" {
  type        = string
  default     = "us-east-1"
  description = "AWS region for the Salda artifacts bucket."
}

variable "bucket_name" {
  type        = string
  description = "Globally unique bucket name for Salda non-PII operational snapshots."
}

variable "snapshot_retention_days" {
  type        = number
  default     = 30
  description = "Lifecycle retention window for non-PII operational ledger snapshots."
}
