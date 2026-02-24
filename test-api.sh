#!/bin/bash

# Event Management System - API Testing Script
# This script provides easy commands to test the registration APIs

BASE_URL="http://localhost:5000"
PARTICIPANT_EMAIL="test-reg-participant@example.com"
ORGANIZER_EMAIL="test-reg-organizer@example.com"
PASSWORD="Test@123"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════${NC}"
echo -e "${BLUE}  Event Management System - API Tester${NC}"
echo -e "${BLUE}═══════════════════════════════════════${NC}\n"

# Check if server is running
echo -e "${YELLOW}Checking if server is running...${NC}"
if curl -s "$BASE_URL/api/health" > /dev/null; then
    echo -e "${GREEN}✓ Server is running${NC}\n"
else
    echo -e "${RED}✗ Server is not running. Please start it with: npm run dev${NC}\n"
    exit 1
fi

# Function to login and get token
get_participant_token() {
    echo -e "${YELLOW}Logging in as participant...${NC}"
    TOKEN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$PARTICIPANT_EMAIL\",\"password\":\"$PASSWORD\"}" \
        | jq -r '.token')
    
    if [ "$TOKEN" != "null" ] && [ ! -z "$TOKEN" ]; then
        echo -e "${GREEN}✓ Participant logged in${NC}"
        echo "$TOKEN"
    else
        echo -e "${RED}✗ Failed to login as participant${NC}"
        return 1
    fi
}

get_organizer_token() {
    echo -e "${YELLOW}Logging in as organizer...${NC}"
    TOKEN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ORGANIZER_EMAIL\",\"password\":\"$PASSWORD\"}" \
        | jq -r '.token')
    
    if [ "$TOKEN" != "null" ] && [ ! -z "$TOKEN" ]; then
        echo -e "${GREEN}✓ Organizer logged in${NC}"
        echo "$TOKEN"
    else
        echo -e "${RED}✗ Failed to login as organizer${NC}"
        return 1
    fi
}

