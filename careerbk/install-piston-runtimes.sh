#!/bin/bash
echo "Installing Piston Runtimes via API..."

install_package() {
    local lang=$1
    local ver=$2
    echo "Installing $lang ($ver)..."
    docker exec careerflow_app curl -s -X POST \
        -H "Content-Type: application/json" \
        -d "{\"language\":\"$lang\",\"version\":\"$ver\"}" \
        http://piston:2000/api/v2/packages
    echo ""
}

install_package "python" "3.12.0"
install_package "node" "20.11.1"
install_package "typescript" "5.0.3"
install_package "php" "8.2.3"
install_package "java" "15.0.2"
install_package "go" "1.16.2"
install_package "rust" "1.68.2"
install_package "gcc" "10.2.0"

echo "Piston runtimes installation complete!"
