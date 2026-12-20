# Nagpur Samadhan 360 — India Cloud Infrastructure (AWS Mumbai ap-south-1)
# DPDP Act 2023 & MeitY data-residency compliant: all compute, DB, cache, and object storage stay in ap-south-1.

terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.80"
    }
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project       = "NagpurSamadhan360"
      Organization  = "Divisional Commissioner Office, Nagpur Division"
      DataResidency = "India"
      Region        = var.aws_region
    }
  }
}

variable "aws_region" {
  type    = string
  default = "ap-south-1" # Mumbai
}

variable "environment" {
  type    = string
  default = "production"
}

variable "db_password" {
  type      = string
  sensitive = true
}

resource "aws_kms_key" "nagpur360" {
  description             = "KMS key for Nagpur Samadhan 360 evidence media, RDS, and Redis"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_vpc" "main" {
  cidr_block           = "10.36.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags                 = { Name = "nagpur360-vpc-${var.environment}" }
}

resource "aws_subnet" "private_a" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.36.10.0/24"
  availability_zone = "ap-south-1a"
}

resource "aws_subnet" "private_b" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.36.11.0/24"
  availability_zone = "ap-south-1b"
}

resource "aws_db_subnet_group" "mysql" {
  name       = "nagpur360-mysql-subnets"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_db_instance" "mysql" {
  identifier              = "nagpur360-mysql-${var.environment}"
  engine                  = "mysql"
  engine_version          = "8.0"
  instance_class          = "db.m6i.large"
  allocated_storage       = 100
  max_allocated_storage   = 1000
  storage_encrypted       = true
  kms_key_id              = aws_kms_key.nagpur360.arn
  multi_az                = true
  db_name                 = "nagpur_samadhan"
  username                = "nagpur360admin"
  password                = var.db_password
  db_subnet_group_name    = aws_db_subnet_group.mysql.name
  backup_retention_period = 14
  deletion_protection     = true
  skip_final_snapshot     = false
}

resource "aws_elasticache_subnet_group" "redis" {
  name       = "nagpur360-redis-subnets"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id       = "nagpur360-redis-${var.environment}"
  description                = "Redis 7 cache and BullMQ queue for Nagpur Samadhan 360"
  node_type                  = "cache.r6g.large"
  num_cache_clusters         = 2
  engine_version             = "7.1"
  subnet_group_name          = aws_elasticache_subnet_group.redis.name
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  automatic_failover_enabled = true
}

resource "aws_s3_bucket" "evidence" {
  bucket = "nagpur-samadhan-360-evidence-${var.environment}-ap-south-1"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "evidence" {
  bucket = aws_s3_bucket.evidence.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.nagpur360.arn
    }
  }
}

resource "aws_s3_bucket_public_access_block" "evidence" {
  bucket                  = aws_s3_bucket.evidence.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "mysql_endpoint" {
  value = aws_db_instance.mysql.endpoint
}

output "redis_endpoint" {
  value = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "evidence_bucket" {
  value = aws_s3_bucket.evidence.bucket
}
