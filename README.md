# Capstone Project — Task Manager + File Hub (AWS Ready)

Full Stack: Frontend (HTML/CSS/JS) + Backend (Node/Express) + Database (JSON file on EBS).
No MySQL/Mongo install needed. Works on laptop + EC2 with same code.

## 1) RUN ON YOUR LAPTOP (2 commands)

Open terminal **inside this folder** `capstone-aws-project`:

```bash
npm install
npm start
```

Then open: **http://localhost:3000**

You should see Task Manager + File Hub. Add task + upload file to prove full-stack works.

Stop server: `Ctrl + C`

> Need Node.js 18+ installed. Check with `node -v`. If no Node, install from https://nodejs.org

## 2) WHAT TO SHOW IN PRESENTATION (maps to 7 AWS services)

| Service | How this project proves it |
|---|---|
| VPC | Launch EC2/ELB in custom `capstone-vpc` |
| EC2 | Run `npm start` on EC2, app on :3000 |
| EBS | `data/db.json` + `uploads/` live on 30GB EBS volume |
| S3 | Sync uploads to S3: `aws s3 sync ./uploads s3://YOUR-BUCKET` |
| IAM | EC2 Role `EC2-S3-Access-Role` allows S3 sync, no keys in code |
| ELB | ALB :80 → Target Group → `/api/health` |
| Auto Scaling | Launch Template + ASG Min:2 Max:3 |

Demo URL on AWS: `http://<ALB-DNS-NAME>` (not localhost)

## 3) DEPLOY ON AWS EC2 (copy-paste)

On Amazon Linux 2023 EC2:

```bash
sudo dnf update -y
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs git
git clone <YOUR-REPO> app
# OR upload this folder via SCP, then:
cd capstone-aws-project
npm install
npm start &
```

Better with PM2 (keeps running):
```bash
sudo npm i -g pm2
pm2 start server.js --name capstone
pm2 startup
pm2 save
```

S3 sync (after attaching IAM Role to EC2):
```bash
aws s3 mb s3://team-capstone-2026-xyz
aws s3 sync ./uploads s3://team-capstone-2026-xyz --delete
```

Health check for ELB Target Group: `/api/health`

## 4) TEAM TASKS (3-5 members)
- Member 1: VPC + subnets + IGW
- Member 2: EC2 + `npm start` + EBS mount
- Member 3: S3 bucket + `aws s3 sync` + IAM Role
- Member 4: ALB + Auto Scaling + PPT
- All: Live demo (add task, upload file, kill 1 EC2 to show auto-heal)
