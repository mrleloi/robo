#!/bin/bash

# =============================================================================
# Schema Sync Script
# =============================================================================
# This script syncs database entities from ms-robo-admin (Schema Owner)
# to ms-robo-web (Consumer).
#
# NOTE: Only entities are synced. Migrations are NOT synced because they
# should only be run from ms-robo-admin (the Schema Owner).
#
# Usage:
#   ./scripts/sync-schema.sh [--dry-run] [--check]
#
# Options:
#   --dry-run   Show what would be synced without making changes
#   --check     Check if entities are in sync (exits 1 if not)
# =============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ADMIN_API_ROOT="$(dirname "$SCRIPT_DIR")"
ROBO_API_ROOT="$(dirname "$ADMIN_API_ROOT")/ms-robo-web"

# Source and destination paths (entities only, no migrations)
SOURCE_ENTITIES="$ADMIN_API_ROOT/src/infrastructure/persistence/entities"
DEST_ENTITIES="$ROBO_API_ROOT/src/infrastructure/persistence/entities"

# Parse arguments
DRY_RUN=false
CHECK_ONLY=false

for arg in "$@"; do
    case $arg in
        --dry-run)
            DRY_RUN=true
            ;;
        --check)
            CHECK_ONLY=true
            ;;
        *)
            echo -e "${RED}Unknown option: $arg${NC}"
            exit 1
            ;;
    esac
done

# Check if robo-api exists
if [ ! -d "$ROBO_API_ROOT" ]; then
    echo -e "${RED}Error: ms-robo-web not found at $ROBO_API_ROOT${NC}"
    echo "Expected directory structure:"
    echo "  nifi/"
    echo "    ├── ms-robo-admin/  (Schema Owner)"
    echo "    └── ms-robo-web/    (Consumer)"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Schema Sync: ms-robo-admin → ms-robo-web${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "Source (Owner):   ${GREEN}$ADMIN_API_ROOT${NC}"
echo -e "Destination:      ${YELLOW}$ROBO_API_ROOT${NC}"
echo ""

# Function to check diff
check_diff() {
    local src=$1
    local dest=$2
    local name=$3

    if [ ! -d "$src" ]; then
        echo -e "${RED}Source not found: $src${NC}"
        return 1
    fi

    if [ ! -d "$dest" ]; then
        echo -e "${YELLOW}Destination not found (will be created): $dest${NC}"
        return 1
    fi

    local diff_output
    diff_output=$(diff -rq "$src" "$dest" 2>/dev/null || true)

    if [ -z "$diff_output" ]; then
        echo -e "${GREEN}✓ $name: In sync${NC}"
        return 0
    else
        echo -e "${YELLOW}✗ $name: Out of sync${NC}"
        echo "$diff_output" | head -20
        if [ $(echo "$diff_output" | wc -l) -gt 20 ]; then
            echo "  ... and more differences"
        fi
        return 1
    fi
}

# Function to sync directory
sync_dir() {
    local src=$1
    local dest=$2
    local name=$3

    echo -e "${BLUE}Syncing $name...${NC}"

    if [ "$DRY_RUN" = true ]; then
        echo -e "${YELLOW}[DRY RUN] Would sync: $src → $dest${NC}"
        rsync -av --delete --dry-run "$src/" "$dest/" 2>/dev/null | grep -v "^$" | head -30
    else
        # Create parent directory if not exists
        mkdir -p "$(dirname "$dest")"

        # Sync with rsync (delete files in dest that don't exist in src)
        rsync -av --delete "$src/" "$dest/"

        echo -e "${GREEN}✓ $name synced successfully${NC}"
    fi
    echo ""
}

# Check mode
if [ "$CHECK_ONLY" = true ]; then
    echo -e "${BLUE}Checking entities sync status...${NC}"
    echo ""

    ENTITIES_SYNC=0
    check_diff "$SOURCE_ENTITIES" "$DEST_ENTITIES" "Entities" || ENTITIES_SYNC=1

    echo ""

    if [ $ENTITIES_SYNC -eq 0 ]; then
        echo -e "${GREEN}========================================${NC}"
        echo -e "${GREEN}  Entities are in sync!${NC}"
        echo -e "${GREEN}========================================${NC}"
        exit 0
    else
        echo -e "${RED}========================================${NC}"
        echo -e "${RED}  Entities are OUT OF SYNC!${NC}"
        echo -e "${RED}  Run: bun run db:sync${NC}"
        echo -e "${RED}========================================${NC}"
        exit 1
    fi
fi

# Sync mode
if [ "$DRY_RUN" = true ]; then
    echo -e "${YELLOW}=== DRY RUN MODE ===${NC}"
    echo ""
fi

sync_dir "$SOURCE_ENTITIES" "$DEST_ENTITIES" "Entities"

if [ "$DRY_RUN" = false ]; then
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}  Entity sync completed!${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${BLUE}Note:${NC} Migrations are managed only in ms-robo-admin."
    echo "      Run 'bun run db:migrate' from ms-robo-admin to apply migrations."
fi
