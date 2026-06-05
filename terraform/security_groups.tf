# =====================================================
# セキュリティグループ（ファイアウォール設定）
# 個人利用のため、全ポートを自分の IP からのアクセスのみ許可する。
# =====================================================

# EC2 用セキュリティグループ
resource "aws_security_group" "ec2" {
  name        = "${var.project_name}-ec2-sg"
  description = "EC2 instance security group"
  vpc_id      = aws_vpc.main.id

  # SSH（デプロイ・メンテナンス用）
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.my_ip]
    description = "SSH from my IP only"
  }

  # フロントエンド（nginx 経由）
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = [var.my_ip]
    description = "Frontend from my IP only"
  }

  # バックエンド（Spring Boot API）
  ingress {
    from_port   = 8080
    to_port     = 8080
    protocol    = "tcp"
    cidr_blocks = [var.my_ip]
    description = "Spring Boot API from my IP only"
  }

  # アウトバウンド（全て許可）
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name    = "${var.project_name}-ec2-sg"
    Project = var.project_name
  }
}

# RDS 用セキュリティグループ - EC2 からのみ接続を許可
resource "aws_security_group" "rds" {
  name        = "${var.project_name}-rds-sg"
  description = "RDS instance security group"
  vpc_id      = aws_vpc.main.id

  # PostgreSQL（5432番）は EC2 セキュリティグループからのみ許可
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ec2.id]
    description     = "PostgreSQL from EC2 only"
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name    = "${var.project_name}-rds-sg"
    Project = var.project_name
  }
}
