terraform {
  required_version = ">= 1.7.0"

  backend "s3" {
    bucket = "nederlandsgraag-terraform-state"
    key    = "app/dev/terraform.tfstate"
    region = "eu-central-1"
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }
}

resource "aws_security_group" "app" {
  name        = "${var.name}-sg"
  description = "Allow HTTP and optional SSH"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = var.allow_http_cidr
  }

  ingress {
    description = "Backend API"
    from_port   = 8000
    to_port     = 8000
    protocol    = "tcp"
    cidr_blocks = var.allow_http_cidr
  }

  dynamic "ingress" {
    for_each = length(var.allow_ssh_cidr) > 0 ? [1] : []
    content {
      description = "SSH"
      from_port   = 22
      to_port     = 22
      protocol    = "tcp"
      cidr_blocks = var.allow_ssh_cidr
    }
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

locals {
  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    google_client_id     = var.google_client_id
    google_client_secret = var.google_client_secret
    email_host_user      = var.email_host_user
    email_host_password  = var.email_host_password
    frontend_url         = var.frontend_url

    registry_host     = var.registry_host
    registry_username = var.registry_username
    registry_password = var.registry_password
    frontend_image    = var.frontend_image
    backend_image     = var.backend_image
    backend_port      = var.backend_port
  })
}
resource "aws_eip" "app" {
  domain = "vpc"
  tags = { Name = "${var.name}-eip" }
}

resource "aws_eip_association" "app" {
  instance_id   = aws_instance.app.id
  allocation_id = aws_eip.app.id
}

resource "aws_instance" "app" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.instance_type
  subnet_id                   = data.aws_subnets.default.ids[0]
  vpc_security_group_ids      = [aws_security_group.app.id]
  key_name                    = var.key_name
  associate_public_ip_address = false
  user_data_replace_on_change = true

  user_data = local.user_data

  tags = { Name = var.name }
}
