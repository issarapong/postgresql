#!/bin/bash

# สคริปต์ demo สำหรับแสดงความสามารถของแต่ละ Lab

echo \"🎬 PostgreSQL Lab Series Demo\"
echo \"==============================\"
echo \"\"

demo_lab01() {
    echo \"🟢 Lab 01 Demo: Basic CRUD Operations\"
    echo \"-------------------------------------\"
    
    echo \"1. สร้างผู้ใช้ใหม่:\"
    curl -s -X POST http://localhost:3000/api/users \
        -H \"Content-Type: application/json\" \
        -d '{\"name\":\"Alice Demo\",\"email\":\"alice.demo@example.com\",\"age\":28}' | jq .
    
    echo -e \"\\n2. ดูรายการผู้ใช้ทั้งหมด:\"
    curl -s http://localhost:3000/api/users | jq .
    
    echo -e \"\\n3. ดูผู้ใช้ ID 1:\"
    curl -s http://localhost:3000/api/users/1 | jq .
}

demo_lab02() {
    echo \"🟡 Lab 02 Demo: Connection Pool Performance\"
    echo \"-------------------------------------------\"
    
    echo \"1. ตรวจสอบสถานะ connection pool:\"
    curl -s http://localhost:3000/api/performance/pool-status | jq .
    
    echo -e \"\\n2. ทดสอบ concurrent connections:\"
    curl -s http://localhost:3000/api/performance/connections | jq .
    
    echo -e \"\\n3. ดู performance logs:\"
    curl -s http://localhost:3000/api/users/performance?limit=5 | jq .
}

demo_lab03() {
    echo \"🟠 Lab 03 Demo: Advanced Queries\"
    echo \"---------------------------------\"
    
    echo \"1. ค้นหาสินค้าด้วย full-text search:\"
    curl -s \"http://localhost:3000/api/products/search?q=laptop\" | jq .
    
    echo -e \"\\n2. ดู analytics ยอดขายรายหมวด:\"
    curl -s http://localhost:3000/api/analytics/sales-by-category | jq .
    
    echo -e \"\\n3. สถิติสินค้าขายดี:\"
    curl -s http://localhost:3000/api/analytics/popular-products | jq .
}

demo_lab04() {
    echo \"🔴 Lab 04 Demo: Transaction Management\"
    echo \"--------------------------------------\"
    
    echo \"1. โอนเงินระหว่างบัญชี (Transaction):\"
    curl -s -X POST http://localhost:3000/api/transactions/transfer \
        -H \"Content-Type: application/json\" \
        -d '{\"fromAccount\":1,\"toAccount\":2,\"amount\":100}' | jq .
    
    echo -e \"\\n2. ดูประวัติการทำธุรกรรม:\"
    curl -s http://localhost:3000/api/transactions/history | jq .
}

demo_lab05() {
    echo \"🟣 Lab 05 Demo: Replication Status\"
    echo \"----------------------------------\"
    
    echo \"1. สถานะ replication:\"
    curl -s http://localhost:3000/api/replication/status | jq .
    
    echo -e \"\\n2. ตรวจสอบ replication lag:\"
    curl -s http://localhost:3000/api/replication/lag | jq .
    
    echo -e \"\\n3. Health check ทุก nodes:\"
    curl -s http://localhost:3000/api/health/nodes | jq .
}

demo_lab06() {
    echo \"⚫ Lab 06 Demo: Security Features\"
    echo \"---------------------------------\"
    
    echo \"1. Login และรับ JWT token:\"
    TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
        -H \"Content-Type: application/json\" \
        -d '{\"username\":\"admin\",\"password\":\"password\"}' | jq -r .token)
    
    echo \"Token: ${TOKEN:0:50}...\"
    
    echo -e \"\\n2. เข้าถึงข้อมูลที่ป้องกัน:\"
    curl -s http://localhost:3000/api/auth/profile \
        -H \"Authorization: Bearer $TOKEN\" | jq .
    
    echo -e \"\\n3. ดู audit logs:\"
    curl -s http://localhost:3000/api/security/audit-log \
        -H \"Authorization: Bearer $TOKEN\" | jq .
}

