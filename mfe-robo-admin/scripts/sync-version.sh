#!/bin/bash
# Script to sync version from package.json to deployment files
# This script is called after `changeset version` to update all version references
# Usage: ./scripts/sync-version.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Get version from package.json
VERSION=$(node -p "require('$PROJECT_ROOT/package.json').version")

if [ -z "$VERSION" ]; then
  echo "Error: Could not read version from package.json"
  exit 1
fi

echo "Syncing version: $VERSION"

# Update sonar-project.properties
SONAR_FILE="$PROJECT_ROOT/sonar-project.properties"
if [ -f "$SONAR_FILE" ]; then
  sed -i.bak "s/^sonar.projectVersion=.*/sonar.projectVersion=$VERSION/" "$SONAR_FILE"
  rm -f "$SONAR_FILE.bak"
  echo "✓ Updated sonar-project.properties"
fi

# Update deployment/uat.yaml (image tag)
UAT_FILE="$PROJECT_ROOT/deployment/uat.yaml"
if [ -f "$UAT_FILE" ]; then
  sed -i.bak -E "s|(image:.*mfe-robo-admin:)[0-9]+\.[0-9]+\.[0-9]+(-uat)?|\1$VERSION-uat|" "$UAT_FILE"
  rm -f "$UAT_FILE.bak"
  echo "✓ Updated deployment/uat.yaml"
fi

# Update deployment/prod.yaml (image tag)
PROD_FILE="$PROJECT_ROOT/deployment/prod.yaml"
if [ -f "$PROD_FILE" ]; then
  sed -i.bak -E "s|(image:.*mfe-robo-admin:)[0-9]+\.[0-9]+\.[0-9]+(-prod)?|\1$VERSION|" "$PROD_FILE"
  rm -f "$PROD_FILE.bak"
  echo "✓ Updated deployment/prod.yaml"
fi

echo ""
echo "✅ Version sync complete: $VERSION"