# Test commands
case "$1" in
    "health")
        echo -e "${BLUE}Testing health endpoint...${NC}"
        curl -s "$BASE_URL/api/health" | jq
        ;;
    
    "login-participant")
        PARTICIPANT_TOKEN=$(get_participant_token)
        echo -e "\n${GREEN}Token:${NC} $PARTICIPANT_TOKEN"
        echo -e "\n${YELLOW}Save this token:${NC}"
        echo "export PARTICIPANT_TOKEN='$PARTICIPANT_TOKEN'"
        ;;
    
    "login-organizer")
        ORGANIZER_TOKEN=$(get_organizer_token)
        echo -e "\n${GREEN}Token:${NC} $ORGANIZER_TOKEN"
        echo -e "\n${YELLOW}Save this token:${NC}"
        echo "export ORGANIZER_TOKEN='$ORGANIZER_TOKEN'"
        ;;
    
    "events")
        echo -e "${BLUE}Fetching all events...${NC}"
        curl -s "$BASE_URL/api/events" | jq
        ;;
    
    "my-registrations")
        if [ -z "$PARTICIPANT_TOKEN" ]; then
            echo -e "${RED}Please set PARTICIPANT_TOKEN first. Run:${NC}"
            echo "./test-api.sh login-participant"
            exit 1
        fi
        echo -e "${BLUE}Fetching my registrations...${NC}"
        curl -s "$BASE_URL/api/registrations/my-registrations" \
            -H "Authorization: Bearer $PARTICIPANT_TOKEN" | jq
        ;;
    
    "register")
        if [ -z "$PARTICIPANT_TOKEN" ]; then
            echo -e "${RED}Please set PARTICIPANT_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide event ID${NC}"
            echo "Usage: ./test-api.sh register <event-id>"
            exit 1
        fi
        echo -e "${BLUE}Registering for event...${NC}"
        curl -s -X POST "$BASE_URL/api/registrations/register/$2" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $PARTICIPANT_TOKEN" \
            -d '{"customFormData":{"phoneNumber":"9876543210"}}' | jq
        ;;
    
    "event-registrations")
        if [ -z "$ORGANIZER_TOKEN" ]; then
            echo -e "${RED}Please set ORGANIZER_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide event ID${NC}"
            echo "Usage: ./test-api.sh event-registrations <event-id>"
            exit 1
        fi
        echo -e "${BLUE}Fetching event registrations...${NC}"
        curl -s "$BASE_URL/api/registrations/event/$2/registrations" \
            -H "Authorization: Bearer $ORGANIZER_TOKEN" | jq
        ;;
    
    "event-stats")
        if [ -z "$ORGANIZER_TOKEN" ]; then
            echo -e "${RED}Please set ORGANIZER_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide event ID${NC}"
            echo "Usage: ./test-api.sh event-stats <event-id>"
            exit 1
        fi
        echo -e "${BLUE}Fetching event statistics...${NC}"
        curl -s "$BASE_URL/api/registrations/event/$2/stats" \
            -H "Authorization: Bearer $ORGANIZER_TOKEN" | jq
        ;;
    
    "ticket")
        if [ -z "$PARTICIPANT_TOKEN" ]; then
            echo -e "${RED}Please set PARTICIPANT_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide registration ID${NC}"
            echo "Usage: ./test-api.sh ticket <registration-id>"
            exit 1
        fi
        echo -e "${BLUE}Fetching ticket...${NC}"
        curl -s "$BASE_URL/api/registrations/$2/ticket" \
            -H "Authorization: Bearer $PARTICIPANT_TOKEN" | jq
        ;;
    
    "mark-attendance")
        if [ -z "$ORGANIZER_TOKEN" ]; then
            echo -e "${RED}Please set ORGANIZER_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide ticket ID${NC}"
            echo "Usage: ./test-api.sh mark-attendance <ticket-id>"
            exit 1
        fi
        echo -e "${BLUE}Marking attendance...${NC}"
        curl -s -X POST "$BASE_URL/api/registrations/mark-attendance-qr" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ORGANIZER_TOKEN" \
            -d "{\"ticketId\":\"$2\"}" | jq
        ;;
    
    "cancel")
        if [ -z "$PARTICIPANT_TOKEN" ]; then
            echo -e "${RED}Please set PARTICIPANT_TOKEN first${NC}"
            exit 1
        fi
        if [ -z "$2" ]; then
            echo -e "${RED}Please provide registration ID${NC}"
            echo "Usage: ./test-api.sh cancel <registration-id>"
            exit 1
        fi
        echo -e "${BLUE}Cancelling registration...${NC}"
        curl -s -X PUT "$BASE_URL/api/registrations/$2/cancel" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $PARTICIPANT_TOKEN" \
            -d '{"cancellationReason":"Testing cancellation"}' | jq
        ;;
    
    "setup")
        echo -e "${BLUE}Running test setup script...${NC}"
        node src/testRegistration.js
        ;;
    
    *)
        echo -e "${YELLOW}Usage:${NC} ./test-api.sh <command> [args]"
        echo ""
        echo -e "${GREEN}Available commands:${NC}"
        echo "  health                          - Check server health"
        echo "  setup                           - Run test data setup"
        echo "  login-participant               - Login as participant"
        echo "  login-organizer                 - Login as organizer"
        echo "  events                          - List all events"
        echo "  my-registrations                - Get my registrations (participant)"
        echo "  register <event-id>             - Register for an event"
        echo "  ticket <registration-id>        - Get ticket details"
        echo "  cancel <registration-id>        - Cancel registration"
        echo "  event-registrations <event-id>  - Get event registrations (organizer)"
        echo "  event-stats <event-id>          - Get event statistics (organizer)"
        echo "  mark-attendance <ticket-id>     - Mark attendance via QR"
        echo ""
        echo -e "${YELLOW}Example workflow:${NC}"
        echo "  1. ./test-api.sh setup"
        echo "  2. ./test-api.sh login-participant"
        echo "  3. export PARTICIPANT_TOKEN='<token-from-step-2>'"
        echo "  4. ./test-api.sh events"
        echo "  5. ./test-api.sh register <event-id>"
        echo "  6. ./test-api.sh my-registrations"
        ;;
esac

echo ""
