#!/bin/bash

# PostgreSQL Lab Series Quick Start Script
# สคริปต์สำหรับเริ่มต้น Lab แต่ละตัวอย่างง่าย

set -e

echo "🚀 PostgreSQL Lab Series Quick Start"
echo "====================================="

# Function to show available labs
show_labs() {
    echo "Available Labs:"
    echo "01 - Basic PostgreSQL Setup (⭐)"
    echo "02 - pgpool Connection Pooling (⭐⭐)"
    echo "03 - Advanced Query & Indexing (⭐⭐⭐)"
    echo "04 - Transaction & Error Handling (⭐⭐⭐⭐)"
    echo "05 - Master-Slave Replication (⭐⭐⭐⭐)"
    echo "06 - Security & Authentication (⭐⭐⭐⭐⭐)"
    echo "07 - Monitoring & Scaling (⭐⭐⭐⭐⭐)"
    echo "08 - Real-world Use Case (⭐⭐⭐⭐⭐⭐)"
    echo ""
}

# Function to start a lab
start_lab() {
    local lab_num=$1
    local lab_dir=""
    
    case $lab_num in
        01|1)
            lab_dir="lab01-basic-setup"
            ;;
        02|2)
            lab_dir="lab02-pgpool"
            ;;
        03|3)
            lab_dir="lab03-advanced-queries"
            ;;
        04|4)
            lab_dir="lab04-transactions"
            ;;
        05|5)
            lab_dir="lab05-replication"
            ;;
        06|6)
            lab_dir="lab06-security"
            ;;
        07|7)
            lab_dir="lab07-monitoring"
            ;;
        08|8)
            lab_dir="lab08-production"
            ;;
        *)
            echo "❌ Invalid lab number: $lab_num"
            show_labs
            exit 1
            ;;
    esac
    
    echo "🎯 Starting Lab $lab_num: $lab_dir"
    
    if [ ! -d "$lab_dir" ]; then
        echo "❌ Lab directory not found: $lab_dir"
        echo "Please make sure you're in the root directory of the PostgreSQL labs."
        exit 1
    fi
    
    cd "$lab_dir"
    
    echo "📁 Changed to directory: $(pwd)"
    
    # Check if docker-compose.yml exists
    if [ -f "docker-compose.yml" ]; then
        echo "🐳 Starting Docker containers..."
        docker-compose down -v 2>/dev/null || true
        docker-compose up -d
        
        echo "⏳ Waiting for database to be ready..."
        sleep 10
    else
        echo "⚠️  No docker-compose.yml found, skipping container startup"
    fi
    
    # Check if package.json exists
    if [ -f "package.json" ]; then
        echo "📦 Installing npm dependencies..."
        npm install
        
        echo "🚀 Starting application..."
        echo "Press Ctrl+C to stop"
        npm start
    else
        echo "⚠️  No package.json found"
        echo "✅ Lab $lab_num setup complete!"
        echo "Check the README.md file for specific instructions."
    fi
}

# Function to stop all labs
stop_all_labs() {
    echo "🛑 Stopping all lab containers..."
    
    for lab_dir in lab*; do
        if [ -d "$lab_dir" ] && [ -f "$lab_dir/docker-compose.yml" ]; then
            echo "Stopping $lab_dir..."
            cd "$lab_dir"
            docker-compose down -v
            cd ..
        fi
    done
    
    echo "✅ All labs stopped"
}

# Function to show help
show_help() {
    echo "Usage: $0 [command] [lab_number]"
    echo ""
    echo "Commands:"
    echo "  start <lab_number>  Start a specific lab (01-08)"
    echo "  stop               Stop all running labs"
    echo "  list               Show available labs"
    echo "  help               Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start 01        Start Lab 01"
    echo "  $0 start 3         Start Lab 03"
    echo "  $0 stop            Stop all labs"
    echo "  $0 list            Show all labs"
    echo ""
}

# Main script logic
case "${1:-help}" in
    start)
        if [ -z "$2" ]; then
            echo "❌ Please specify a lab number (01-08)"
            show_labs
            exit 1
        fi
        start_lab "$2"
        ;;
    stop)
        stop_all_labs
        ;;
    list)
        show_labs
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo "❌ Unknown command: $1"
        show_help
        exit 1
        ;;
esac