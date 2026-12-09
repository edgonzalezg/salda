provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = "salda"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