demo_lab07() {
    echo \"🔵 Lab 07 Demo: Monitoring & Metrics\"
    echo \"------------------------------------\"
    
    echo \"1. Prometheus metrics:\"
    curl -s http://localhost:3000/api/metrics | head -20
    
    echo -e \"\\n2. Detailed health check:\"
    curl -s http://localhost:3000/api/health/detailed | jq .
    
    echo -e \"\\n3. Slow query analysis:\"
    curl -s http://localhost:3000/api/monitoring/slow-queries | jq .
}

demo_lab08() {
    echo \"🏆 Lab 08 Demo: E-commerce System\"
    echo \"---------------------------------\"
    
    echo \"1. ดูสินค้าพร้อม pagination:\"
    curl -s \"http://localhost:3000/api/products?page=1&limit=5\" | jq .
    
    echo -e \"\\n2. สร้างคำสั่งซื้อ:\"
    curl -s -X POST http://localhost:3000/api/orders \
        -H \"Content-Type: application/json\" \
        -d '{\"userId\":1,\"items\":[{\"productId\":1,\"quantity\":2}]}' | jq .
    
    echo -e \"\\n3. Analytics แบบ real-time:\"
    curl -s http://localhost:3000/api/analytics/realtime-sales | jq .
    
    echo -e \"\\n4. ค้นหาสินค้าขั้นสูง:\"
    curl -s \"http://localhost:3000/api/search/products?q=smartphone&category=electronics\" | jq .
}

show_menu() {
    echo \"เลือก Lab ที่ต้องการ demo:\"
    echo \"01) Lab 01 - Basic Setup\"
    echo \"02) Lab 02 - pgpool\"  
    echo \"03) Lab 03 - Advanced Queries\"
    echo \"04) Lab 04 - Transactions\"
    echo \"05) Lab 05 - Replication\"
    echo \"06) Lab 06 - Security\"
    echo \"07) Lab 07 - Monitoring\"
    echo \"08) Lab 08 - E-commerce\"
    echo \"99) All Labs (Full Demo)\"
    echo \"0) Exit\"
    echo \"\"
}

run_all_demos() {
    echo \"🚀 Running Full Demo - All Labs\"
    echo \"===============================\\n\"
    
    for i in {1..8}; do
        echo \"▶️  Demo Lab 0$i\"
        demo_lab0$i
        echo \"\\n\" 
        sleep 2
    done
}

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo \"⚠️  jq ไม่ได้ติดตั้ง - output อาจไม่สวยงาม\"
    echo \"ติดตั้งด้วย: apt install jq (Ubuntu) หรือ brew install jq (Mac)\"
    echo \"\"
fi

# Main script
if [ \"$1\" ]; then
    case $1 in
        01|1) demo_lab01 ;;
        02|2) demo_lab02 ;;
        03|3) demo_lab03 ;;
        04|4) demo_lab04 ;;
        05|5) demo_lab05 ;;
        06|6) demo_lab06 ;;
        07|7) demo_lab07 ;;
        08|8) demo_lab08 ;;
        all) run_all_demos ;;
        *) echo \"❌ Invalid lab number: $1\" ;;
    esac
else
    while true; do
        show_menu
        read -p \"Enter choice [01-08, 99, 0]: \" choice
        case $choice in
            01|1) demo_lab01 ;;
            02|2) demo_lab02 ;;
            03|3) demo_lab03 ;;
            04|4) demo_lab04 ;;
            05|5) demo_lab05 ;;
            06|6) demo_lab06 ;;
            07|7) demo_lab07 ;;
            08|8) demo_lab08 ;;
            99) run_all_demos ;;
            0) echo \"👋 Goodbye!\"; exit 0 ;;
            *) echo \"❌ Invalid option\" ;;
        esac
        echo \"\"
        read -p \"Press Enter to continue...\"
        echo \"\"
    done
fi