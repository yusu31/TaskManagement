# =====================================================
# RDS PostgreSQL
# マネージド型データベース。OS管理・バックアップは AWS が担当。
# db.t3.micro = 無料枠対象（750時間/月・12ヶ月）
# =====================================================

# DB サブネットグループ - RDS を配置するサブネットの集合
# AWS の仕様で 2つの異なる AZ にまたがるサブネットが必要
resource "aws_db_subnet_group" "main" {
  name       = "${var.project_name}-db-subnet-group"
  subnet_ids = [aws_subnet.private_1.id, aws_subnet.private_2.id]

  tags = {
    Name    = "${var.project_name}-db-subnet-group"
    Project = var.project_name
  }
}

# RDS インスタンス本体
resource "aws_db_instance" "main" {
  identifier     = "${var.project_name}-db"
  engine         = "postgres"
  engine_version = "17"
  instance_class = "db.t3.micro"

  # ストレージ（20GB = 無料枠の上限）
  allocated_storage = 20
  storage_type      = "gp2"

  # データベース設定
  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  # ネットワーク設定 - EC2 からのみアクセス可
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false

  # 無料枠・学習用設定
  multi_az            = false # Multi-AZ は有料なので無効
  skip_final_snapshot = true  # 削除時にスナップショットを作らない
  deletion_protection = false

  tags = {
    Name    = "${var.project_name}-db"
    Project = var.project_name
  }
}
