variable "aws_region" {
  type    = string
  default = "eu-central-1"
}

variable "name" {
  type    = string
  default = "app-dev"
}

variable "instance_type" {
  type    = string
  default = "t3.small"
}

variable "key_name" {
  type    = string
  default = null
}

variable "allow_http_cidr" {
  type    = list(string)
  default = ["0.0.0.0/0"]
}

variable "allow_ssh_cidr" {
  type    = list(string)
  default = []
}

variable "registry_host" { type = string }
variable "registry_username" { type = string }
variable "registry_password" { type = string }

variable "frontend_image" { type = string }
variable "backend_image" { type = string }

variable "backend_port" {
  type    = number
  default = 8000
}

variable "google_client_id" {
  type      = string
  sensitive = true
}

variable "google_client_secret" {
  type      = string
  sensitive = true
}

variable "email_host_user" {
  type      = string
  sensitive = true
}
variable "email_host_password" {
  type      = string
  sensitive = true
}
variable "frontend_url" {
  type = string
}
