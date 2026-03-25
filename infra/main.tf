# 1. 「AWS」という道具を使うよ！という宣言
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# 2. リージョン（東京）の設定
provider "aws" {
  region = "ap-northeast-1"
}

# 3. 作りたいもの（S3バケット）の定義
resource "aws_s3_bucket" "building_images" {
  bucket = "katsuhiro-fudosan-app-images-2026"

  tags = {
    Name        = "Fudosan App Images"
    Environment = "Dev"
  }
}

# 不動産アプリ用のネットワーク（VPC）
resource "aws_vpc" "fudosan_vpc" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true # これを追加
  enable_dns_hostnames = true # これを追加
  tags = {
    Name = "fudosan-project-vpc"
  }
}

# VPCの中に「区画（サブネット）」を作る
resource "aws_subnet" "fudosan_public_1" {
  vpc_id            = aws_vpc.fudosan_vpc.id # さっき作ったVPCのIDを紐付け
  cidr_block        = "10.0.1.0/24"
  availability_zone = "ap-northeast-1a" # 東京の「A」エリア

  tags = {
    Name = "fudosan-public-subnet-1"
  }
}


# インターネットへの「玄関」
resource "aws_internet_gateway" "fudosan_igw" {
  vpc_id = aws_vpc.fudosan_vpc.id # どの土地(VPC)の玄関か指定

  tags = {
    Name = "fudosan-igw"
  }
}



# 1. 「道」の台帳（ルートテーブル）を作成
resource "aws_route_table" "fudosan_public_rt" {
  vpc_id = aws_vpc.fudosan_vpc.id

  # 「すべての通信（0.0.0.0/0）」は「玄関（IGW）」へ行け、というルール
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.fudosan_igw.id
  }

  tags = {
    Name = "fudosan-public-rt"
  }
}

# 2. 作った「道」を「サブネット」に割り当てる（紐付け）
resource "aws_route_table_association" "fudosan_public_rt_assoc" {
  subnet_id      = aws_subnet.fudosan_public_1.id
  route_table_id = aws_route_table.fudosan_public_rt.id
}



# サーバーの門番（セキュリティグループ）
resource "aws_security_group" "fudosan_web_sg" {
  name        = "fudosan-web-sg"
  description = "Allow HTTP inbound traffic"
  vpc_id      = aws_vpc.fudosan_vpc.id

  # インバウンドルール（外から中への通信）
  ingress {
    description = "HTTP from anywhere"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"] # 全世界からのアクセスを許可（練習用）
  }

  # アウトバウンドルール（中から外への通信）
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1" # すべてのプロトコル
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "fudosan-web-sg"
  }

  ingress {
    description = "SSH from my IP"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"] # 本来は自分のIPだけに絞るのが安全ですが、まずはこれで
  }
  ingress {
    description = "Backend API from anywhere"
    from_port   = 3001
    to_port     = 3001
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

data "aws_ami" "recent_amazon_linux_2023" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023*-x86_64"]
  }
}

# サーバー（EC2）本体
resource "aws_instance" "fudosan_app_server" {
  ami           = data.aws_ami.recent_amazon_linux_2023.id
  instance_type = "t3.micro" # 無料枠で使えるスペック

  key_name = "fudosan-key"

  user_data = <<-EOF
              #!/bin/bash
              # 1. パッケージの更新
              dnf update -y
              # 2. Apache(Webサーバー)のインストール
              dnf install -y httpd
              # 3. Apacheの起動と自動起動設定
              systemctl start httpd
              systemctl enable httpd
              # 4. テスト用画面の作成
              echo "<h1>Fudosan App Server is Running!</h1>" > /var/www/html/index.html
              EOF


  # どの区画（サブネット）に置くか
  subnet_id = aws_subnet.fudosan_public_1.id

  # どの門番（セキュリティグループ）をつけるか
  # ※ここは「ID」ではなく「IDのリスト」を渡すルールなので [ ] で囲みます
  vpc_security_group_ids = [aws_security_group.fudosan_web_sg.id]

  # 公開IPアドレスを割り当てる（インターネットからアクセスするため）
  associate_public_ip_address = true

  tags = {
    Name = "fudosan-app-server"
  }
}


# 実行完了後にサーバーのIPアドレスを表示する
output "server_public_ip" {
  value       = aws_instance.fudosan_app_server.public_ip
  description = "The public IP address of the fudosan app server."
}



#resource "aws_instance" "fudosan_app_server" {
#  ami           = data.aws_ami.recent_amazon_linux_2023.id
#  instance_type = "t3.micro"
#  
#  # --- ここから追記 ---
#  user_data = <<-EOF
#              #!/bin/bash
#              dnf update -y
#              dnf install -y httpd
#              systemctl start httpd
#              systemctl enable httpd
#              echo "<h1>Fudosan App Server is Running!</h1>" > /var/log/httpd/index.html
#              mv /var/log/httpd/index.html /var/www/html/index.html
#              EOF
#  # --- ここまで追記 ---
#
#  subnet_id              = aws_subnet.fudosan_public_1.id
#  vpc_security_group_ids = [aws_security_group.fudosan_web_sg.id]
#  associate_public_ip_address = true
#
#  tags = {
#    Name = "fudosan-app-server"
#  }
#}


resource "aws_subnet" "fudosan_public_2" {
  vpc_id            = aws_vpc.fudosan_vpc.id
  cidr_block        = "10.0.2.0/24"
  availability_zone = "ap-northeast-1c"

  tags = {
    Name = "fudosan-public-subnet-2"
  }
}


resource "aws_security_group" "rds_sg" {
  name   = "fudosan-rds-sg"
  vpc_id = aws_vpc.fudosan_vpc.id # main ではなく fudosan_vpc に修正

  ingress {
    from_port = 5432
    to_port   = 5432
    protocol  = "tcp"
    # あなたのWEBサーバー門番の名前に合わせて fudosan_web_sg に修正
    security_groups = [aws_security_group.fudosan_web_sg.id]
  }
}

# RDS インスタンス
resource "aws_db_instance" "postgres" {
  allocated_storage      = 20
  engine                 = "postgres"
  engine_version         = "16"
  instance_class         = "db.t3.micro"
  db_name                = "fudosan_db"
  username               = "postgres"
  password               = "YourStrongPassword123" # ログインに使うので覚えておいてください
  skip_final_snapshot    = true
  vpc_security_group_ids = [aws_security_group.rds_sg.id]
  db_subnet_group_name   = aws_db_subnet_group.fudosan_db_subnet_group.name # 名前を合わせる
}

# RDS用のサブネットグループ
resource "aws_db_subnet_group" "fudosan_db_subnet_group" {
  name = "fudosan-db-subnet-group"
  # あなたが定義した名前（fudosan_public_1 と 新設した 2）に合わせる
  subnet_ids = [aws_subnet.fudosan_public_1.id, aws_subnet.fudosan_public_2.id]
}