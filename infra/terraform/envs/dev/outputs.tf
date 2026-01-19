output "elastic_ip" {
  value = aws_eip.app.public_ip
}

output "url" {
  value = "http://${aws_eip.app.public_ip}"
}

output "api_url" {
  value = "http://${aws_eip.app.public_ip}:8000"
}
